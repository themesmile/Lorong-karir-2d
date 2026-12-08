import React from 'react';
import { CorridorCounts } from '../game/types';

interface PauseModalProps {
  counts: CorridorCounts;
  totalEntered: number;
  onResume: () => void;
  onReset: () => void;
  onBackToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  counts,
  totalEntered,
  onResume,
  onReset,
  onBackToTitle,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-[#07090F]/85"
    >
      <div className="w-full max-w-xs rounded-xl bg-[#121722] border border-[#D4AF37]/50 p-6 shadow-2xl">
        <h2
          id="pause-modal-title"
          className="font-display text-xl font-bold text-[#FFF3CF] text-center mb-1"
        >
          Panggung Dijeda
        </h2>
        <p className="text-xs text-[#A9A295] text-center mb-5">
          Simulasi pengunjung dihentikan sementara
        </p>

        <div className="grid grid-cols-3 gap-2 mb-6 text-center border-y border-[#2A3142] py-3">
          <div>
            <div className="text-[11px] text-[#6EE7B7]">Pengusaha</div>
            <div className="font-mono-tabular text-lg font-bold text-[#FFF8E7]">
              {counts.pengusaha}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#93C5FD]">Karyawan</div>
            <div className="font-mono-tabular text-lg font-bold text-[#FFF8E7]">
              {counts.karyawan}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#FFE07D]">PNS Emas</div>
            <div className="font-mono-tabular text-lg font-bold text-[#FFE07D]">
              {counts.pns}
            </div>
          </div>
        </div>

        <div className="text-xs text-[#A9A295] text-center mb-4 font-mono-tabular">
          Total masuk: {totalEntered} pengunjung
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-4 rounded-lg bg-[#D4AF37] hover:bg-[#E5C14D] text-[#140E02] font-semibold text-sm transition-colors cursor-pointer"
          >
            Lanjutkan
          </button>
          <button
            type="button"
            onClick={onReset}
            className="w-full py-2.5 px-4 rounded-lg bg-[#1D2434] hover:bg-[#273044] text-[#F5EFE2] font-medium text-sm border border-[#323B4F] transition-colors cursor-pointer"
          >
            Reset Penghitung
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full py-2.5 px-4 rounded-lg bg-transparent hover:bg-[#1B2130] text-[#B8B0A0] font-medium text-sm transition-colors cursor-pointer"
          >
            Kembali ke Layar Awal
          </button>
        </div>
      </div>
    </div>
  );
};
