import React from 'react';
import { X, Download, Trash2, FileJson, FileSpreadsheet } from 'lucide-react';
import { TelemetrySample } from '../engine/types';
import { telemetryToCsv, telemetryToJson, triggerFileDownload } from '../utils/exportLogs';

interface AnalyticsDrawerProps {
  open: boolean;
  samples: TelemetrySample[];
  latest: TelemetrySample | null;
  gridWidth: number;
  gridHeight: number;
  experimentName: string;
  onClearLogs: () => void;
  onClose: () => void;
}

interface SparkChartProps {
  title: string;
  unit: string;
  values: number[];
  secondaryValues?: number[];
  color: string;
  secondaryColor?: string;
  primaryLabel: string;
  secondaryLabel?: string;
  formatValue: (v: number) => string;
}

const SvgTimeChart: React.FC<SparkChartProps> = ({
  title,
  unit,
  values,
  secondaryValues,
  color,
  secondaryColor,
  primaryLabel,
  secondaryLabel,
  formatValue,
}) => {
  const width = 340;
  const height = 88;
  const padX = 4;
  const padY = 8;

  const allVals = secondaryValues ? [...values, ...secondaryValues] : values;
  const minV = allVals.length ? Math.min(...allVals) : 0;
  const maxV = allVals.length ? Math.max(...allVals) : 1;
  const span = Math.max(0.001, maxV - minV);

  const buildPath = (series: number[]) => {
    if (series.length === 0) return '';
    if (series.length === 1) {
      const y = height - padY - ((series[0] - minV) / span) * (height - padY * 2);
      return `M ${padX} ${y} L ${width - padX} ${y}`;
    }
    return series
      .map((val, i) => {
        const x = padX + (i / (series.length - 1)) * (width - padX * 2);
        const y = height - padY - ((val - minV) / span) * (height - padY * 2);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const primaryPath = buildPath(values);
  const secondaryPath = secondaryValues ? buildPath(secondaryValues) : '';
  const currentVal = values.length > 0 ? values[values.length - 1] : 0;

  return (
    <div className="rounded-2xl liquid-glass-card p-3.5">
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <span className="text-xs font-medium text-[#9AA4B8]">{title}</span>
        <div className="font-mono-tabular text-sm font-semibold text-[#F5F5F7]">
          {formatValue(currentVal)}
          <span className="text-[11px] text-[#8892A6] ml-1">{unit}</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[82px] overflow-visible"
        role="img"
        aria-label={`${title} time series`}
      >
        <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        <line
          x1={padX}
          y1={height / 2}
          x2={width - padX}
          y2={height / 2}
          stroke="rgba(255,255,255,0.06)"
          strokeDasharray="3 4"
          strokeWidth="1"
        />
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />

        {secondaryPath && (
          <path
            d={secondaryPath}
            fill="none"
            stroke={secondaryColor ?? '#FF9F0A'}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.78"
          />
        )}
        {primaryPath && (
          <path d={primaryPath} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        )}
      </svg>

      <div className="flex items-center justify-between mt-1.5 text-[10px] font-mono-tabular text-[#8892A6]">
        <span>
          {primaryLabel}
          {secondaryLabel ? ` · ${secondaryLabel} (dashed)` : ''}
        </span>
        <span>
          Range {formatValue(minV)}–{formatValue(maxV)} {unit}
        </span>
      </div>
    </div>
  );
};

export const AnalyticsDrawer: React.FC<AnalyticsDrawerProps> = ({
  open,
  samples,
  latest,
  gridWidth,
  gridHeight,
  experimentName,
  onClearLogs,
  onClose,
}) => {
  if (!open) return null;

  const handleExportCsv = () => {
    const data = samples.length > 0 ? samples : latest ? [latest] : [];
    const csv = telemetryToCsv(data);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    triggerFileDownload(csv, `elementa-log-${stamp}.csv`, 'text/csv;charset=utf-8;');
  };

  const handleExportJson = () => {
    const data = samples.length > 0 ? samples : latest ? [latest] : [];
    const json = telemetryToJson(data, {
      experimentName,
      gridWidth,
      gridHeight,
      exportedAt: new Date().toISOString(),
    });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    triggerFileDownload(json, `elementa-log-${stamp}.json`, 'application/json;charset=utf-8;');
  };

  const total = Math.max(1, latest?.totalParticles ?? 0);
  const solidPct = ((latest?.solidCount ?? 0) / total) * 100;
  const powderPct = ((latest?.powderCount ?? 0) / total) * 100;
  const liquidPct = ((latest?.liquidCount ?? 0) / total) * 100;
  const gasPct = ((latest?.gasCount ?? 0) / total) * 100;
  const energyPct = ((latest?.energyCount ?? 0) / total) * 100;

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 w-full max-w-[420px] liquid-glass-panel border-y-0 border-r-0 flex flex-col"
      role="dialog"
      aria-label="Real-Time Analytics Dashboard"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/12">
        <div>
          <h2 className="text-base font-semibold text-[#F5F5F7] tracking-tight">
            Experiment Analytics
          </h2>
          <p className="text-xs text-[#9AA4B8] font-mono-tabular">
            {samples.length} samples logged · {gridWidth}×{gridHeight} grid
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close analytics dashboard"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#D5DCE8] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Export Action Strip */}
      <div className="flex items-center gap-2 px-5 py-3 bg-black/30 border-b border-white/10">
        <button
          type="button"
          onClick={handleExportCsv}
          className="flex-1 min-h-[38px] px-3 py-2 rounded-xl liquid-glass-cta text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          Export CSV
        </button>
        <button
          type="button"
          onClick={handleExportJson}
          className="flex-1 min-h-[38px] px-3 py-2 rounded-xl liquid-glass-btn text-[#F5F5F7] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <FileJson className="w-3.5 h-3.5" />
          Export JSON
        </button>
        <button
          type="button"
          onClick={onClearLogs}
          aria-label="Clear telemetry log history"
          title="Clear log history"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#9AA4B8] hover:text-[#FF6B6B] cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 thin-scroll">
        {/* KPI Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl liquid-glass-card p-3.5">
            <div className="text-[11px] text-[#9AA4B8]">Active Particles</div>
            <div className="text-xl font-semibold font-mono-tabular text-[#F5F5F7] mt-1">
              {(latest?.totalParticles ?? 0).toLocaleString()}
            </div>
            <div className="text-[11px] font-mono-tabular text-[#8892A6] mt-0.5">
              {(latest?.tps ?? 0).toFixed(0)} TPS
            </div>
          </div>

          <div className="rounded-2xl liquid-glass-card p-3.5">
            <div className="text-[11px] text-[#9AA4B8]">Mean Temperature</div>
            <div className="text-xl font-semibold font-mono-tabular text-[#F5F5F7] mt-1">
              {(latest?.avgTempC ?? 20).toFixed(1)}
              <span className="text-xs text-[#8892A6] ml-1">°C</span>
            </div>
            <div className="text-[11px] font-mono-tabular text-[#FF9F0A] mt-0.5">
              Peak {(latest?.maxTempC ?? 20).toFixed(0)}°C
            </div>
          </div>

          <div className="rounded-2xl liquid-glass-card p-3.5">
            <div className="text-[11px] text-[#9AA4B8]">Kinetic Energy</div>
            <div className="text-xl font-semibold font-mono-tabular text-[#F5F5F7] mt-1">
              {(latest?.kineticEnergyJ ?? 0).toFixed(1)}
              <span className="text-xs text-[#8892A6] ml-1">J</span>
            </div>
            <div className="text-[11px] font-mono-tabular text-[#64D2FF] mt-0.5">
              v̄ {(latest?.meanSpeed ?? 0).toFixed(2)} u/t
            </div>
          </div>

          <div className="rounded-2xl liquid-glass-card p-3.5">
            <div className="text-[11px] text-[#9AA4B8]">Chemical Reactions</div>
            <div className="text-xl font-semibold font-mono-tabular text-[#F5F5F7] mt-1">
              {(latest?.totalReactions ?? 0).toLocaleString()}
            </div>
            <div className="text-[11px] font-mono-tabular text-[#32D74B] mt-0.5">
              {(latest?.reactionsPerSec ?? 0).toFixed(1)} / sec
            </div>
          </div>
        </div>

        {/* Phase Distribution Bar */}
        <div className="rounded-2xl liquid-glass-card p-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-[#9AA4B8]">Matter Phase Distribution</span>
            <span className="font-mono-tabular text-[#8892A6]">
              g = ({(latest?.gravityX ?? 0).toFixed(1)}, {(latest?.gravityY ?? 9.81).toFixed(1)})
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-black/45">
            <div style={{ width: `${solidPct}%`, backgroundColor: '#9BA3B4' }} />
            <div style={{ width: `${powderPct}%`, backgroundColor: '#E5B85B' }} />
            <div style={{ width: `${liquidPct}%`, backgroundColor: '#0A84FF' }} />
            <div style={{ width: `${gasPct}%`, backgroundColor: '#64D2FF' }} />
            <div style={{ width: `${energyPct}%`, backgroundColor: '#FF9F0A' }} />
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] font-mono-tabular text-[#A8B2C5]">
            <span>Solid {solidPct.toFixed(0)}%</span>
            <span>Powder {powderPct.toFixed(0)}%</span>
            <span>Liquid {liquidPct.toFixed(0)}%</span>
            <span>Gas {gasPct.toFixed(0)}%</span>
            <span>Energy {energyPct.toFixed(0)}%</span>
          </div>
        </div>

        {/* Real-Time Multi-Channel SVG Charts */}
        <SvgTimeChart
          title="Thermal Profile"
          unit="°C"
          values={samples.map((s) => s.avgTempC)}
          secondaryValues={samples.map((s) => s.maxTempC)}
          color="#5AC8FA"
          secondaryColor="#FF9F0A"
          primaryLabel="Avg"
          secondaryLabel="Max"
          formatValue={(v) => v.toFixed(0)}
        />

        <SvgTimeChart
          title="System Kinetic Energy"
          unit="J"
          values={samples.map((s) => s.kineticEnergyJ)}
          color="#64D2FF"
          primaryLabel="Total KE"
          formatValue={(v) => v.toFixed(1)}
        />

        <SvgTimeChart
          title="Reaction Rate"
          unit="/s"
          values={samples.map((s) => s.reactionsPerSec)}
          color="#32D74B"
          primaryLabel="Reactions"
          formatValue={(v) => v.toFixed(1)}
        />

        {/* Top Element Composition */}
        <div className="rounded-2xl liquid-glass-card p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-medium text-[#9AA4B8]">Dominant Composition</span>
            <span className="text-[11px] font-mono-tabular text-[#8892A6]">Cells · Share</span>
          </div>
          {latest && latest.topElements.length > 0 ? (
            <div className="space-y-2">
              {latest.topElements.map((item) => {
                const share = (item.count / total) * 100;
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#EAEFF8] font-medium truncate">
                        {item.name}
                        {item.symbol ? (
                          <span className="text-[#8E98AC] font-mono-tabular ml-1.5">{item.symbol}</span>
                        ) : null}
                      </span>
                      <span className="font-mono-tabular text-[#A8B2C5] shrink-0">
                        {item.count.toLocaleString()} · {share.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-black/45 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.min(100, share)}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#8892A6] py-2">
              Chamber is empty. Paint elements or load a preset to record composition telemetry.
            </p>
          )}
        </div>
      </div>

      {/* Footer note */}
      <div className="px-5 py-3 border-t border-white/10 text-[11px] text-[#8892A6] flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5" />
          CSV &amp; JSON logs include full timestamped telemetry
        </span>
      </div>
    </aside>
  );
};
