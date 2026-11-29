import React from 'react';
import { X, Plus, Trash2, Orbit, Cpu, Sliders, Eraser } from 'lucide-react';
import { AdaptiveSnapshot } from '../engine/adaptiveGovernor';
import { RendererBackend, ShaderEffectFlags } from '../engine/webglRenderer';
import { GravityWell, QualityPreset } from '../engine/types';

interface SettingsGravityDrawerProps {
  open: boolean;
  gravityX: number;
  gravityY: number;
  gravityWells: GravityWell[];
  showVectors: boolean;
  qualityPreset: QualityPreset;
  adaptiveSnapshot: AdaptiveSnapshot;
  rendererBackend: RendererBackend;
  gpuMemoryKB: number;
  shaderEffects: ShaderEffectFlags;
  onSetGravity: (gx: number, gy: number) => void;
  onAddWell: (polarity: 1 | -1) => void;
  onUpdateWellStrength: (id: string, strength: number) => void;
  onRemoveWell: (id: string) => void;
  onClearWells: () => void;
  onToggleVectors: () => void;
  onSetQualityPreset: (preset: QualityPreset) => void;
  onUpdateShaderEffects: (next: ShaderEffectFlags) => void;
  onClearTrails: () => void;
  onClose: () => void;
}

const GRAVITY_PRESETS = [
  { label: 'Earth', gx: 0, gy: 9.81 },
  { label: 'Moon', gx: 0, gy: 1.62 },
  { label: 'Mars', gx: 0, gy: 3.71 },
  { label: 'Jupiter', gx: 0, gy: 24.8 },
  { label: 'Zero-G', gx: 0, gy: 0 },
  { label: 'Inverted', gx: 0, gy: -9.81 },
];

interface GlassToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  testId?: string;
  onChange: (checked: boolean) => void;
}

const GlassToggleRow: React.FC<GlassToggleRowProps> = ({
  label,
  description,
  checked,
  testId,
  onChange,
}) => (
  <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl liquid-glass-card cursor-pointer">
    <div className="min-w-0">
      <div className="text-xs font-medium text-[#F2F4F8]">{label}</div>
      {description && <div className="text-[11px] text-[#8E96A8] mt-0.5">{description}</div>}
    </div>
    <span className="relative inline-flex items-center shrink-0">
      <input
        type="checkbox"
        data-testid={testId}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`apple-switch border ${
          checked
            ? 'bg-[#30D158]/85 border-[#63E686]/70 shadow-[0_0_12px_rgba(48,209,88,0.35)]'
            : 'bg-white/10 border-white/15'
        }`}
      >
        <span
          className="apple-switch-knob"
          style={{ transform: checked ? 'translateX(16px)' : 'translateX(0px)' }}
        />
      </span>
    </span>
  </label>
);

