import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdaptiveGovernor,
  AdaptiveSnapshot,
  computeGridForAspect,
} from './engine/adaptiveGovernor';
import { ELEMENT_BY_ID, ELEMENT_BY_KEY, EXPERIMENT_PRESETS } from './engine/elements';
import { SandboxSimulation } from './engine/simulation';
import {
  BrushShape,
  CategoryId,
  CellInspection,
  ElementDef,
  GravityWell,
  QualityPreset,
  TelemetrySample,
  ToolId,
} from './engine/types';
import { drawVectorAndHudOverlay, OverlayState } from './engine/vectorOverlay';
import {
  RendererBackend,
  ShaderEffectFlags,
  WebGLParticleRenderer,
} from './engine/webglRenderer';
import { soundEngine } from './utils/sound';
import { AnalyticsDrawer } from './components/AnalyticsDrawer';
import { ControlDock } from './components/ControlDock';
import { LabAnalystDrawer } from './components/LabAnalystDrawer';
import { PauseModal } from './components/PauseModal';
import { PeriodicTableModal } from './components/PeriodicTableModal';
import { SettingsGravityDrawer } from './components/SettingsGravityDrawer';
import { TitleOverlay } from './components/TitleOverlay';

type AppShellState = 'title' | 'playing' | 'paused';
const MAX_TELEMETRY_SAMPLES = 240;

