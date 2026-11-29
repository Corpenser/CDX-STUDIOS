import React, { useMemo, useState } from 'react';
import {
  Play,
  Pause,
  StepForward,
  Minus,
  Plus,
  Undo2,
  Redo2,
  Trash2,
  Replace,
  Circle,
  Square,
  Sparkles,
  Search,
  BarChart3,
  Settings2,
  Volume2,
  VolumeX,
  Compass,
  FlaskConical,
  Atom,
  ChevronDown,
  Waves,
} from 'lucide-react';
import {
  CATEGORIES,
  ELEMENTS,
  ELEMENTS_BY_CATEGORY,
  EXPERIMENT_PRESETS,
  TOOLS,
} from '../engine/elements';
import { AdaptiveSnapshot } from '../engine/adaptiveGovernor';
import { RendererBackend } from '../engine/webglRenderer';
import {
  BrushShape,
  CategoryId,
  CellInspection,
  ElementDef,
  TelemetrySample,
  ToolId,
} from '../engine/types';

const PRISMATIC_KEYS = new Set([
  'dye',
  'petal',
  'coral',
  'confetti',
  'glitter',
  'bead',
  'color_sand',
  'stained_glass',
  'party_popper',
  'color_smoke',
  'spray_paint',
  'random',
  'rainbow',
]);

interface ControlDockProps {
  paused: boolean;
  brushRadius: number;
  brushShape: BrushShape;
  replaceMode: boolean;
  activeTool: ToolId;
  activeCategory: CategoryId;
  selectedElement: ElementDef;
  showVectors: boolean;
  trailMode: boolean;
  muted: boolean;
  canUndo: boolean;
  canRedo: boolean;
  telemetry: TelemetrySample | null;
  inspection: CellInspection | null;
  adaptiveSnapshot: AdaptiveSnapshot;
  rendererBackend: RendererBackend;
  onTogglePause: () => void;
  onStep: () => void;
  onChangeBrush: (delta: number) => void;
  onCycleBrushShape: () => void;
  onToggleReplace: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onSelectTool: (tool: ToolId) => void;
  onSelectCategory: (cat: CategoryId) => void;
  onSelectElement: (el: ElementDef) => void;
  onLoadPreset: (presetId: string) => void;
  onToggleVectors: () => void;
  onToggleTrails: () => void;
  onToggleMute: () => void;
  onOpenPeriodicModal: () => void;
  onOpenAnalytics: () => void;
  onOpenAnalyst: () => void;
  onOpenSettings: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  paused,
  brushRadius,
  brushShape,
  replaceMode,
  activeTool,
  activeCategory,
  selectedElement,
  showVectors,
  trailMode,
  muted,
  canUndo,
  canRedo,
  telemetry,
  inspection,
  adaptiveSnapshot,
  rendererBackend,
  onTogglePause,
  onStep,
  onChangeBrush,
  onCycleBrushShape,
  onToggleReplace,
  onUndo,
  onRedo,
  onClear,
  onSelectTool,
  onSelectCategory,
  onSelectElement,
  onLoadPreset,
  onToggleVectors,
  onToggleTrails,
  onToggleMute,
  onOpenPeriodicModal,
  onOpenAnalytics,
  onOpenAnalyst,
  onOpenSettings,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [presetsPos, setPresetsPos] = useState<{ right: number; bottom: number }>({
    right: 16,
    bottom: 210,
  });
  const presetsBtnRef = React.useRef<HTMLButtonElement | null>(null);

  const togglePresets = () => {
    if (!presetsOpen && presetsBtnRef.current) {
      const rect = presetsBtnRef.current.getBoundingClientRect();
      setPresetsPos({
        right: Math.max(12, window.innerWidth - rect.right),
        bottom: Math.max(12, window.innerHeight - rect.top + 8),
      });
    }
    setPresetsOpen((prev) => !prev);
  };

