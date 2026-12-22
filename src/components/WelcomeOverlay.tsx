import { Compass, Volume2 } from 'lucide-react';

interface WelcomeOverlayProps {
  onStart: () => void;
  onOpenGeography: () => void;
}

export default function WelcomeOverlay({ onStart, onOpenGeography }: WelcomeOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-start justify-center p-4 pt-20 sm:pt-24">
      <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-white/70 bg-[#fffdf8]/92 p-5 text-center shadow-xl sm:p-6">
        <p className="text-[11px] font-semibold text-teal-800">
          Trải nghiệm 3D tương tác · Địa lý Cần Thơ
        </p>
        <h1 className="mt-1 text-xl font-bold leading-snug tracking-tight text-slate-900 [text-wrap:balance] sm:text-2xl">
          Mùa Nước Mặn 3D – Hành Trình Giữ Đất Cần Thơ
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
          Cùng Bác Hai giữ ngọt cho sông Hậu, điều khiển nhân vật đi bộ khám phá bờ kênh và vận hành
          cống ngăn mặn bảo vệ vườn cây ăn trái.
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Volume2 className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Giọng đọc Bác Hai
          </span>
          <span className="inline-flex items-center gap-1">
            <Compass className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            WASD / Kéo xoay &amp; bấm 3D
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onStart}
            className="rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:text-sm"
          >
            Bắt đầu hành trình
          </button>
          <button
            type="button"
            onClick={onOpenGeography}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:text-sm"
          >
            Lưu ý địa lý
          </button>
        </div>
      </div>
    </div>
  );
}
