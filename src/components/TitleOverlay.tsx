import React from 'react';

interface TitleOverlayProps {
  onStart: () => void;
  rendererBackend: string;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ onStart, rendererBackend }) => {
  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 md:p-14 pointer-events-none select-none"
      style={{
        background:
          'linear-gradient(108deg, rgba(7,8,12,0.92) 0%, rgba(7,8,12,0.72) 42%, rgba(7,8,12,0.16) 100%)',
      }}
    >
      {/* Top quiet instrument identifier */}
      <div className="flex items-center justify-between text-xs text-[#9AA4B8] font-mono-tabular">
        <span>320+ Elements · 118 Periodic Species · Vector Gravity Lab</span>
        <span className="hidden sm:inline">{rendererBackend} 4K Pipeline</span>
      </div>

      {/* Main asymmetric negative-space lockup */}
      <div className="max-w-lg pointer-events-auto my-auto">
        {/* Bespoke inline SVG Title Lockup */}
        <svg
          viewBox="0 0 380 86"
          className="w-[260px] sm:w-[340px] h-auto mb-5"
          role="img"
          aria-label="Elementa"
        >
          <defs>
            <linearGradient id="orbRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#64D2FF" />
              <stop offset="100%" stopColor="#0A84FF" />
            </linearGradient>
          </defs>
          {/* Minimalist precision orbital atom mark */}
          <g transform="translate(34, 43)">
            <circle cx="0" cy="0" r="24" fill="none" stroke="rgba(245,245,247,0.18)" strokeWidth="1.25" />
            <ellipse
              cx="0"
              cy="0"
              rx="28"
              ry="11"
              transform="rotate(-28)"
              fill="none"
              stroke="url(#orbRing)"
              strokeWidth="1.8"
            />
            <ellipse
              cx="0"
              cy="0"
              rx="28"
              ry="11"
              transform="rotate(32)"
              fill="none"
              stroke="rgba(255,159,10,0.75)"
              strokeWidth="1.4"
            />
            <circle cx="0" cy="0" r="5.5" fill="#F5F5F7" />
            <circle cx="21" cy="-11" r="2.8" fill="#64D2FF" />
            <circle cx="-19" cy="-12" r="2.4" fill="#FF9F0A" />
          </g>
          {/* Display wordmark */}
          <text
            x="82"
            y="55"
            fill="#F5F5F7"
            fontFamily="'Plus Jakarta Sans', -apple-system, sans-serif"
            fontSize="44"
            fontWeight="700"
            letterSpacing="-0.03em"
          >
            Elementa
          </text>
          <line x1="84" y1="69" x2="210" y2="69" stroke="rgba(255,255,255,0.24)" strokeWidth="1" />
          <text
            x="84"
            y="82"
            fill="#9AA4B8"
            fontFamily="'JetBrains Mono', monospace"
            fontSize="10.5"
            letterSpacing="0.14em"
          >
            MULTI-PHASE SANDBOX
          </text>
        </svg>

        <p className="text-[15px] sm:text-base leading-relaxed text-[#D2D8E6] max-w-md mb-8">
          Mix 320+ elements and all 118 periodic species with real-time chemical reactions, vector gravity wells, and luminous fading particle trails.
        </p>

        <div className="flex items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="min-h-[48px] px-7 py-3 rounded-2xl liquid-glass-cta text-white font-semibold text-sm tracking-normal cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#64D2FF]"
          >
            Enter Sandbox
          </button>
          <span className="text-xs text-[#9AA4B8] font-mono-tabular">
            Press Enter or Space
          </span>
        </div>
      </div>

      {/* Single flat control-hint line in bottom safe margin */}
      <div className="text-xs text-[#9AA4B8] font-mono-tabular tracking-wide">
        Drag Draw · Pinch Brush · Space Pause · V Vectors · G Gravity · Esc Menu
      </div>
    </div>
  );
};