  const visibleElements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (searchOpen && q.length > 0) {
      return ELEMENTS.filter(
        (el) =>
          el.name.toLowerCase().includes(q) ||
          (el.symbol?.toLowerCase().includes(q) ?? false) ||
          String(el.atomicNumber ?? '') === q
      ).slice(0, 64);
    }
    return ELEMENTS_BY_CATEGORY[activeCategory] ?? [];
  }, [activeCategory, searchOpen, searchQuery]);

  return (
    <section
      aria-label="Sandbox Controls"
      className="w-full liquid-glass-dock select-none shrink-0"
    >
      {/* 1. Compact Monospace Telemetry Strip */}
      <div className="flex items-center justify-between gap-3 px-3 sm:px-4 py-1.5 bg-black/35 border-b border-white/10 text-[11px] font-mono-tabular text-[#9AA4B8] overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <span>
            x{inspection ? inspection.gridX : 0}, y{inspection ? inspection.gridY : 0}
          </span>
          <span className="text-[#F5F5F7] font-medium">
            {(telemetry?.totalParticles ?? 0).toLocaleString()} pxls
          </span>
          <span>{(telemetry?.tps ?? 0).toFixed(0)} tps</span>
          <span className="hidden sm:inline">{adaptiveSnapshot.fps.toFixed(0)} fps</span>
          <span className="hidden md:inline">
            {(telemetry?.avgTempC ?? 20).toFixed(0)}°C avg
          </span>
          <span className="hidden lg:inline text-[#64D2FF]">
            {rendererBackend} · {adaptiveSnapshot.tierLabel}
            {trailMode ? ' · Trails' : ''}
          </span>
        </div>

        <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
          {inspection && inspection.element ? (
            <span className="text-[#EAEFF8]">
              {inspection.element.name}
              {inspection.element.symbol ? ` (${inspection.element.symbol})` : ''} ·{' '}
              {inspection.tempC.toFixed(1)}°C
            </span>
          ) : (
            <span className="text-[#C8D0DF]">
              Selected: <strong className="text-white font-semibold">{selectedElement.name}</strong>
              {selectedElement.symbol ? ` (${selectedElement.symbol})` : ''} · Brush {brushRadius}
            </span>
          )}
        </div>
      </div>

      {/* 2. Utility Action Icon Row */}
      <div className="flex items-center justify-between gap-2 px-2.5 sm:px-4 py-1.5 border-b border-white/10 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? 'Resume simulation' : 'Pause simulation'}
            title={paused ? 'Resume (Space)' : 'Pause (Space)'}
            className={`min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl cursor-pointer ${
              paused ? 'liquid-glass-cta text-white' : 'liquid-glass-btn text-[#EAEFF8]'
            }`}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onStep}
            aria-label="Step one simulation tick"
            title="Step 1 tick"
            className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#EAEFF8] cursor-pointer"
          >
            <StepForward className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-white/12 mx-1" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onChangeBrush(-1)}
            aria-label="Decrease brush size"
            title="Decrease brush (-)"
            className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#EAEFF8] cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>

          <span className="text-xs font-mono-tabular text-[#D5DCE8] w-6 text-center">
            {brushRadius}
          </span>

          <button
            type="button"
            onClick={() => onChangeBrush(1)}
            aria-label="Increase brush size"
            title="Increase brush (+)"
            className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#EAEFF8] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-white/12 mx-1" aria-hidden="true" />

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo last stroke"
            title="Undo (Ctrl+Z)"
            className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl liquid-glass-btn disabled:opacity-35 text-[#EAEFF8] cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo stroke"
            title="Redo (Ctrl+Y)"
            className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl liquid-glass-btn disabled:opacity-35 text-[#EAEFF8] cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClear}
            aria-label="Clear chamber"
            title="Clear chamber"
            className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#EAEFF8] hover:text-[#FF6B6B] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleReplace}
            aria-label="Toggle overwrite replace mode"
            aria-pressed={replaceMode}
            title={`Replace mode: ${replaceMode ? 'On' : 'Off'}`}
            className={`min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl cursor-pointer ${
              replaceMode
                ? 'liquid-glass-btn-active text-[#64D2FF]'
                : 'liquid-glass-btn text-[#C8D0DF]'
            }`}
          >
            <Replace className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onCycleBrushShape}
            aria-label={`Brush shape: ${brushShape}`}
            title={`Brush shape: ${brushShape}`}
            className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#C8D0DF] cursor-pointer"
          >
            {brushShape === 'square' ? (
              <Square className="w-4 h-4" />
            ) : (
              <Circle className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search all elements"
            aria-expanded={searchOpen}
            title="Search all 320+ elements"
            className={`min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl cursor-pointer ${
              searchOpen ? 'liquid-glass-btn-active text-white' : 'liquid-glass-btn text-[#C8D0DF]'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        {/* Right Utility Cluster: Presets, Trails, Vectors, 118 Table, Analytics, Lab AI, Mute, Settings */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            ref={presetsBtnRef}
            type="button"
            onClick={togglePresets}
            aria-expanded={presetsOpen}
            className="min-h-[36px] sm:min-h-[34px] px-2.5 rounded-xl liquid-glass-btn text-xs font-medium text-[#EAEFF8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FlaskConical className="w-3.5 h-3.5 text-[#5AC8FA]" />
            <span>Presets</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#8E98AC]" />
          </button>

          <button
            type="button"
            onClick={onToggleTrails}
            aria-label="Toggle particle motion trails"
            aria-pressed={trailMode}
            title="Toggle Fading Particle Trails"
            className={`min-h-[36px] sm:min-h-[34px] px-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              trailMode
                ? 'liquid-glass-btn-active text-[#64D2FF]'
                : 'liquid-glass-btn text-[#C8D0DF]'
            }`}
          >
            <Waves className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Trails</span>
          </button>

          <button
            type="button"
            onClick={onToggleVectors}
            aria-label="Toggle gravitational vector field overlay"
            aria-pressed={showVectors}
            title="Toggle Gravity Vectors (V)"
            className={`min-h-[36px] sm:min-h-[34px] px-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              showVectors
                ? 'liquid-glass-btn-active text-[#64D2FF]'
                : 'liquid-glass-btn text-[#C8D0DF]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Vectors</span>
          </button>

          <button
            type="button"
            onClick={onOpenPeriodicModal}
            aria-label="Open full 118-element Periodic Table"
            className="min-h-[36px] sm:min-h-[34px] px-2.5 rounded-xl liquid-glass-btn text-xs font-medium text-[#EAEFF8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Atom className="w-3.5 h-3.5 text-[#5AA9FF]" />
            <span className="hidden md:inline">118 Table</span>
          </button>

          <button
            type="button"
            onClick={onOpenAnalytics}
            aria-label="Open real-time analytics and CSV/JSON export"
            className="min-h-[36px] sm:min-h-[34px] px-2.5 rounded-xl liquid-glass-btn text-xs font-medium text-[#EAEFF8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#32D74B]" />
            <span className="hidden sm:inline">Analytics</span>
          </button>

          <button
            type="button"
            onClick={onOpenAnalyst}
            aria-label="Open Deep Lab Analysis"
            title="Deep Lab Analysis"
            className="min-h-[36px] sm:min-h-[34px] px-2.5 rounded-xl liquid-glass-btn text-xs font-medium text-[#EAEFF8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#BF5AF2]" />
            <span className="hidden lg:inline">Lab AI</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio feedback' : 'Mute audio feedback'}
            title="Toggle Audio (M)"
            className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#C8D0DF] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#7F889B]" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open gravity and WebGL renderer settings"
            title="Physics & Renderer Settings"
            className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#C8D0DF] cursor-pointer"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Optional inline search bar */}
      {searchOpen && (
        <div className="px-3 sm:px-4 py-2 bg-black/40 border-b border-white/10 flex items-center gap-2">
          <Search className="w-3.5 h-3.5 text-[#8E98AC] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter all 320+ materials & 118 periodic elements (e.g., MidasTouch, Magma, Lye, Au, Firework)..."
            aria-label="Filter sandbox elements"
            autoFocus
            className="flex-1 bg-transparent text-xs text-[#F5F5F7] placeholder-[#7C8598] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[11px] text-[#8E98AC] hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* 3. Tools Row (Erase, Drag, Pick, Mix, Heat, Cool, Lookup, Shock, Paint, Smash + Gravity) */}
      <div className="flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 border-b border-white/10 overflow-x-auto no-scrollbar">
        {TOOLS.map((t) => {
          const isActive = activeTool === t.id;
          const isPrismaticTool = t.id === 'pick' || t.id === 'paint';
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTool(isActive ? 'draw' : t.id)}
              title={`${t.label} (${t.shortcut}) — ${t.description}`}
              aria-pressed={isActive}
              className={`min-h-[34px] sm:min-h-[32px] px-3 rounded-xl text-xs font-semibold tracking-tight whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                isActive ? 'text-white' : 'liquid-glass-chip text-[#DCE3F0]'
              }`}
              style={
                isActive
                  ? {
                      background: `linear-gradient(180deg, ${t.accent}4D 0%, ${t.accent}24 100%)`,
                      border: `1px solid ${t.accent}`,
                      boxShadow: `inset 0 1px 0 rgba(255,255,255,0.34), 0 0 14px ${t.accent}40`,
                    }
                  : undefined
              }
            >
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 border border-white/30 ${
                  isPrismaticTool ? 'prismatic-swatch' : ''
                }`}
                style={isPrismaticTool ? undefined : { backgroundColor: t.accent }}
                aria-hidden="true"
              />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 4. Category Tabs Row (All 11 Reference Sandboxels Tabs + Periodic 118) */}
      <div
        role="tablist"
        aria-label="Element Categories"
        className="flex items-center gap-0.5 px-2.5 sm:px-4 pt-1.5 border-b border-white/10 overflow-x-auto no-scrollbar bg-black/30"
      >
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id && !(searchOpen && searchQuery.trim());
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSearchQuery('');
                onSelectCategory(cat.id);
              }}
              className={`relative min-h-[34px] px-3 text-xs font-semibold whitespace-nowrap shrink-0 rounded-t-xl transition-all cursor-pointer ${
                active
                  ? 'bg-white/10 text-white border-t border-x border-white/16 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                  : 'text-[#9AA4B8] hover:text-[#EAEFF8] hover:bg-white/5'
              }`}
            >
              {cat.label}
              {active && (
                <span
                  className="absolute left-2.5 right-2.5 bottom-0 h-[2px] rounded-full"
                  style={{
                    backgroundColor: cat.accent,
                    boxShadow: `0 0 8px ${cat.accent}`,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* 5. Element Chips Palette (Liquid Glass Jewel Chips) */}
      <div className="px-2.5 sm:px-4 py-2 bg-black/20 max-h-[116px] sm:max-h-[112px] overflow-y-auto thin-scroll">
        <div className="flex flex-wrap items-center gap-1.5">
          {activeCategory === 'periodic' && !searchQuery.trim() && (
            <button
              type="button"
              onClick={onOpenPeriodicModal}
              className="min-h-[34px] sm:min-h-[32px] px-3 rounded-xl liquid-glass-cta text-white text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <Atom className="w-3.5 h-3.5" />
              Open Full 18-Column Periodic Table
            </button>
          )}
          {visibleElements.map((el) => {
            const isSelected = activeTool === 'draw' && selectedElement.id === el.id;
            const isPrismatic = PRISMATIC_KEYS.has(el.key);
            return (
              <button
                key={el.id}
                type="button"
                onClick={() => onSelectElement(el)}
                title={el.description}
                aria-pressed={isSelected}
                className={`min-h-[34px] sm:min-h-[31px] px-2.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'liquid-glass-btn-active text-white'
                    : 'liquid-glass-chip text-[#E3E8F2]'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-[4px] shrink-0 border border-white/30 shadow-inner ${
                    isPrismatic ? 'prismatic-swatch' : ''
                  }`}
                  style={isPrismatic ? undefined : { backgroundColor: el.color }}
                  aria-hidden="true"
                />
                {el.symbol && (
                  <span className="font-mono-tabular text-[11px] font-semibold text-[#9AA4B8]">
                    {el.symbol}
                  </span>
                )}
                <span>{el.name}</span>
              </button>
            );
          })}
          {visibleElements.length === 0 && (
            <span className="text-xs text-[#8E98AC] py-1">
              No matching elements found. Try searching by name, symbol (Au, Hg, Na), or atomic number.
            </span>
          )}
        </div>
      </div>

      {/* Unclipped Fixed Apple Liquid Glass Presets Popover */}
      {presetsOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setPresetsOpen(false)}
            aria-hidden="true"
          />
          <div
            role="menu"
            aria-label="Experiment Presets"
            style={{ right: presetsPos.right, bottom: presetsPos.bottom }}
            className="fixed z-50 w-72 rounded-2xl liquid-glass-panel p-1.5"
          >
            {EXPERIMENT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onLoadPreset(p.id);
                  setPresetsOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-[#F5F5F7]">{p.name}</div>
                <div className="text-[11px] text-[#9AA4B8]">{p.subtitle}</div>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
};
