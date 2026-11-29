import React, { useMemo, useState } from 'react';
import { X, Search } from 'lucide-react';
import { PERIODIC_ELEMENTS } from '../engine/elements';
import { PERIODIC_CATEGORY_META } from '../engine/periodicTable';
import { ElementDef, PeriodicCategory } from '../engine/types';

interface PeriodicTableModalProps {
  open: boolean;
  selectedElementId: number;
  onSelect: (element: ElementDef) => void;
  onClose: () => void;
}

export const PeriodicTableModal: React.FC<PeriodicTableModalProps> = ({
  open,
  selectedElementId,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<PeriodicCategory | 'all'>('all');
  const [hovered, setHovered] = useState<ElementDef | null>(null);

  const filteredSet = useMemo(() => {
    const q = query.trim().toLowerCase();
    const set = new Set<number>();
    for (const el of PERIODIC_ELEMENTS) {
      const catMatch = activeCategory === 'all' || el.periodicCategory === activeCategory;
      const qMatch =
        !q ||
        el.name.toLowerCase().includes(q) ||
        (el.symbol?.toLowerCase().includes(q) ?? false) ||
        String(el.atomicNumber ?? '') === q;
      if (catMatch && qMatch) set.add(el.id);
    }
    return set;
  }, [query, activeCategory]);

  if (!open) return null;

  const activeInfo =
    hovered ??
    PERIODIC_ELEMENTS.find((e) => e.id === selectedElementId) ??
    PERIODIC_ELEMENTS[0];

  const mainGridElements = PERIODIC_ELEMENTS.filter((e) => (e.period ?? 1) <= 7);
  const lanthanides = PERIODIC_ELEMENTS.filter((e) => e.period === 9);
  const actinides = PERIODIC_ELEMENTS.filter((e) => e.period === 10);

  const renderTile = (el: ElementDef, style?: React.CSSProperties) => {
    const isMatch = filteredSet.has(el.id);
    const isSelected = el.id === selectedElementId;
    const catColor = el.periodicCategory ? PERIODIC_CATEGORY_META[el.periodicCategory].color : '#5AA9FF';

    return (
      <button
        key={el.id}
        type="button"
        style={style}
        onClick={() => {
          onSelect(el);
          onClose();
        }}
        onMouseEnter={() => setHovered(el)}
        onFocus={() => setHovered(el)}
        aria-label={`${el.name}, atomic number ${el.atomicNumber}, symbol ${el.symbol}`}
        className={`relative flex flex-col items-start justify-between p-1.5 rounded-xl text-left cursor-pointer min-h-[48px] ${
          isSelected
            ? 'liquid-glass-btn-active text-white'
            : isMatch
              ? 'liquid-glass-chip text-[#F5F5F7]'
              : 'bg-white/3 border border-white/5 text-[#586070] opacity-35'
        }`}
      >
        <div className="flex items-center justify-between w-full">
          <span className="text-[9px] font-mono-tabular text-[#8E96A8]">{el.atomicNumber}</span>
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: catColor }}
            aria-hidden="true"
          />
        </div>
        <span className="text-sm font-bold leading-none tracking-tight">{el.symbol}</span>
        <span className="text-[9px] text-[#A2AAB8] truncate w-full leading-tight">{el.name}</span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-label="Periodic Table of 118 Elements"
    >
      <div className="w-full max-w-[1260px] max-h-[92vh] flex flex-col rounded-3xl liquid-glass-panel overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/12">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#F5F5F7] tracking-tight">
              Periodic Table of Elements
            </h2>
            <p className="text-xs text-[#9AA4B8]">
              All 118 elements with authentic melting/boiling points, density, conductivity, and reactivity
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8E98AC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search symbol, name, or Z..."
                aria-label="Search periodic elements"
                className="pl-8 pr-3 py-2 text-xs rounded-xl bg-black/35 border border-white/14 text-[#F5F5F7] placeholder-[#7C8598] focus:outline-none focus:border-[#5AC8FA] w-48 sm:w-56"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close periodic table"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#D5DCE8] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Bar + Live Inspector */}
        <div className="flex flex-col gap-2 px-5 py-3 bg-black/30 border-b border-white/10">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === 'all'
                  ? 'liquid-glass-cta text-white'
                  : 'liquid-glass-chip text-[#9AA4B8] hover:text-white'
              }`}
            >
              All (118)
            </button>
            {(Object.keys(PERIODIC_CATEGORY_META) as PeriodicCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors flex items-center gap-1.5 ${
                  activeCategory === cat
                    ? 'bg-white/15 text-white'
                    : 'bg-[#191C24] text-[#98A0B3] hover:text-white'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: PERIODIC_CATEGORY_META[cat].color }}
                  aria-hidden="true"
                />
                {PERIODIC_CATEGORY_META[cat].label}
              </button>
            ))}
          </div>

          {activeInfo && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-tabular text-[#C4CAD6] pt-1 border-t border-white/6">
              <span className="font-semibold text-white">
                {activeInfo.atomicNumber} {activeInfo.symbol} · {activeInfo.name}
              </span>
              <span className="text-[#8E96A8]">·</span>
              <span>Mass {activeInfo.atomicMass} u</span>
              <span className="text-[#8E96A8]">·</span>
              <span>Melt {activeInfo.meltC}°C</span>
              <span className="text-[#8E96A8]">·</span>
              <span>Boil {activeInfo.boilC}°C</span>
              <span className="text-[#8E96A8]">·</span>
              <span>Density {activeInfo.density} g/cm³</span>
            </div>
          )}
        </div>

        {/* 18-Column Periodic Table Grid */}
        <div className="flex-1 overflow-auto p-4 sm:p-5 thin-scroll">
          <div className="min-w-[980px]">
            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
            >
              {mainGridElements.map((el) =>
                renderTile(el, {
                  gridColumn: el.group,
                  gridRow: el.period,
                })
              )}
            </div>

            {/* Lanthanide & Actinide rows */}
            <div className="mt-4 space-y-1.5">
              <div
                className="grid gap-1.5 items-center"
                style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
              >
                <div className="col-span-3 text-[11px] font-mono-tabular text-[#8E96A8] pr-2 text-right">
                  58–71 Lanthanides
                </div>
                {lanthanides.map((el) => renderTile(el))}
              </div>
              <div
                className="grid gap-1.5 items-center"
                style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
              >
                <div className="col-span-3 text-[11px] font-mono-tabular text-[#8E96A8] pr-2 text-right">
                  90–103 Actinides
                </div>
                {actinides.map((el) => renderTile(el))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
