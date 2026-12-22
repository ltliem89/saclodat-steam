import {
  BookOpen,
  Droplets,
  RotateCcw,
  ShieldCheck,
  Shirt,
  Sprout,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameMetrics, StageIndex } from '../game/types';

interface HudBarProps {
  metrics: GameMetrics;
  stageId: StageIndex;
  completedStages: number;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  onOpenCustomize: () => void;
  onOpenGeography: () => void;
  onOpenSalinity: () => void;
  onReset: () => void;
}

export default function HudBar({
  metrics,
  stageId,
  completedStages,
  voiceEnabled,
  onToggleVoice,
  onOpenCustomize,
  onOpenGeography,
  onOpenSalinity,
  onReset,
}: HudBarProps) {
  const salStatus =
    metrics.canalSalinity >= 4.0
      ? { label: 'Nguy hiểm', color: 'text-red-700', dot: 'bg-red-600' }
      : metrics.canalSalinity >= 1.0
      ? { label: 'Cảnh báo', color: 'text-amber-700', dot: 'bg-amber-500' }
      : { label: 'An toàn', color: 'text-emerald-700', dot: 'bg-emerald-600' };

  const progressText = `${Math.min(4, Math.max(stageId, completedStages))}/4`;

  return (
    <header className="pointer-events-auto fixed top-3 right-3 left-3 z-20 flex items-center justify-between gap-3 rounded-xl border border-slate-900/12 bg-[#fffdf8]/92 px-3.5 py-1.5 shadow-sm">
      {/* Khu vực 1: Tên game */}
      <div className="flex shrink-0 items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
          <Droplets className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="text-sm font-bold tracking-tight whitespace-nowrap text-slate-900 sm:text-[15px]">
          Mùa Nước Mặn 3D
        </span>
      </div>

      {/* Khu vực 2: 4 chỉ số trọng yếu dạng văn bản sạch + số tabular */}
      <div className="hidden items-center gap-5 text-xs md:flex">
        <button
          type="button"
          onClick={onOpenSalinity}
          className="group flex items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:bg-slate-100"
          title="Xem biểu đồ độ mặn 24 giờ"
        >
          <span className={`h-2.5 w-2.5 rounded-sm ${salStatus.dot}`} aria-hidden="true" />
          <span className="text-slate-600">Độ mặn kênh</span>
          <span className={`font-mono font-semibold tabular-nums ${salStatus.color}`}>
            {metrics.canalSalinity.toFixed(1)}‰
          </span>
          <span className={`hidden font-medium lg:inline ${salStatus.color}`}>
            ({salStatus.label})
          </span>
        </button>

        <span className="h-4 w-px bg-slate-200" aria-hidden="true" />

        <div className="flex items-center gap-1.5">
          <Sprout className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
          <span className="text-slate-600">Vườn/ruộng</span>
          <span className="font-mono font-semibold tabular-nums text-slate-900">
            {Math.round(metrics.cropHealth)}%
          </span>
        </div>

        <span className="h-4 w-px bg-slate-200" aria-hidden="true" />

        <div className="flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
          <span className="text-slate-600">Tin cậy</span>
          <span className="font-mono font-semibold tabular-nums text-slate-900">
            {Math.round(metrics.villagerTrust)}%
          </span>
        </div>

        <span className="h-4 w-px bg-slate-200" aria-hidden="true" />

        <div className="flex items-center gap-1.5">
          <span className="text-slate-600">Tiến độ</span>
          <span className="font-mono font-semibold tabular-nums text-teal-800">{progressText}</span>
        </div>
      </div>

      {/* Khu vực 3: Nút chức năng nhanh */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onOpenCustomize}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-900 focus-visible:outline-2 focus-visible:outline-teal-700"
          title="Tùy chỉnh nhân vật của bạn"
        >
          <Shirt className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Nhân vật</span>
        </button>
        <button
          type="button"
          onClick={onOpenGeography}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-700"
          title="Xem thông tin địa lý Sông Hậu & Sông Mỹ Thanh"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Địa lý</span>
        </button>
        <button
          type="button"
          onClick={onToggleVoice}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${
            voiceEnabled
              ? 'bg-teal-50 text-teal-800 hover:bg-teal-100'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`}
          title={voiceEnabled ? 'Tắt giọng Bác Hai' : 'Bật giọng Bác Hai'}
          aria-label={voiceEnabled ? 'Tắt giọng Bác Hai' : 'Bật giọng Bác Hai'}
        >
          {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-700"
          title="Chơi lại từ đầu"
          aria-label="Chơi lại từ đầu"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
