import React, { useState } from 'react';
import { X, Send, Sparkles, AlertCircle } from 'lucide-react';
import { TelemetrySample } from '../engine/types';

interface LabAnalystDrawerProps {
  open: boolean;
  latest: TelemetrySample | null;
  onClose: () => void;
}

const SUGGESTED_PROMPTS = [
  'Explain the thermodynamics and chemical reactions occurring in my current chamber.',
  'Why do mercury, water, and oil stratify in this exact order, and how would gravity wells affect them?',
  'Design a multi-element experiment using alkali metals, acids, and thermal phase changes.',
];

export const LabAnalystDrawer: React.FC<LabAnalystDrawerProps> = ({ open, latest, onClose }) => {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const submitQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          telemetry: latest
            ? {
                totalParticles: latest.totalParticles,
                avgTempC: latest.avgTempC,
                maxTempC: latest.maxTempC,
                minTempC: latest.minTempC,
                kineticEnergyJ: latest.kineticEnergyJ,
                reactionsPerSec: latest.reactionsPerSec,
                totalReactions: latest.totalReactions,
                gravityX: latest.gravityX,
                gravityY: latest.gravityY,
                gravityWellsCount: latest.gravityWellsCount,
                topElements: latest.topElements.map((e) => ({
                  name: e.name,
                  symbol: e.symbol,
                  count: e.count,
                  state: e.state,
                })),
              }
            : {},
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to complete analysis.');
      } else {
        setAnalysis(data.analysis || 'No response returned.');
      }
    } catch {
      setError('Network error while contacting the Lab Analysis service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 w-full max-w-[430px] liquid-glass-panel border-y-0 border-r-0 flex flex-col"
      role="dialog"
      aria-label="Deep Lab Analysis"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/12">
        <div>
          <h2 className="text-base font-semibold text-[#F5F5F7] tracking-tight flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#5AC8FA]" />
            Deep Lab Analysis
          </h2>
          <p className="text-xs text-[#9AA4B8]">
            High-thinking chemistry &amp; physics reasoning over live chamber telemetry
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close deep lab analysis"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl liquid-glass-btn text-[#D5DCE8] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live context strip */}
      <div className="px-5 py-2.5 bg-black/30 border-b border-white/10 text-[11px] font-mono-tabular text-[#8E98AC] flex flex-wrap gap-x-3 gap-y-1">
        <span>{(latest?.totalParticles ?? 0).toLocaleString()} pxls</span>
        <span>·</span>
        <span>Avg {(latest?.avgTempC ?? 20).toFixed(1)}°C</span>
        <span>·</span>
        <span>{latest?.totalReactions ?? 0} reactions</span>
        <span>·</span>
        <span>{latest?.gravityWellsCount ?? 0} gravity wells</span>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4 thin-scroll">
        {/* Suggested prompts */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#98A0B3]">Quick Experiment Questions</div>
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => {
                setQuestion(prompt);
                submitQuestion(prompt);
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-xl liquid-glass-card hover:bg-white/10 text-xs text-[#D5DCE8] transition-colors cursor-pointer leading-relaxed"
            >
              {prompt}
            </button>
          ))}
        </div>

        {loading && (
          <div className="rounded-xl liquid-glass-card border-[#5AC8FA]/40 p-4 text-xs text-[#C8D0DF]">
            Running high-thinking scientific analysis over current chamber composition and thermodynamics...
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-[#24161A]/90 border border-[#FF453A]/35 p-4 flex items-start gap-2.5 text-xs text-[#FFB3AE] leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF453A]" />
            <span>{error}</span>
          </div>
        )}

        {analysis && (
          <div className="rounded-xl liquid-glass-card p-4 text-[13px] text-[#E8EEF8] leading-relaxed whitespace-pre-wrap">
            {analysis}
          </div>
        )}
      </div>

      {/* Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="p-4 border-t border-white/12 bg-black/30 flex items-center gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about reactions, fluid dynamics, or orbits..."
          aria-label="Ask a physics or chemistry question"
          className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-black/35 border border-white/14 text-xs text-[#F5F5F7] placeholder-[#7C8598] focus:outline-none focus:border-[#5AC8FA]"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          aria-label="Send question"
          className="min-h-[42px] px-4 rounded-xl liquid-glass-cta disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          Analyze
        </button>
      </form>
    </aside>
  );
};
