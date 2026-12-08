import React from 'react';

interface TitleOverlayProps {
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ onStart }) => {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-end pb-10 px-6 bg-gradient-to-t from-[#07090F] via-[#07090F]/75 to-transparent">
      <div className="w-full max-w-sm flex flex-col items-center text-center">
        {/* Custom SVG Luxury Grand Hall Emblem */}
        <svg
          viewBox="0 0 280 96"
          className="w-64 h-auto mb-3"
          aria-hidden="true"
        >
          <path
            d="M28 84 L28 46 Q28 16 62 16 L218 16 Q252 16 252 46 L252 84"
            fill="#0D111A"
            stroke="#D4AF37"
            strokeWidth="2"
          />
          <path
            d="M38 80 L38 48 Q38 24 66 24 L214 24 Q242 24 242 48 L242 80"
            fill="none"
            stroke="#F5D576"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          {/* Three mini archway crests: Pengusaha, Karyawan, PNS Emas */}
          <path d="M98 16 L112 4 L126 16 L140 2 L154 16 L168 4 L182 16" fill="none" stroke="#FFE07D" strokeWidth="2.2" strokeLinejoin="round" />
          <text
            x="140"
            y="50"
            textAnchor="middle"
            fill="#FFF3CF"
            fontFamily="Cinzel, Georgia, serif"
            fontSize="20"
            fontWeight="700"
            letterSpacing="2"
          >
            LORONG KARIR
          </text>
          <text
            x="140"
            y="71"
            textAnchor="middle"
            fill="#E5B95C"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontSize="10.5"
            fontWeight="600"
            letterSpacing="3"
          >
            TIKTOK LIVE INTERAKTIF
          </text>
        </svg>

        <p className="text-sm text-[#D6CFBE] mb-6 leading-relaxed max-w-xs">
          Penonton Live melompat masuk ke salah satu lorong karir mewah: Pengusaha, Karyawan, atau PNS Emas.
        </p>

        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="w-full max-w-[260px] py-3.5 px-6 rounded-lg bg-[#D4AF37] hover:bg-[#E5C14D] active:scale-[0.99] text-[#140E02] font-bold text-base tracking-wide transition-colors cursor-pointer whitespace-nowrap shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF3CF]"
        >
          Mulai Panggung Live
        </button>

        <p className="mt-4 text-xs text-[#9C9689] whitespace-nowrap">
          Enter atau Spasi untuk Mulai · P Jeda · M Suara
        </p>
      </div>
    </div>
  );
};
