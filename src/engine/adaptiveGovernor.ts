import { QualityPreset } from './types';

export type ShaderQualityTier = 0 | 1 | 2; // 0 = Mobile-Lite, 1 = Balanced, 2 = Ultra

export interface GridResolution {
  width: number;
  height: number;
  label: string;
}

export const RESOLUTION_PROFILES: Record<'low' | 'balanced' | 'ultra', GridResolution> = {
  low: { width: 160, height: 90, label: '160×90' },
  balanced: { width: 224, height: 126, label: '224×126' },
  ultra: { width: 288, height: 162, label: '288×162' },
};

const CELL_BUDGET: Record<'low' | 'balanced' | 'ultra', number> = {
  low: 14400,
  balanced: 28224,
  ultra: 46656,
};

/** Compute square-cell grid dimensions matched to viewport aspect ratio */
export function computeGridForAspect(
  aspectRatio: number,
  resolutionKey: 'low' | 'balanced' | 'ultra'
): { width: number; height: number } {
  const safeAspect = Math.max(0.55, Math.min(2.6, aspectRatio || 16 / 9));
  const budget = CELL_BUDGET[resolutionKey];
  const rawW = Math.sqrt(budget * safeAspect);
  const rawH = rawW / safeAspect;
  // Round to multiples of 4 for clean GPU texture alignment
  const width = Math.max(88, Math.min(340, Math.round(rawW / 4) * 4));
  const height = Math.max(84, Math.min(240, Math.round(rawH / 4) * 4));
  return { width, height };
}

export interface AdaptiveSnapshot {
  fps: number;
  avgFrameMs: number;
  shaderTier: ShaderQualityTier;
  tierLabel: 'Mobile-Lite' | 'Balanced' | 'Ultra';
  resolutionKey: 'low' | 'balanced' | 'ultra';
}

/**
 * Rolling frame-time governor that keeps mobile and low-end devices responsive
 * by stepping shader detail down first, then grid resolution if frame budget is exceeded.
 */
export class AdaptiveGovernor {
  private readonly samples = new Float32Array(24);
  private sampleIdx = 0;
  private sampleCount = 0;
  private cooldownFrames = 0;
  private preset: QualityPreset = 'auto';
  private shaderTier: ShaderQualityTier = 2;
  private resolutionKey: 'low' | 'balanced' | 'ultra' = 'balanced';
  private isSoftwareRenderer = false;

  constructor(initialPreset: QualityPreset = 'auto', isMobile = false, isSoftwareRenderer = false) {
    this.preset = initialPreset;
    this.isSoftwareRenderer = isSoftwareRenderer;
    if (isSoftwareRenderer) {
      this.shaderTier = 0;
      this.resolutionKey = 'low';
    } else if (isMobile) {
      this.shaderTier = 1;
      this.resolutionKey = 'low';
    } else {
      this.shaderTier = 2;
      this.resolutionKey = 'balanced';
    }
    this.applyPresetConstraints();
  }

  public setPreset(preset: QualityPreset): void {
    this.preset = preset;
    this.applyPresetConstraints();
  }

  public getPreset(): QualityPreset {
    return this.preset;
  }

  public setSoftwareRenderer(flag: boolean): void {
    this.isSoftwareRenderer = flag;
    if (flag && this.preset === 'auto') {
      this.shaderTier = 0;
      this.resolutionKey = 'low';
    }
  }

  private applyPresetConstraints(): void {
    if (this.preset === 'low') {
      this.shaderTier = 0;
      this.resolutionKey = 'low';
    } else if (this.preset === 'balanced') {
      this.shaderTier = 1;
      this.resolutionKey = 'balanced';
    } else if (this.preset === 'ultra') {
      this.shaderTier = this.isSoftwareRenderer ? 1 : 2;
      this.resolutionKey = 'ultra';
    }
  }

  /**
   * Record frame duration in milliseconds. Returns true if resolution changed and caller should resize.
   */
  public recordFrame(frameMs: number): { resolutionChanged: boolean; tierChanged: boolean } {
    const clamped = Math.max(4, Math.min(250, frameMs));
    this.samples[this.sampleIdx] = clamped;
    this.sampleIdx = (this.sampleIdx + 1) % this.samples.length;
    if (this.sampleCount < this.samples.length) this.sampleCount++;

    if (this.preset !== 'auto' || this.sampleCount < 16) {
      return { resolutionChanged: false, tierChanged: false };
    }

    if (this.cooldownFrames > 0) {
      this.cooldownFrames--;
      return { resolutionChanged: false, tierChanged: false };
    }

    const avgMs = this.getAverageFrameMs();
    let tierChanged = false;
    let resolutionChanged = false;

    // Step down if dropping below ~38 FPS (> 26ms per frame)
    if (avgMs > 26) {
      if (this.shaderTier > 0) {
        this.shaderTier = (this.shaderTier - 1) as ShaderQualityTier;
        tierChanged = true;
        this.cooldownFrames = 45;
      } else if (this.resolutionKey === 'ultra') {
        this.resolutionKey = 'balanced';
        resolutionChanged = true;
        this.cooldownFrames = 75;
      } else if (this.resolutionKey === 'balanced') {
        this.resolutionKey = 'low';
        resolutionChanged = true;
        this.cooldownFrames = 75;
      }
    } else if (avgMs < 15.5 && !this.isSoftwareRenderer) {
      // Step up gracefully when comfortably above 60 FPS headroom
      if (this.shaderTier < 2) {
        this.shaderTier = (this.shaderTier + 1) as ShaderQualityTier;
        tierChanged = true;
        this.cooldownFrames = 90;
      } else if (this.resolutionKey === 'low') {
        this.resolutionKey = 'balanced';
        resolutionChanged = true;
        this.cooldownFrames = 120;
      }
    }

    return { resolutionChanged, tierChanged };
  }

  public getAverageFrameMs(): number {
    if (this.sampleCount === 0) return 16.67;
    let sum = 0;
    for (let i = 0; i < this.sampleCount; i++) sum += this.samples[i];
    return sum / this.sampleCount;
  }

  public getSnapshot(): AdaptiveSnapshot {
    const avgFrameMs = this.getAverageFrameMs();
    const fps = avgFrameMs > 0 ? Math.min(120, 1000 / avgFrameMs) : 60;
    const tierLabel = this.shaderTier === 2 ? 'Ultra' : this.shaderTier === 1 ? 'Balanced' : 'Mobile-Lite';
    return {
      fps,
      avgFrameMs,
      shaderTier: this.shaderTier,
      tierLabel,
      resolutionKey: this.resolutionKey,
    };
  }
}
