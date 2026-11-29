import { ShaderQualityTier } from './adaptiveGovernor';
import { SandboxSimulation, updateTrailBuffer } from './simulation';

export type RendererBackend = 'WebGL2' | 'WebGL1' | 'Canvas2D';

export interface ShaderEffectFlags {
  thermalGlow: boolean;
  liquidSheen: boolean;
  trailMode: boolean;
  trailDecay?: number;
}

export interface FresnelLiquidParams {
  gravityDirX: number;
  gravityDirY: number;
  gravityMagNorm: number;
  lightX: number;
  lightY: number;
  lightZ: number;
}

/**
 * Pure Schlick Fresnel reflection coefficient evaluator:
 * F(theta) = F0 + (1 - F0) * (1 - cos(theta))^5
 */
export function evaluateSchlickFresnel(cosTheta: number, f0 = 0.04): number {
  const c = Math.max(0, Math.min(1, cosTheta));
  const oneMinus = 1 - c;
  const pow5 = oneMinus * oneMinus * oneMinus * oneMinus * oneMinus;
  return f0 + (1 - f0) * pow5;
}

/**
 * Pure helper computing normalized gravity orientation vector and dynamic 3D studio
 * light source position for the WebGL Liquid Glass Fresnel fragment shader.
 */
export function computeFresnelLiquidParams(
  gravityX: number,
  gravityY: number,
  timeSec: number,
  lightFocus: { x: number; y: number } | null
): FresnelLiquidParams {
  const gMag = Math.hypot(gravityX, gravityY);
  const hasGravity = gMag > 0.15;
  const gravityDirX = hasGravity ? gravityX / gMag : 0;
  const gravityDirY = hasGravity ? gravityY / gMag : 1;
  // Normalized gravity intensity (0 = Zero-G isotropic droplets, 1 = Earth/strong gravity)
  const gravityMagNorm = Math.max(0, Math.min(1, gMag / 9.81));

  if (lightFocus) {
    return {
      gravityDirX,
      gravityDirY,
      gravityMagNorm,
      lightX: Math.max(0.05, Math.min(0.95, lightFocus.x)),
      lightY: Math.max(0.05, Math.min(0.95, lightFocus.y)),
      lightZ: 0.72,
    };
  }

  // Dynamic studio dome key light positioned subtly opposite the gravity vector
  // so inverted or tilted gravity naturally relights the exposed liquid meniscus!
  const upX = -gravityDirX;
  const upY = -gravityDirY;
  const orbit = timeSec * 0.42;
  const lightX = Math.max(
    0.08,
    Math.min(0.92, 0.5 + upX * 0.28 + Math.cos(orbit) * 0.22)
  );
  const lightY = Math.max(
    0.08,
    Math.min(0.92, 0.5 + upY * 0.34 + Math.sin(orbit * 0.7) * 0.08)
  );
  return {
    gravityDirX,
    gravityDirY,
    gravityMagNorm,
    lightX,
    lightY,
    lightZ: 0.78,
  };
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  // Flip Y so grid row 0 is at top of viewport
  vUv.y = 1.0 - vUv.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// 4K-Ready Hybrid Crisp-Solids + Gravity- & Light-Reactive Fresnel Liquid-Glass + Trails Shader
const FRAG_SRC = `
precision mediump float;

varying vec2 vUv;

uniform sampler2D uAlbedoTex;
uniform sampler2D uStateTex;
uniform sampler2D uTrailTex;
uniform vec2 uGridSize;
uniform float uTime;
uniform float uQualityTier;     // 0.0 = Mobile-Lite, 1.0 = Balanced, 2.0 = Ultra (4K)
uniform float uThermalGlow;     // 0.0 or 1.0
uniform float uLiquidSheen;     // 0.0 or 1.0
uniform float uTrailMode;       // 0.0 or 1.0
uniform vec3 uGravityVec;       // xy = unit gravity direction, z = normalized gravity magnitude (0..1)
uniform vec3 uLightPos;         // xyz = dynamic studio light source position in normalized viewport space

// Blackbody incandescent ramp for hot metals, magma, plasma
vec3 blackbodyColor(float t) {
  vec3 c1 = vec3(0.96, 0.24, 0.05);
  vec3 c2 = vec3(1.00, 0.65, 0.16);
  vec3 c3 = vec3(1.00, 0.97, 0.88);
  return t < 0.55
    ? mix(c1, c2, t / 0.55)
    : mix(c2, c3, (t - 0.55) / 0.45);
}

// Real-time Schlick Fresnel reflection coefficient F(theta)
float schlickFresnel(float cosTheta, float f0) {
  float m = clamp(1.0 - cosTheta, 0.0, 1.0);
  float m2 = m * m;
  return f0 + (1.0 - f0) * (m2 * m2 * m);
}

void main() {
  vec2 texel = 1.0 / uGridSize;
  vec2 cellCoord = vUv * uGridSize;
  vec2 snappedUv = (floor(cellCoord) + 0.5) * texel;
  vec2 frac = fract(cellCoord);

  vec4 albedo = texture2D(uAlbedoTex, snappedUv);
  vec4 state = texture2D(uStateTex, snappedUv);

  float occ = albedo.a;
  float phase = state.r;    // 0 empty, ~0.25 solid, ~0.43 powder, ~0.67 liquid, ~0.84 gas, 1.0 energy
  float heat = state.g;     // 0..1 thermal emission
  float charge = state.b;   // 0..1 electric excitation
  float glow = state.a;     // 0..1 intrinsic glow

  // Deep obsidian-slate laboratory chamber backdrop with refined vignette
  vec2 centerDelta = vUv - 0.5;
  float vig = 1.0 - dot(centerDelta, centerDelta) * 0.34;
  vec3 bg = vec3(0.028, 0.033, 0.046) * vig;

  // Fading particle motion trail buffer (active across ALL tiers including Mobile-Lite)
  vec4 trailSample = uTrailMode > 0.5 ? texture2D(uTrailTex, vUv) : vec4(0.0);
  float trailAlpha = trailSample.a;

  // Empty pixel path
  if (occ < 0.02) {
    vec3 emptyCol = bg;

    if (uTrailMode > 0.5 && trailAlpha > 0.01) {
      vec3 trailLuma = trailSample.rgb * (0.72 + 0.35 * trailAlpha);
      emptyCol = mix(emptyCol, trailLuma, clamp(trailAlpha * 0.78, 0.0, 0.88));
      emptyCol += trailSample.rgb * trailAlpha * trailAlpha * 0.24;
    }

    if (uQualityTier < 0.5) {
      gl_FragColor = vec4(clamp(emptyCol, 0.0, 1.0), 1.0);
      return;
    }

    // Tier 1/2: emissive halo spill around hot/glowing/charged cells
    vec3 halo = vec3(0.0);
    if (uThermalGlow > 0.5) {
      vec4 nU = texture2D(uStateTex, snappedUv + vec2(0.0, -texel.y));
      vec4 nD = texture2D(uStateTex, snappedUv + vec2(0.0,  texel.y));
      vec4 nL = texture2D(uStateTex, snappedUv + vec2(-texel.x, 0.0));
      vec4 nR = texture2D(uStateTex, snappedUv + vec2( texel.x, 0.0));

      float eU = max(nU.g, max(nU.a, nU.b * 0.8));
      float eD = max(nD.g, max(nD.a, nD.b * 0.8));
      float eL = max(nL.g, max(nL.a, nL.b * 0.8));
      float eR = max(nR.g, max(nR.a, nR.b * 0.8));

      float sumE = (eU + eD + eL + eR) * 0.25;
      if (sumE > 0.04) {
        vec3 cU = texture2D(uAlbedoTex, snappedUv + vec2(0.0, -texel.y)).rgb * eU;
        vec3 cD = texture2D(uAlbedoTex, snappedUv + vec2(0.0,  texel.y)).rgb * eD;
        vec3 cL = texture2D(uAlbedoTex, snappedUv + vec2(-texel.x, 0.0)).rgb * eL;
        vec3 cR = texture2D(uAlbedoTex, snappedUv + vec2( texel.x, 0.0)).rgb * eR;
        halo = (cU + cD + cL + cR) * 0.16;
      }

      if (uQualityTier > 1.5) {
        vec2 off2 = texel * 2.0;
        vec4 s1 = texture2D(uStateTex, snappedUv + vec2( off2.x,  off2.y));
        vec4 s2 = texture2D(uStateTex, snappedUv + vec2(-off2.x,  off2.y));
        vec4 s3 = texture2D(uStateTex, snappedUv + vec2( off2.x, -off2.y));
        vec4 s4 = texture2D(uStateTex, snappedUv + vec2(-off2.x, -off2.y));
        float bSum = (max(s1.g, s1.a) + max(s2.g, s2.a) + max(s3.g, s3.a) + max(s4.g, s4.a)) * 0.075;
        halo += blackbodyColor(clamp(bSum * 2.5, 0.0, 1.0)) * bSum;
      }
    }

    gl_FragColor = vec4(clamp(emptyCol + halo, 0.0, 1.0), 1.0);
    return;
  }

  vec3 col = albedo.rgb;
  bool isLiquid = (phase > 0.58 && phase < 0.76);
  bool isGasOrEnergy = (phase >= 0.76);

  // 1) Solids & Powders -> Crisp 4K tactile geometry with light-aware micro-bevel
  if (!isLiquid && !isGasOrEnergy) {
    float topHighlight = smoothstep(0.32, 0.0, frac.y) * 0.075;
    float bottomShade = smoothstep(0.68, 1.0, frac.y) * 0.045;
    col += topHighlight - bottomShade;
  }

  // 2) Liquids -> Real-Time View-Angle Fresnel Liquid Glass Depth (Gravity & Light Reactive!)
  if (isLiquid) {
    vec2 gDir = uGravityVec.xy;
    float gMag = uGravityVec.z;
    // Free surface "up" vector points directly opposite gravity
    vec2 upDir = -gDir;
    // Tangent along the gravity-aligned liquid surface
    vec2 surfTangent = vec2(-gDir.y, gDir.x);

    vec4 aU = texture2D(uAlbedoTex, snappedUv + vec2(0.0, -texel.y));
    vec4 aD = texture2D(uAlbedoTex, snappedUv + vec2(0.0,  texel.y));
    vec4 aL = texture2D(uAlbedoTex, snappedUv + vec2(-texel.x, 0.0));
    vec4 aR = texture2D(uAlbedoTex, snappedUv + vec2( texel.x, 0.0));

    if (uQualityTier > 0.5) {
      float wSum = 1.65;
      vec3 smoothCol = col * 1.65;
      if (aL.a > 0.5) { smoothCol += aL.rgb * 0.52; wSum += 0.52; }
      if (aR.a > 0.5) { smoothCol += aR.rgb * 0.52; wSum += 0.52; }
      if (aD.a > 0.5) { smoothCol += aD.rgb * 0.38; wSum += 0.38; }
      if (aU.a > 0.5) { smoothCol += aU.rgb * 0.25; wSum += 0.25; }
      col = smoothCol / wSum;
    }

    if (uLiquidSheen > 0.5) {
      // Detect open-air interfaces on all 4 cardinal sides
      float airU = 1.0 - smoothstep(0.05, 0.45, aU.a);
      float airD = 1.0 - smoothstep(0.05, 0.45, aD.a);
      float airL = 1.0 - smoothstep(0.05, 0.45, aL.a);
      float airR = 1.0 - smoothstep(0.05, 0.45, aR.a);

      // Gravity-oriented "exposed free surface" factor:
      // Automatically tracks TOP when gravity is down, BOTTOM when inverted, SIDES when tilted,
      // and wraps 360° around floating liquid orbs in Zero-G (gMag -> 0)!
      float directionalFreeAir = clamp(
        airU * max(0.0, -upDir.y) +
        airD * max(0.0,  upDir.y) +
        airL * max(0.0, -upDir.x) +
        airR * max(0.0,  upDir.x),
        0.0,
        1.0
      );
      float isotropicAir = clamp((airU + airD + airL + airR) * 0.65, 0.0, 1.0);
      float freeSurface = mix(isotropicAir, directionalFreeAir, gMag);

      // Capillary surface waves aligned along the gravity tangent
      float tangentCoord = dot(cellCoord, surfTangent);
      float depthCoord = dot(cellCoord, gDir);
      float waveA = sin(tangentCoord * 0.44 + uTime * 3.1 + depthCoord * 0.14);
      float waveB = cos(tangentCoord * 0.27 - uTime * 2.3 + depthCoord * 0.28);
      vec2 ripple = surfTangent * (waveA * 0.15 + waveB * 0.07) + gDir * (waveB * 0.11);

      // Reconstruct 3D curved Liquid Glass meniscus surface normal N
      float curveX = (airL * (1.0 - frac.x) - airR * frac.x) * 1.45;
      float curveY = (airU * (1.0 - frac.y) - airD * frac.y) * 1.45;
      float nx = (aL.a - aR.a) * 0.58 - curveX + ripple.x;
      float ny = (aU.a - aD.a) * 0.58 - curveY + ripple.y;
      float nz = clamp(1.0 - (nx * nx + ny * ny) * 0.34, 0.16, 1.0);
      vec3 N = normalize(vec3(nx, ny, nz));

      // Real-time 3D view angle vector V from camera eye to fragment position
      vec3 fragPos = vec3(vUv, 0.0);
      vec3 eyePos = vec3(0.5, 0.5, 1.65);
      vec3 V = normalize(eyePos - fragPos);
      float cosTheta = clamp(dot(N, V), 0.0, 1.0);

      // Dynamic light vector L & Blinn-Phong half-vector H from uLightPos
      vec3 L = normalize(uLightPos - fragPos);
      vec3 H = normalize(L + V);
      float NdotL = clamp(dot(N, L), 0.0, 1.0);

      // Real-time Schlick Fresnel reflection coefficient (higher F0 on luminous/metallic liquids)
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float f0 = mix(0.045, 0.19, smoothstep(0.55, 0.92, lum) * (1.0 - heat));
      float fresnel5 = schlickFresnel(cosTheta, f0);
      float fresnelRim = f0 + (1.0 - f0) * pow(1.0 - cosTheta, 3.0);
      float fresnelCoeff = mix(fresnel5, fresnelRim, 0.45);

      // Gravity-aligned Beer-Lambert optical depth & light-reactive subsurface caustics
      float submerged = clamp(1.0 - freeSurface, 0.0, 1.0);
      float caustic = (0.5 + 0.5 * sin(tangentCoord * 0.36 + depthCoord * 0.24 + uTime * 2.4)) *
                      (0.5 + 0.5 * cos(tangentCoord * 0.22 - depthCoord * 0.30 + uTime * 1.7));
      // Deepen interior color richness along gravity depth axis, illuminated by overhead light angle
      col = mix(col, pow(max(col, vec3(0.001)), vec3(1.12)) * (0.84 + 0.10 * NdotL), submerged * 0.68);
      col += col * caustic * submerged * (0.10 + 0.12 * NdotL);

      // Environment reflection vector R = reflect(-V, N) tinted by chromatic Apple Liquid Glass sky/pearl
      vec3 R = reflect(-V, N);
      float skyFactor = clamp(0.5 - dot(R.xy, gDir) * 0.55, 0.0, 1.0);
      vec3 glassReflCol = mix(
        vec3(0.88, 0.86, 1.0),   // Soft lavender-pearl grazing edge dispersion
        vec3(0.74, 0.92, 1.0),   // Cool crystalline studio sky reflection
        skyFactor
      );

      // Specular highlight from dynamic uLightPos modulated by Fresnel reflectance
      float shininess = uQualityTier > 1.5 ? 36.0 : 24.0;
      float spec = pow(clamp(dot(N, H), 0.0, 1.0), shininess);

      float edgeMask = clamp(freeSurface * 1.15 + isotropicAir * 0.55, 0.0, 1.3);
      col = mix(col, glassReflCol, clamp(fresnelCoeff * (0.26 + 0.62 * edgeMask), 0.0, 0.82));
      col += vec3(0.90, 0.96, 1.0) * spec * (0.22 + 0.56 * freeSurface + 0.32 * fresnelCoeff);

      // Gravity-aligned Liquid Glass meniscus catchlight hairline!
      // Projects sub-cell position onto upDir so hairline moves cleanly to bottom/sides when gravity flips
      vec2 centeredFrac = frac - 0.5;
      float upEdgeDist = clamp(0.5 - dot(centeredFrac, upDir), 0.0, 1.0);
      float meniscusHairline = freeSurface * smoothstep(0.45, 0.0, upEdgeDist) *
        (0.24 + 0.16 * NdotL + 0.10 * (0.5 + 0.5 * waveA));
      col += vec3(0.86, 0.96, 1.0) * meniscusHairline;
    }
  }

  // 3) Gases & Energy -> Soft translucent blending over background + subtle trail integration
  if (isGasOrEnergy) {
    float flicker = 0.90 + 0.10 * sin(uTime * 8.0 + cellCoord.x * 0.7 + cellCoord.y * 0.5);
    vec3 backdrop = uTrailMode > 0.5 ? mix(bg, trailSample.rgb, trailAlpha * 0.45) : bg;
    col = mix(backdrop, col * flicker, clamp(occ * 0.92, 0.28, 1.0));
  }

  // 4) Blackbody Thermal Glow & Emissive Radiance
  if (uThermalGlow > 0.5 && heat > 0.02) {
    vec3 bb = blackbodyColor(heat);
    col = mix(col, bb, clamp(heat * 0.85, 0.0, 0.92));
    col += bb * heat * 0.24;
  }

  // 5) Intrinsic Glow (Plasma, Fire, Radioactive, Neon, Midas, Rainbow) & Electrical Charge
  if (glow > 0.05 && uThermalGlow > 0.5) {
    col += col * glow * 0.30;
  }
  if (charge > 0.08) {
    float sparkPulse = 0.7 + 0.3 * sin(uTime * 22.0 + cellCoord.x);
    col = mix(col, vec3(0.74, 0.94, 1.0), charge * 0.65 * sparkPulse);
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class WebGLParticleRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private offscreenCanvas: HTMLCanvasElement | null = null;
  private offscreenCtx: CanvasRenderingContext2D | null = null;
  private imageData2d: ImageData | null = null;

  public backend: RendererBackend = 'Canvas2D';
  public isSoftwareGl = false;

  private program: WebGLProgram | null = null;
  private vbo: WebGLBuffer | null = null;
  private albedoTex: WebGLTexture | null = null;
  private stateTex: WebGLTexture | null = null;
  private trailTex: WebGLTexture | null = null;

  // Cached uniform locations
  private locAlbedo: WebGLUniformLocation | null = null;
  private locState: WebGLUniformLocation | null = null;
  private locTrail: WebGLUniformLocation | null = null;
  private locGridSize: WebGLUniformLocation | null = null;
  private locTime: WebGLUniformLocation | null = null;
  private locQualityTier: WebGLUniformLocation | null = null;
  private locThermalGlow: WebGLUniformLocation | null = null;
  private locLiquidSheen: WebGLUniformLocation | null = null;
  private locTrailMode: WebGLUniformLocation | null = null;
  private locGravityVec: WebGLUniformLocation | null = null;
  private locLightPos: WebGLUniformLocation | null = null;

  // Interactive light source focus (updated smoothly from pointer/touch position)
  private lightFocus: { x: number; y: number } | null = null;

  // Pre-allocated zero-GC CPU->GPU transfer byte buffers
  private gridWidth = 0;
  private gridHeight = 0;
  private albedoBytes = new Uint8Array(0);
  private stateBytes = new Uint8Array(0);
  private trailBytes = new Uint8Array(0);

  private contextLost = false;
  private startTime = performance.now();

  constructor(canvas: HTMLCanvasElement, gridWidth: number, gridHeight: number) {
    this.canvas = canvas;
    this.initContext();
    this.allocateBuffers(gridWidth, gridHeight);

    this.canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  /** Steer the dynamic Liquid Glass studio light toward a normalized viewport coordinate (0..1) */
  public setLightFocus(normX: number, normY: number): void {
    if (!this.lightFocus) {
      this.lightFocus = { x: normX, y: normY };
    } else {
      this.lightFocus.x = normX;
      this.lightFocus.y = normY;
    }
  }

  /** Return the Liquid Glass studio light to its ambient gravity-aligned dome arc */
  public clearLightFocus(): void {
    this.lightFocus = null;
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = () => {
    this.contextLost = false;
    this.initContext();
    this.allocateBuffers(this.gridWidth, this.gridHeight);
  };

  private initContext(): void {
    const attrs: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    };

    const gl2 = this.canvas.getContext('webgl2', attrs);
    const gl1 = !gl2 ? this.canvas.getContext('webgl', attrs) : null;
    const gl = gl2 || gl1;

    if (gl) {
      this.gl = gl;
      this.backend = gl2 ? 'WebGL2' : 'WebGL1';

      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
      this.isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(rendererStr);

      if (!this.buildPipeline(gl)) {
        this.gl = null;
        this.initCanvas2dFallback();
      }
    } else {
      this.initCanvas2dFallback();
    }
  }

  private initCanvas2dFallback(): void {
    this.backend = 'Canvas2D';
    this.ctx2d = this.canvas.getContext('2d', { alpha: false });
    if (this.ctx2d) {
      this.ctx2d.imageSmoothingEnabled = false;
    }
    this.offscreenCanvas = document.createElement('canvas');
    this.offscreenCtx = this.offscreenCanvas.getContext('2d');
  }

  private compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  private buildPipeline(gl: WebGLRenderingContext): boolean {
    const vs = this.compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return false;

    const prog = gl.createProgram();
    if (!prog) return false;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return false;
    }

    this.program = prog;
    gl.useProgram(prog);

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    this.vbo = vbo;

    this.locAlbedo = gl.getUniformLocation(prog, 'uAlbedoTex');
    this.locState = gl.getUniformLocation(prog, 'uStateTex');
    this.locTrail = gl.getUniformLocation(prog, 'uTrailTex');
    this.locGridSize = gl.getUniformLocation(prog, 'uGridSize');
    this.locTime = gl.getUniformLocation(prog, 'uTime');
    this.locQualityTier = gl.getUniformLocation(prog, 'uQualityTier');
    this.locThermalGlow = gl.getUniformLocation(prog, 'uThermalGlow');
    this.locLiquidSheen = gl.getUniformLocation(prog, 'uLiquidSheen');
    this.locTrailMode = gl.getUniformLocation(prog, 'uTrailMode');
    this.locGravityVec = gl.getUniformLocation(prog, 'uGravityVec');
    this.locLightPos = gl.getUniformLocation(prog, 'uLightPos');

    this.albedoTex = this.createDataTexture(gl, 0, gl.NEAREST);
    this.stateTex = this.createDataTexture(gl, 1, gl.NEAREST);
    this.trailTex = this.createDataTexture(gl, 2, gl.LINEAR);

    gl.uniform1i(this.locAlbedo, 0);
    gl.uniform1i(this.locState, 1);
    gl.uniform1i(this.locTrail, 2);

    return true;
  }

  private createDataTexture(
    gl: WebGLRenderingContext,
    unit: number,
    filter: number
  ): WebGLTexture | null {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  /** Pre-allocate packed byte arrays and GPU textures once per grid resolution */
  public allocateBuffers(gridWidth: number, gridHeight: number): void {
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
    const byteLen = gridWidth * gridHeight * 4;
    this.albedoBytes = new Uint8Array(byteLen);
    this.stateBytes = new Uint8Array(byteLen);
    this.trailBytes = new Uint8Array(byteLen);

    if (this.gl && !this.contextLost) {
      const gl = this.gl;
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.albedoTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gridWidth, gridHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.albedoBytes);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.stateTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gridWidth, gridHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.stateBytes);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.trailTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gridWidth, gridHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.trailBytes);
    } else if (this.offscreenCanvas && this.offscreenCtx) {
      this.offscreenCanvas.width = gridWidth;
      this.offscreenCanvas.height = gridHeight;
      this.imageData2d = this.offscreenCtx.createImageData(gridWidth, gridHeight);
    }
  }

  /** Wipe the fading trail persistence buffer immediately (e.g., on clear/preset switch) */
  public clearTrails(): void {
    this.trailBytes.fill(0);
    if (this.gl && !this.contextLost && this.trailTex && this.gridWidth > 0 && this.gridHeight > 0) {
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.trailTex);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        this.gridWidth,
        this.gridHeight,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        this.trailBytes
      );
    }
  }

  public resizeViewport(cssWidth: number, cssHeight: number, qualityTier: ShaderQualityTier): void {
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const maxDpr = this.isSoftwareGl || qualityTier === 0 ? 1 : qualityTier === 1 ? 1.5 : 2.5;
    const dpr = Math.min(rawDpr, maxDpr);
    const targetW = Math.max(1, Math.floor(cssWidth * dpr));
    const targetH = Math.max(1, Math.floor(cssHeight * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    if (this.gl && !this.contextLost) {
      this.gl.viewport(0, 0, targetW, targetH);
    }
  }

  public render(sim: SandboxSimulation, qualityTier: ShaderQualityTier, effects: ShaderEffectFlags): void {
    if (sim.width !== this.gridWidth || sim.height !== this.gridHeight) {
      this.allocateBuffers(sim.width, sim.height);
    }

    sim.packTextures(this.albedoBytes, this.stateBytes);

    if (effects.trailMode) {
      updateTrailBuffer(
        sim.ids,
        sim.vx,
        sim.vy,
        this.albedoBytes,
        this.stateBytes,
        this.trailBytes,
        effects.trailDecay ?? 0.88
      );
    }

    if (this.gl && !this.contextLost && this.program) {
      const gl = this.gl;
      gl.useProgram(this.program);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.albedoTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.gridWidth, this.gridHeight, gl.RGBA, gl.UNSIGNED_BYTE, this.albedoBytes);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.stateTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.gridWidth, this.gridHeight, gl.RGBA, gl.UNSIGNED_BYTE, this.stateBytes);

      if (effects.trailMode) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, this.trailTex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.gridWidth, this.gridHeight, gl.RGBA, gl.UNSIGNED_BYTE, this.trailBytes);
      }

      const timeSec = (performance.now() - this.startTime) * 0.001;
      const fresnelParams = computeFresnelLiquidParams(
        sim.gravityX,
        sim.gravityY,
        timeSec,
        this.lightFocus
      );

      gl.uniform2f(this.locGridSize, this.gridWidth, this.gridHeight);
      gl.uniform1f(this.locTime, timeSec);
      gl.uniform1f(this.locQualityTier, qualityTier);
      gl.uniform1f(this.locThermalGlow, effects.thermalGlow ? 1.0 : 0.0);
      gl.uniform1f(this.locLiquidSheen, effects.liquidSheen ? 1.0 : 0.0);
      gl.uniform1f(this.locTrailMode, effects.trailMode ? 1.0 : 0.0);
      gl.uniform3f(
        this.locGravityVec,
        fresnelParams.gravityDirX,
        fresnelParams.gravityDirY,
        fresnelParams.gravityMagNorm
      );
      gl.uniform3f(
        this.locLightPos,
        fresnelParams.lightX,
        fresnelParams.lightY,
        fresnelParams.lightZ
      );

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }

    // Automatic Canvas2D fallback if WebGL unavailable
    if (this.ctx2d && this.offscreenCtx && this.offscreenCanvas && this.imageData2d) {
      const dst = this.imageData2d.data;
      const src = this.albedoBytes;
      const st = this.stateBytes;
      const tr = this.trailBytes;
      for (let i = 0; i < src.length; i += 4) {
        if (src[i + 3] === 0) {
          if (effects.trailMode && tr[i + 3] > 6) {
            const a = tr[i + 3] / 255;
            dst[i] = Math.round(7 + tr[i] * a * 0.78);
            dst[i + 1] = Math.round(8 + tr[i + 1] * a * 0.78);
            dst[i + 2] = Math.round(12 + tr[i + 2] * a * 0.78);
            dst[i + 3] = 255;
          } else {
            dst[i] = 7;
            dst[i + 1] = 8;
            dst[i + 2] = 12;
            dst[i + 3] = 255;
          }
        } else {
          const heat = effects.thermalGlow ? st[i + 1] / 255 : 0;
          dst[i] = Math.min(255, src[i] + heat * 160);
          dst[i + 1] = Math.min(255, src[i + 1] + heat * 70);
          dst[i + 2] = src[i + 2];
          dst[i + 3] = 255;
        }
      }
      this.offscreenCtx.putImageData(this.imageData2d, 0, 0);
      this.ctx2d.imageSmoothingEnabled = false;
      this.ctx2d.drawImage(this.offscreenCanvas, 0, 0, this.canvas.width, this.canvas.height);
    }
  }

  public getGpuMemoryEstimateKB(): number {
    return Math.round((this.gridWidth * this.gridHeight * 4 * 3) / 1024);
  }

  public dispose(): void {
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    if (this.gl) {
      if (this.albedoTex) this.gl.deleteTexture(this.albedoTex);
      if (this.stateTex) this.gl.deleteTexture(this.stateTex);
      if (this.trailTex) this.gl.deleteTexture(this.trailTex);
      if (this.vbo) this.gl.deleteBuffer(this.vbo);
      if (this.program) this.gl.deleteProgram(this.program);
      this.gl = null;
    }
  }
}