export const SettingsGravityDrawer: React.FC<SettingsGravityDrawerProps> = ({
  open,
  gravityX,
  gravityY,
  gravityWells,
  showVectors,
  qualityPreset,
  adaptiveSnapshot,
  rendererBackend,
  gpuMemoryKB,
  shaderEffects,
  onSetGravity,
  onAddWell,
  onUpdateWellStrength,
  onRemoveWell,
  onClearWells,
  onToggleVectors,
  onSetQualityPreset,
  onUpdateShaderEffects,
  onClearTrails,
  onClose,
}) => {
  if (!open) return null;

  const trailDecay = shaderEffects.trailDecay ?? 0.88;

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 w-full max-w-[408px] liquid-glass-panel border-y-0 border-r-0 flex flex-col"
      role="dialog"
      aria-label="Gravity & WebGL Renderer Settings"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/12">
        <div>
          <h2 className="text-base font-semibold text-[#F5F5F7] tracking-tight">
            Physics &amp; WebGL Renderer
          </h2>
          <p className="text-xs text-[#9AA4B8]">
            Gravitational fields, motion trails, and 4K adaptive scaling
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#D5DCE8] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6 thin-scroll">
        {/* WebGL Particle Rendering System Section */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F2F4F8]">
            <Cpu className="w-3.5 h-3.5 text-[#5AC8FA]" />
            <span>WebGL 4K Rendering Pipeline</span>
          </div>

          <div className="rounded-2xl liquid-glass-card p-3.5 grid grid-cols-3 gap-2 text-center font-mono-tabular">
            <div>
              <div className="text-[10px] text-[#8E98AC]">Backend</div>
              <div className="text-xs font-semibold text-[#F5F5F7] mt-0.5">{rendererBackend}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#8E98AC]">Live FPS</div>
              <div className="text-xs font-semibold text-[#32D74B] mt-0.5">
                {adaptiveSnapshot.fps.toFixed(0)} fps
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#8E98AC]">GPU Textures</div>
              <div className="text-xs font-semibold text-[#64D2FF] mt-0.5">{gpuMemoryKB} KB</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9AA4B8]">Performance Scaling</span>
              <span className="font-mono-tabular text-[#D5DCE8]">
                Active: {adaptiveSnapshot.tierLabel}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-black/35 border border-white/10">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'low', label: 'Lite' },
                  { id: 'balanced', label: 'Balanced' },
                  { id: 'ultra', label: 'Ultra 4K' },
                ] as Array<{ id: QualityPreset; label: string }>
              ).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSetQualityPreset(q.id)}
                  className={`py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                    qualityPreset === q.id
                      ? 'liquid-glass-cta text-white'
                      : 'text-[#9AA4B8] hover:text-white'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Shader Effect Toggles including Trail Rendering Mode */}
          <div className="space-y-2 pt-1">
            <GlassToggleRow
              label="Particle Motion Trails"
              description="Fading RGBA8 persistence buffer for active particles"
              checked={shaderEffects.trailMode}
              testId="trail-mode-toggle"
              onChange={(checked) =>
                onUpdateShaderEffects({ ...shaderEffects, trailMode: checked })
              }
            />

            {shaderEffects.trailMode && (
              <div className="rounded-xl liquid-glass-card px-3.5 py-2.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9AA4B8]">Trail Persistence</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-[#64D2FF]">
                      {Math.round(trailDecay * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={onClearTrails}
                      title="Clear active motion trails"
                      className="px-2 py-0.5 rounded-md liquid-glass-btn text-[11px] text-[#C4CAD6] hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Eraser className="w-3 h-3" />
                      Clear
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0.72}
                  max={0.96}
                  step={0.01}
                  value={trailDecay}
                  aria-label="Trail persistence decay"
                  onChange={(e) =>
                    onUpdateShaderEffects({
                      ...shaderEffects,
                      trailDecay: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-[#5AC8FA]"
                />
              </div>
            )}

            <GlassToggleRow
              label="Blackbody Thermal Glow & Halo"
              checked={shaderEffects.thermalGlow}
              onChange={(checked) =>
                onUpdateShaderEffects({ ...shaderEffects, thermalGlow: checked })
              }
            />

            <GlassToggleRow
              label="Liquid Glass Meniscus Sheen"
              checked={shaderEffects.liquidSheen}
              onChange={(checked) =>
                onUpdateShaderEffects({ ...shaderEffects, liquidSheen: checked })
              }
            />

            <GlassToggleRow
              label="Gravitational Vector Field Overlay"
              checked={showVectors}
              onChange={() => onToggleVectors()}
            />
          </div>
        </section>

        {/* Global Gravity Section */}
        <section className="space-y-3 pt-3 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F2F4F8]">
            <Sliders className="w-3.5 h-3.5 text-[#FF9F0A]" />
            <span>Global Gravity Vector</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {GRAVITY_PRESETS.map((p) => {
              const active = Math.abs(gravityX - p.gx) < 0.1 && Math.abs(gravityY - p.gy) < 0.1;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onSetGravity(p.gx, p.gy)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                    active
                      ? 'liquid-glass-btn-active text-white'
                      : 'liquid-glass-btn text-[#C8D0DF]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5 rounded-2xl liquid-glass-card p-3.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#9AA4B8]">Horizontal (gₓ)</span>
                <span className="font-mono-tabular text-[#F5F5F7]">{gravityX.toFixed(1)} m/s²</span>
              </div>
              <input
                type="range"
                min={-25}
                max={25}
                step={0.5}
                value={gravityX}
                onChange={(e) => onSetGravity(parseFloat(e.target.value), gravityY)}
                className="w-full accent-[#0A84FF]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#9AA4B8]">Vertical (gᵧ)</span>
                <span className="font-mono-tabular text-[#F5F5F7]">{gravityY.toFixed(1)} m/s²</span>
              </div>
              <input
                type="range"
                min={-25}
                max={25}
                step={0.5}
                value={gravityY}
                onChange={(e) => onSetGravity(gravityX, parseFloat(e.target.value))}
                className="w-full accent-[#0A84FF]"
              />
            </div>
          </div>
        </section>

        {/* Localized Gravity Wells */}
        <section className="space-y-3 pt-3 border-t border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F2F4F8]">
              <Orbit className="w-3.5 h-3.5 text-[#30D158]" />
              <span>Localized Gravity Wells ({gravityWells.length})</span>
            </div>
            {gravityWells.length > 0 && (
              <button
                type="button"
                onClick={onClearWells}
                className="text-[11px] text-[#FF6B6B] hover:underline cursor-pointer"
              >
                Remove all
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onAddWell(1)}
              className="min-h-[40px] px-3 py-2 rounded-xl liquid-glass-btn border-[#0A84FF]/45 text-xs font-medium text-[#64D2FF] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Attractor
            </button>
            <button
              type="button"
              onClick={() => onAddWell(-1)}
              className="min-h-[40px] px-3 py-2 rounded-xl liquid-glass-btn border-[#FF9F0A]/45 text-xs font-medium text-[#FF9F0A] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Repulsor
            </button>
          </div>

          {gravityWells.length > 0 ? (
            <div className="space-y-2">
              {gravityWells.map((w, idx) => (
                <div
                  key={w.id}
                  className="rounded-xl liquid-glass-card p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F2F4F8]">
                      Well #{idx + 1} · {w.strength >= 0 ? 'Attractor' : 'Repulsor'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveWell(w.id)}
                      aria-label={`Remove gravity well ${idx + 1}`}
                      className="text-[#8E96A8] hover:text-[#FF6B6B] cursor-pointer p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={2}
                      value={w.strength}
                      onChange={(e) => onUpdateWellStrength(w.id, parseFloat(e.target.value))}
                      className="flex-1 accent-[#0A84FF]"
                    />
                    <span className="font-mono-tabular text-xs text-[#C4CAD6] w-12 text-right">
                      {w.strength > 0 ? '+' : ''}
                      {w.strength}G
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#8892A6]">
              Select the Gravity tool or add a well above to place and drag interactive gravitational nodes on the canvas.
            </p>
          )}
        </section>
      </div>
    </aside>
  );
};
