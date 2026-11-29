import React from 'react';
import { Play, RotateCcw, Home } from 'lucide-react';
import { TelemetrySample } from '../engine/types';

interface PauseModalProps {
  open: boolean;
  telemetry: TelemetrySample | null;
  onResume: () => void;
  onReset: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  open,
  telemetry,
  onResume,
  onReset,
  onTitle,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label="Simulation Paused"
    >
      <div className="w-full max-w-sm rounded-3xl liquid-glass-panel p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-[#F5F5F7] tracking-tight">
            Experiment Paused
          </h2>
          <p className="text-xs text-[#9AA4B8] mt-1">
            Simulation state is frozen. Resume to continue reactions and fluid flow.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 font-mono-tabular">
          <div className="rounded-2xl liquid-glass-card p-3">
            <div className="text-[10px] text-[#8E98AC]">Particles</div>
            <div className="text-sm font-semibold text-white mt-0.5">
              {(telemetry?.totalParticles ?? 0).toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl liquid-glass-card p-3">
            <div className="text-[10px] text-[#8E98AC]">Reactions</div>
            <div className="text-sm font-semibold text-[#32D74B] mt-0.5">
              {(telemetry?.totalReactions ?? 0).toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl liquid-glass-card p-3">
            <div className="text-[10px] text-[#8E98AC]">Peak Temp</div>
            <div className="text-sm font-semibold text-[#FF9F0A] mt-0.5">
              {(telemetry?.maxTempC ?? 20).toFixed(0)}°C
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[44px] rounded-2xl liquid-glass-cta text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Resume Sandbox
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReset}
              className="min-h-[42px] rounded-xl liquid-glass-btn text-xs font-semibold text-[#E8EEF8] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Chamber
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="min-h-[42px] rounded-xl liquid-glass-btn text-xs font-semibold text-[#E8EEF8] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              Title Screen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