export default function App() {
  const initialAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [shellState, setShellState] = useState<AppShellState>(
    initialAutostart ? 'playing' : 'title'
  );
  const [simPaused, setSimPaused] = useState(false);

  // Interactive Sandbox Controls State
  const [activeCategory, setActiveCategory] = useState<CategoryId>('land');
  const [activeTool, setActiveTool] = useState<ToolId>('draw');
  const [selectedElement, setSelectedElement] = useState<ElementDef>(ELEMENT_BY_KEY.sand);
  const [brushRadius, setBrushRadius] = useState(5);
  const [brushShape, setBrushShape] = useState<BrushShape>('circle');
  const [replaceMode, setReplaceMode] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [muted, setMuted] = useState(false);
  const [experimentName, setExperimentName] = useState('Density Column');

  // Modals & Drawers
  const [periodicOpen, setPeriodicOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [analystOpen, setAnalystOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Gravity & Renderer Telemetry State (throttled ~4 Hz from RAF loop)
  const [gravityX, setGravityX] = useState(0);
  const [gravityY, setGravityY] = useState(9.81);
  const [gravityWells, setGravityWells] = useState<GravityWell[]>([]);
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>('auto');
  const [shaderEffects, setShaderEffects] = useState<ShaderEffectFlags>({
    thermalGlow: true,
    liquidSheen: true,
    trailMode: true,
    trailDecay: 0.88,
  });
  const [rendererBackend, setRendererBackend] = useState<RendererBackend>('WebGL2');
  const [gpuMemoryKB, setGpuMemoryKB] = useState(220);
  const [adaptiveSnapshot, setAdaptiveSnapshot] = useState<AdaptiveSnapshot>({
    fps: 60,
    avgFrameMs: 16.6,
    shaderTier: 2,
    tierLabel: 'Ultra',
    resolutionKey: 'balanced',
  });
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Live Telemetry & Inspection
  const [telemetrySamples, setTelemetrySamples] = useState<TelemetrySample[]>([]);
  const [latestTelemetry, setLatestTelemetry] = useState<TelemetrySample | null>(null);
  const [inspection, setInspection] = useState<CellInspection | null>(null);
  const [pinnedLookup, setPinnedLookup] = useState<CellInspection | null>(null);

  // Imperative refs decoupled from React reconciliation
  const viewportWrapRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SandboxSimulation | null>(null);
  const rendererRef = useRef<WebGLParticleRenderer | null>(null);
  const governorRef = useRef<AdaptiveGovernor | null>(null);

  // Mutable live config refs read inside 60Hz loop without tearing down canvas
  const shellStateRef = useRef<AppShellState>(shellState);
  const simPausedRef = useRef(simPaused);
  const activeToolRef = useRef(activeTool);
  const selectedElementRef = useRef(selectedElement);
  const brushRadiusRef = useRef(brushRadius);
  const brushShapeRef = useRef(brushShape);
  const replaceModeRef = useRef(replaceMode);
  const showVectorsRef = useRef(showVectors);
  const shaderEffectsRef = useRef(shaderEffects);

  shellStateRef.current = shellState;
  simPausedRef.current = simPaused;
  activeToolRef.current = activeTool;
  selectedElementRef.current = selectedElement;
  brushRadiusRef.current = brushRadius;
  brushShapeRef.current = brushShape;
  replaceModeRef.current = replaceMode;
  showVectorsRef.current = showVectors;
  shaderEffectsRef.current = shaderEffects;

  // Pointer & Multi-Touch gesture refs
  const overlayStateRef = useRef<OverlayState>({
    showVectors: true,
    cursorGridX: 0,
    cursorGridY: 0,
    cursorInside: false,
    brushRadius: 5,
    brushShape: 'circle',
    activeTool: 'draw',
    activeWellId: null,
    pinchActive: false,
  });
  const pointerDownRef = useRef(false);
  const lastGridPosRef = useRef<{ x: number; y: number } | null>(null);
  const draggingWellIdRef = useRef<string | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartRadiusRef = useRef<number>(5);

  // Sync body dataset state for Game Shell observability
  useEffect(() => {
    document.body.dataset.state = shellState;
  }, [shellState]);

  const syncGravityUi = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    setGravityX(sim.gravityX);
    setGravityY(sim.gravityY);
    setGravityWells([...sim.gravityWells]);
  }, []);

  const syncUndoUi = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    setCanUndo(sim.canUndo());
    setCanRedo(sim.canRedo());
  }, []);

  const handleStartSandbox = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const sim = simRef.current;
    if (sim) {
      sim.loadPreset('fluid_stratification');
      rendererRef.current?.clearTrails();
      setExperimentName('Density Column');
      syncGravityUi();
      setTelemetrySamples([]);
    }
    setSimPaused(false);
    setShellState('playing');
    soundEngine.playClick(540);
  }, [syncGravityUi]);

  // Mount WebGL Renderer, Physics Simulation & 60Hz Loop ONCE
  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    const wrap = viewportWrapRef.current;
    if (!glCanvas || !overlayCanvas || !wrap) return;

    const isMobile = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4;
    const initRect = wrap.getBoundingClientRect();
    const initAspect = initRect.width > 0 && initRect.height > 0 ? initRect.width / initRect.height : 16 / 9;
    const initResKey = isMobile ? 'low' : 'balanced';
    const initialDims = computeGridForAspect(initAspect, initResKey);

    const sim = new SandboxSimulation(initialDims.width, initialDims.height);
    sim.loadPreset(initialAutostart ? 'fluid_stratification' : 'title_showcase');
    simRef.current = sim;

    const renderer = new WebGLParticleRenderer(glCanvas, sim.width, sim.height);
    rendererRef.current = renderer;
    setRendererBackend(renderer.backend);
    setGpuMemoryKB(renderer.getGpuMemoryEstimateKB());

    const governor = new AdaptiveGovernor('auto', isMobile, renderer.isSoftwareGl);
    governorRef.current = governor;
    if (renderer.isSoftwareGl) {
      const target = computeGridForAspect(initAspect, 'low');
      sim.resize(target.width, target.height);
      renderer.allocateBuffers(sim.width, sim.height);
      setGpuMemoryKB(renderer.getGpuMemoryEstimateKB());
    }

    syncGravityUi();
    setAdaptiveSnapshot(governor.getSnapshot());

    const overlayCtx = overlayCanvas.getContext('2d');

    const updateCanvasSize = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const viewAspect = rect.width / rect.height;
      const gridAspect = sim.width / sim.height;
      if (Math.abs(viewAspect - gridAspect) > 0.22) {
        const nextDims = computeGridForAspect(viewAspect, governor.getSnapshot().resolutionKey);
        sim.resize(nextDims.width, nextDims.height);
        renderer.allocateBuffers(sim.width, sim.height);
        setGpuMemoryKB(renderer.getGpuMemoryEstimateKB());
      }
      renderer.resizeViewport(rect.width, rect.height, governor.getSnapshot().shaderTier);
    };

    const resizeObserver = new ResizeObserver(updateCanvasSize);
    resizeObserver.observe(wrap);
    updateCanvasSize();

    let rafId = 0;
    let lastTime = performance.now();
    let tickAccum = 0;
    let ticksThisSecond = 0;
    let lastTpsSampleMs = lastTime;
    let measuredTps = 60;
    let lastTelemetryPushMs = lastTime;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);

      const rawDtMs = now - lastTime;
      lastTime = now;
      const clampedDt = Math.min(rawDtMs / 1000, 0.05);

      const { resolutionChanged } = governor.recordFrame(rawDtMs);
      const snap = governor.getSnapshot();
      sim.setQualityTier(snap.shaderTier);

      if (resolutionChanged) {
        const rect = wrap.getBoundingClientRect();
        const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 16 / 9;
        const res = computeGridForAspect(aspect, snap.resolutionKey);
        sim.resize(res.width, res.height);
        renderer.allocateBuffers(sim.width, sim.height);
        updateCanvasSize();
        setGpuMemoryKB(renderer.getGpuMemoryEstimateKB());
      }

      const isActiveSim =
        shellStateRef.current === 'title' ||
        (shellStateRef.current === 'playing' && !simPausedRef.current);

      if (isActiveSim) {
        tickAccum += clampedDt;
        const stepInterval = 1 / 60;
        let stepsRun = 0;
        let reacted = false;
        let exploded = false;
        // Max 2 physics substeps per frame to prevent spiral-of-death on low-end mobile
        while (tickAccum >= stepInterval && stepsRun < 2) {
          const ev = sim.step();
          if (ev.explosiveEvent) exploded = true;
          if (ev.reactionEvent) reacted = true;
          tickAccum -= stepInterval;
          stepsRun++;
          ticksThisSecond++;
        }
        if (shellStateRef.current === 'playing') {
          if (exploded) soundEngine.playReaction('explosive');
          else if (reacted) soundEngine.playReaction('soft');
        }
      }

      // 1-draw-call WebGL particle frame
      renderer.render(sim, snap.shaderTier, shaderEffectsRef.current);

      // Synchronized crisp 2D gravity vector & brush overlay
      if (overlayCtx) {
        const rect = wrap.getBoundingClientRect();
        overlayStateRef.current.showVectors = showVectorsRef.current;
        overlayStateRef.current.brushRadius = brushRadiusRef.current;
        overlayStateRef.current.brushShape = brushShapeRef.current;
        overlayStateRef.current.activeTool = activeToolRef.current;
        drawVectorAndHudOverlay(overlayCtx, rect.width, rect.height, sim, overlayStateRef.current);
      }

      // Compute TPS every 500ms
      if (now - lastTpsSampleMs >= 500) {
        measuredTps = (ticksThisSecond * 1000) / (now - lastTpsSampleMs);
        ticksThisSecond = 0;
        lastTpsSampleMs = now;
      }

      // Throttled 4Hz React HUD & Analytics update (never 60Hz setState!)
      if (now - lastTelemetryPushMs >= 250) {
        lastTelemetryPushMs = now;
        const sample = sim.sampleTelemetry(measuredTps);
        setLatestTelemetry(sample);
        setAdaptiveSnapshot(snap);
        if (shellStateRef.current === 'playing') {
          setTelemetrySamples((prev) => {
            const next = prev.length >= MAX_TELEMETRY_SAMPLES ? prev.slice(1) : prev.slice();
            next.push(sample);
            return next;
          });
        }
      }
    };

    rafId = requestAnimationFrame(frame);

    const handleWindowBlur = () => {
      pointerDownRef.current = false;
      draggingWellIdRef.current = null;
      activePointersRef.current.clear();
      pinchStartDistRef.current = null;
      overlayStateRef.current.pinchActive = false;
    };
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('blur', handleWindowBlur);
      renderer.dispose();
    };
  }, [initialAutostart, syncGravityUi]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') target.blur();
        return;
      }

      if (shellStateRef.current === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartSandbox();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (periodicOpen) setPeriodicOpen(false);
        else if (analyticsOpen) setAnalyticsOpen(false);
        else if (analystOpen) setAnalystOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else setShellState((prev) => (prev === 'paused' ? 'playing' : 'paused'));
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) simRef.current?.redo();
        else simRef.current?.undo();
        syncUndoUi();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        simRef.current?.redo();
        syncUndoUi();
        return;
      }

      const key = e.key.toLowerCase();
      if (key === ' ') {
        e.preventDefault();
        setSimPaused((p) => !p);
      } else if (key === 'p') {
        setShellState((prev) => (prev === 'paused' ? 'playing' : 'paused'));
      } else if (key === 'v') {
        setShowVectors((v) => !v);
      } else if (key === 'm') {
        setMuted((prev) => {
          soundEngine.setMuted(!prev);
          return !prev;
        });
      } else if (key === 'e') setActiveTool('erase');
      else if (key === 'd') setActiveTool('drag');
      else if (key === 'i') setActiveTool('pick');
      else if (key === 'x') setActiveTool('mix');
      else if (key === 'h') setActiveTool('heat');
      else if (key === 'c') setActiveTool('cool');
      else if (key === 'l') setActiveTool('lookup');
      else if (key === 'k') setActiveTool('shock');
      else if (key === 't') setActiveTool('paint');
      else if (key === 's') setActiveTool('smash');
      else if (key === 'g') setActiveTool('gravity');
      else if (key === '=' || key === '+' || key === ']') {
        setBrushRadius((r) => Math.min(20, r + 1));
      } else if (key === '-' || key === '[') {
        setBrushRadius((r) => Math.max(1, r - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleStartSandbox,
    periodicOpen,
    analyticsOpen,
    analystOpen,
    settingsOpen,
    syncUndoUi,
  ]);

  // Coordinate mapping helper (live getBoundingClientRect)
  const screenToGrid = useCallback((clientX: number, clientY: number) => {
    const wrap = viewportWrapRef.current;
    const sim = simRef.current;
    if (!wrap || !sim) return { gx: 0, gy: 0 };
    const rect = wrap.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    return {
      gx: nx * (sim.width - 1),
      gy: ny * (sim.height - 1),
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shellState !== 'playing') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch-to-resize brush gesture on touch screens
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      pinchStartDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRadiusRef.current = brushRadiusRef.current;
      pointerDownRef.current = false;
      overlayStateRef.current.pinchActive = true;
      return;
    }

    const sim = simRef.current;
    if (!sim) return;
    const { gx, gy } = screenToGrid(e.clientX, e.clientY);
    overlayStateRef.current.cursorGridX = gx;
    overlayStateRef.current.cursorGridY = gy;
    overlayStateRef.current.cursorInside = true;

    const tool = activeToolRef.current;

    if (tool === 'gravity') {
      const existing = sim.findGravityWellAt(gx, gy, 11);
      if (existing) {
        if (e.shiftKey || e.button === 2) {
          existing.strength = -existing.strength;
          existing.label = existing.strength >= 0 ? 'Attractor' : 'Repulsor';
          syncGravityUi();
          soundEngine.playClick(existing.strength >= 0 ? 520 : 340);
          return;
        }
        draggingWellIdRef.current = existing.id;
        overlayStateRef.current.activeWellId = existing.id;
        return;
      }
      const strength = e.shiftKey || e.button === 2 ? -28 : 28;
      const well = sim.addGravityWell(gx, gy, strength);
      draggingWellIdRef.current = well.id;
      overlayStateRef.current.activeWellId = well.id;
      syncGravityUi();
      soundEngine.playClick(strength > 0 ? 560 : 320);
      return;
    }

    if (tool === 'lookup') {
      const info = sim.inspectCell(gx, gy);
      setInspection(info);
      setPinnedLookup(info);
      soundEngine.playClick(620);
      return;
    }

    if (tool === 'pick') {
      const res = sim.applyToolStroke(gx, gy, gx, gy, 'pick', 0, 1, 'circle', false);
      if (res.pickedElementId && ELEMENT_BY_ID[res.pickedElementId]) {
        setSelectedElement(ELEMENT_BY_ID[res.pickedElementId]);
        setActiveTool('draw');
        soundEngine.playClick(700);
      }
      return;
    }

    sim.pushUndoSnapshot();
    syncUndoUi();
    pointerDownRef.current = true;
    lastGridPosRef.current = { x: gx, y: gy };
    sim.applyToolStroke(
      gx,
      gy,
      gx,
      gy,
      tool,
      selectedElementRef.current.id,
      brushRadiusRef.current,
      brushShapeRef.current,
      replaceModeRef.current
    );
    soundEngine.playPaint(selectedElementRef.current.state);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shellState !== 'playing') return;
    const sim = simRef.current;
    if (!sim) return;

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Pinch gesture resizing brush radius smoothly
    if (activePointersRef.current.size === 2 && pinchStartDistRef.current !== null) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ratio = dist / Math.max(20, pinchStartDistRef.current);
      const nextR = Math.max(1, Math.min(20, Math.round(pinchStartRadiusRef.current * ratio)));
      setBrushRadius(nextR);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const { gx, gy } = screenToGrid(midX, midY);
      overlayStateRef.current.cursorGridX = gx;
      overlayStateRef.current.cursorGridY = gy;
      overlayStateRef.current.cursorInside = true;
      return;
    }

    const { gx, gy } = screenToGrid(e.clientX, e.clientY);
    overlayStateRef.current.cursorGridX = gx;
    overlayStateRef.current.cursorGridY = gy;
    overlayStateRef.current.cursorInside = true;
    rendererRef.current?.setLightFocus(gx / Math.max(1, sim.width), gy / Math.max(1, sim.height));

    // Live lightweight cell coordinate inspection
    const cellInfo = sim.inspectCell(gx, gy);
    setInspection(cellInfo);

    if (draggingWellIdRef.current) {
      const well = sim.gravityWells.find((w) => w.id === draggingWellIdRef.current);
      if (well) {
        well.x = Math.max(4, Math.min(sim.width - 5, gx));
        well.y = Math.max(4, Math.min(sim.height - 5, gy));
        syncGravityUi();
      }
      return;
    }

    if (!pointerDownRef.current) return;

    const prev = lastGridPosRef.current ?? { x: gx, y: gy };
    sim.applyToolStroke(
      prev.x,
      prev.y,
      gx,
      gy,
      activeToolRef.current,
      selectedElementRef.current.id,
      brushRadiusRef.current,
      brushShapeRef.current,
      replaceModeRef.current
    );
    lastGridPosRef.current = { x: gx, y: gy };
    soundEngine.playPaint(selectedElementRef.current.state);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartDistRef.current = null;
      overlayStateRef.current.pinchActive = false;
    }
    pointerDownRef.current = false;
    lastGridPosRef.current = null;
    draggingWellIdRef.current = null;
    overlayStateRef.current.activeWellId = null;
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shellState !== 'playing' || activeTool !== 'gravity') return;
    const sim = simRef.current;
    if (!sim) return;
    const { gx, gy } = screenToGrid(e.clientX, e.clientY);
    const well = sim.findGravityWellAt(gx, gy, 11);
    if (well) {
      sim.removeGravityWell(well.id);
      syncGravityUi();
      soundEngine.playClick(280);
    }
  };

  const handleLoadPreset = (presetId: string) => {
    const sim = simRef.current;
    if (!sim) return;
    sim.pushUndoSnapshot();
    sim.loadPreset(presetId);
    rendererRef.current?.clearTrails();
    const meta = EXPERIMENT_PRESETS.find((p) => p.id === presetId);
    setExperimentName(meta?.name ?? 'Custom Experiment');
    setTelemetrySamples([]);
    syncGravityUi();
    syncUndoUi();
    soundEngine.playClick(580);
  };

  const handleUpdateShaderEffects = useCallback((next: ShaderEffectFlags) => {
    if (!next.trailMode) {
      rendererRef.current?.clearTrails();
    }
    setShaderEffects(next);
  }, []);

  const handleSetQualityPreset = (preset: QualityPreset) => {
    setQualityPreset(preset);
    const gov = governorRef.current;
    const sim = simRef.current;
    const renderer = rendererRef.current;
    const wrap = viewportWrapRef.current;
    if (!gov || !sim || !renderer || !wrap) return;
    gov.setPreset(preset);
    const snap = gov.getSnapshot();
    const rect = wrap.getBoundingClientRect();
    const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 16 / 9;
    const res = computeGridForAspect(aspect, snap.resolutionKey);
    sim.resize(res.width, res.height);
    renderer.allocateBuffers(sim.width, sim.height);
    renderer.resizeViewport(rect.width, rect.height, snap.shaderTier);
    setGpuMemoryKB(renderer.getGpuMemoryEstimateKB());
    setAdaptiveSnapshot(snap);
  };

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex flex-col bg-[#08090C] text-[#F5F5F7]">
      {/* Main Full-Bleed WebGL Simulation Stage */}
      <main
        ref={viewportWrapRef}
        data-testid="sandbox-viewport"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          overlayStateRef.current.cursorInside = false;
          rendererRef.current?.clearLightFocus();
        }}
        onDoubleClick={handleDoubleClick}
        onContextMenu={(e) => {
          if (activeTool === 'gravity') e.preventDefault();
        }}
        className="relative flex-1 min-h-0 w-full overflow-hidden touch-none cursor-crosshair bg-[#08090C]"
      >
        {/* GPU WebGL Particle Canvas */}
        <canvas
          ref={glCanvasRef}
          data-testid="webgl-particle-canvas"
          className="absolute inset-0 w-full h-full block"
        />

        {/* Synchronized Crisp 2D Gravity Vector & Brush Ring Overlay */}
        <canvas
          ref={overlayCanvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />

        {/* Minimal World-Matched Top Corner Chip when Gravity Tool is Active */}
        {shellState === 'playing' && activeTool === 'gravity' && (
          <div className="absolute top-3 left-3 z-20 pointer-events-none px-3.5 py-2 rounded-xl bg-[#10131C]/95 border border-[#30D158]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.45)] text-xs text-[#E8EEF8]">
            <span className="font-semibold text-[#30D158]">Gravity Mode</span>
            <span className="text-[#9AA4B8] ml-2">
              Tap to place · Drag to move · Shift/Right-click flips polarity · Double-click removes
            </span>
          </div>
        )}

        {/* Pinned Lookup Inspection Card (Opaque obsidian specular glass; no backdrop-blur over WebGL canvas) */}
        {shellState === 'playing' && pinnedLookup && (
          <div className="absolute top-3 right-3 z-20 w-64 rounded-2xl bg-[#10131C]/96 border border-white/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_18px_40px_rgba(0,0,0,0.55)] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-white">
                  {pinnedLookup.element ? pinnedLookup.element.name : 'Empty Vacuum'}
                  {pinnedLookup.element?.symbol ? (
                    <span className="ml-1.5 font-mono-tabular text-xs text-[#64D2FF]">
                      {pinnedLookup.element.symbol}
                    </span>
                  ) : null}
                </div>
                {pinnedLookup.element?.atomicNumber && (
                  <div className="text-[11px] font-mono-tabular text-[#8E96A8]">
                    Z = {pinnedLookup.element.atomicNumber} · {pinnedLookup.element.atomicMass} u
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPinnedLookup(null)}
                aria-label="Close element lookup card"
                className="text-xs text-[#8E96A8] hover:text-white px-1.5 py-0.5 cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 mt-2.5 text-[11px] font-mono-tabular text-[#C4CAD6]">
              <span>Temp: {pinnedLookup.tempC.toFixed(1)}°C</span>
              <span>
                Dens: {pinnedLookup.element ? `${pinnedLookup.element.density} g/cm³` : '0'}
              </span>
              <span>
                Vel: ({pinnedLookup.vx.toFixed(1)}, {pinnedLookup.vy.toFixed(1)})
              </span>
              <span>
                g: ({pinnedLookup.gx.toFixed(1)}, {pinnedLookup.gy.toFixed(1)})
              </span>
            </div>
            {pinnedLookup.element && (
              <p className="text-[11px] text-[#98A0B3] mt-2 leading-relaxed">
                {pinnedLookup.element.description}
              </p>
            )}
          </div>
        )}
      </main>

      {/* Sandboxels-Inspired Apple Control Dock (hidden on Title Screen so live world dominates) */}
      {shellState !== 'title' && (
        <ControlDock
          paused={simPaused}
          brushRadius={brushRadius}
          brushShape={brushShape}
          replaceMode={replaceMode}
          activeTool={activeTool}
          activeCategory={activeCategory}
          selectedElement={selectedElement}
          showVectors={showVectors}
          trailMode={shaderEffects.trailMode}
          muted={muted}
          canUndo={canUndo}
          canRedo={canRedo}
          telemetry={latestTelemetry}
          inspection={inspection}
          adaptiveSnapshot={adaptiveSnapshot}
          rendererBackend={rendererBackend}
          onTogglePause={() => {
            setSimPaused((p) => !p);
            soundEngine.playClick(420);
          }}
          onStep={() => {
            setSimPaused(true);
            simRef.current?.step();
            soundEngine.playClick(500);
          }}
          onChangeBrush={(delta) =>
            setBrushRadius((r) => Math.max(1, Math.min(20, r + delta)))
          }
          onCycleBrushShape={() =>
            setBrushShape((s) =>
              s === 'circle' ? 'square' : s === 'square' ? 'spray' : 'circle'
            )
          }
          onToggleReplace={() => setReplaceMode((r) => !r)}
          onUndo={() => {
            simRef.current?.undo();
            rendererRef.current?.clearTrails();
            syncUndoUi();
            soundEngine.playClick(380);
          }}
          onRedo={() => {
            simRef.current?.redo();
            rendererRef.current?.clearTrails();
            syncUndoUi();
            soundEngine.playClick(460);
          }}
          onClear={() => {
            simRef.current?.clear();
            rendererRef.current?.clearTrails();
            syncGravityUi();
            syncUndoUi();
            setTelemetrySamples([]);
            setPinnedLookup(null);
            soundEngine.playClick(260);
          }}
          onSelectTool={(tool) => {
            setActiveTool(tool);
            soundEngine.playClick(480);
          }}
          onSelectCategory={(cat) => {
            setActiveCategory(cat);
            soundEngine.playClick(440);
          }}
          onSelectElement={(el) => {
            setSelectedElement(el);
            setActiveTool('draw');
            soundEngine.playClick(520);
          }}
          onLoadPreset={handleLoadPreset}
          onToggleVectors={() => {
            setShowVectors((v) => !v);
            soundEngine.playClick(510);
          }}
          onToggleTrails={() => {
            handleUpdateShaderEffects({
              ...shaderEffectsRef.current,
              trailMode: !shaderEffectsRef.current.trailMode,
            });
            soundEngine.playClick(530);
          }}
          onToggleMute={() => {
            setMuted((prev) => {
              soundEngine.setMuted(!prev);
              return !prev;
            });
          }}
          onOpenPeriodicModal={() => setPeriodicOpen(true)}
          onOpenAnalytics={() => {
            setAnalystOpen(false);
            setSettingsOpen(false);
            setAnalyticsOpen(true);
          }}
          onOpenAnalyst={() => {
            setAnalyticsOpen(false);
            setSettingsOpen(false);
            setAnalystOpen(true);
          }}
          onOpenSettings={() => {
            setAnalyticsOpen(false);
            setAnalystOpen(false);
            setSettingsOpen(true);
          }}
        />
      )}

      {/* Title Screen Overlay over Live Physics Centerpiece */}
      {shellState === 'title' && (
        <TitleOverlay onStart={handleStartSandbox} rendererBackend={rendererBackend} />
      )}

      {/* Pause Modal */}
      <PauseModal
        open={shellState === 'paused'}
        telemetry={latestTelemetry}
        onResume={() => setShellState('playing')}
        onReset={() => {
          handleLoadPreset('fluid_stratification');
          setShellState('playing');
          setSimPaused(false);
        }}
        onTitle={() => {
          simRef.current?.loadPreset('title_showcase');
          rendererRef.current?.clearTrails();
          syncGravityUi();
          setShellState('title');
          setSimPaused(false);
        }}
      />

      {/* Full 18-Column Periodic Table Modal (All 118 Elements) */}
      <PeriodicTableModal
        open={periodicOpen}
        selectedElementId={selectedElement.id}
        onSelect={(el) => {
          setSelectedElement(el);
          setActiveCategory('periodic');
          setActiveTool('draw');
          soundEngine.playClick(560);
        }}
        onClose={() => setPeriodicOpen(false)}
      />

      {/* Real-Time Analytics & CSV/JSON Export Drawer */}
      <AnalyticsDrawer
        open={analyticsOpen}
        samples={telemetrySamples}
        latest={latestTelemetry}
        gridWidth={simRef.current?.width ?? 224}
        gridHeight={simRef.current?.height ?? 126}
        experimentName={experimentName}
        onClearLogs={() => setTelemetrySamples([])}
        onClose={() => setAnalyticsOpen(false)}
      />

      {/* Deep Lab Analysis Drawer (gemini-4-carbon, ThinkingLevel.HIGH) */}
      <LabAnalystDrawer
        open={analystOpen}
        latest={latestTelemetry}
        onClose={() => setAnalystOpen(false)}
      />

      {/* Gravity & WebGL Renderer Settings Drawer */}
      <SettingsGravityDrawer
        open={settingsOpen}
        gravityX={gravityX}
        gravityY={gravityY}
        gravityWells={gravityWells}
        showVectors={showVectors}
        qualityPreset={qualityPreset}
        adaptiveSnapshot={adaptiveSnapshot}
        rendererBackend={rendererBackend}
        gpuMemoryKB={gpuMemoryKB}
        shaderEffects={shaderEffects}
        onSetGravity={(gx, gy) => {
          if (!simRef.current) return;
          simRef.current.gravityX = gx;
          simRef.current.gravityY = gy;
          syncGravityUi();
        }}
        onAddWell={(polarity) => {
          const sim = simRef.current;
          if (!sim) return;
          sim.addGravityWell(
            sim.width * (0.35 + Math.random() * 0.3),
            sim.height * (0.35 + Math.random() * 0.3),
            polarity * 28
          );
          syncGravityUi();
        }}
        onUpdateWellStrength={(id, strength) => {
          const sim = simRef.current;
          if (!sim) return;
          const well = sim.gravityWells.find((w) => w.id === id);
          if (well) {
            well.strength = strength;
            well.label = strength >= 0 ? 'Attractor' : 'Repulsor';
            syncGravityUi();
          }
        }}
        onRemoveWell={(id) => {
          simRef.current?.removeGravityWell(id);
          syncGravityUi();
        }}
        onClearWells={() => {
          if (!simRef.current) return;
          simRef.current.gravityWells = [];
          syncGravityUi();
        }}
        onToggleVectors={() => setShowVectors((v) => !v)}
        onSetQualityPreset={handleSetQualityPreset}
        onUpdateShaderEffects={handleUpdateShaderEffects}
        onClearTrails={() => rendererRef.current?.clearTrails()}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
