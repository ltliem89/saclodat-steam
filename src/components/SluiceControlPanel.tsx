import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  BookOpen,
  CheckCircle2,
  Droplets,
  Lock,
  Unlock,
} from 'lucide-react';
import { SLUICE_SCENARIOS } from '../game/dialogueData';
import type { GameMetrics, SluiceScenarioId } from '../game/types';

interface SluiceControlPanelProps {
  visible: boolean;
  metrics: GameMetrics;
  onSelectScenario: (scenarioId: SluiceScenarioId) => void;
  onSetGateClosed: (closed: boolean) => void;
}

export default function SluiceControlPanel({
  visible,
  metrics,
  onSelectScenario,
  onSetGateClosed,
}: SluiceControlPanelProps) {
  const [showLog, setShowLog] = useState(false);

  if (!visible) return null;

  const isWarning = metrics.riverSalinity >= 0.5 || metrics.outerWaterCm >= 190;
  const closedLong = metrics.closedStreakTicks >= 10;
  const activeScenario =
    SLUICE_SCENARIOS.find((s) => s.id === metrics.activeScenarioId) || SLUICE_SCENARIOS[0];

  return (
    <aside
      aria-label="Bảng điều khiển Cống Ngăn Mặn"
      className="fixed top-14 right-3 z-20 w-[264px] max-w-[calc(100vw-24px)] rounded-xl border border-slate-900/15 bg-[#fffdf6]/95 p-3 text-slate-800 shadow-lg"
    >
      {/* Tiêu đề & trạng thái đèn */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-900/10 pb-2">
        <div>
          <h3 className="text-[12px] font-bold text-slate-900">Vận hành Cống Giàn Van</h3>
          <p className="text-[10.5px] text-slate-500">Ngưỡng an toàn vườn cây: &lt; 0,5‰</p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${
            isWarning
              ? 'border-amber-600/30 bg-amber-100/90 text-amber-900'
              : 'border-emerald-700/25 bg-emerald-50 text-emerald-800'
          }`}
        >
          {isWarning ? (
            <>
              <AlertTriangle className="h-3 w-3 text-amber-600" />
              Cảnh báo
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              An toàn
            </>
          )}
        </span>
      </div>

      {/* Chọn nhanh 4 tình huống thực tế Cần Thơ */}
      <div className="mt-2">
        <div className="grid grid-cols-2 gap-1">
          {SLUICE_SCENARIOS.map((sc) => {
            const active = sc.id === metrics.activeScenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`rounded-md border px-2 py-1 text-left text-[10.5px] font-semibold transition-colors ${
                  active
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {sc.shortLabel}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[10.5px] leading-snug text-slate-600">
          {activeScenario.description}
        </p>
      </div>

      {/* Chỉ số thực địa gọn gàng */}
      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
        <div className="rounded-lg border border-slate-200/80 bg-white px-2 py-1.5">
          <p className="text-[10px] text-slate-500">Độ mặn hiện tại</p>
          <p className="font-mono text-[13px] font-bold tabular-nums text-slate-900">
            {metrics.riverSalinity.toFixed(1)}‰
            <span className="ml-1 text-[10px] font-medium text-teal-700">
              / {metrics.canalSalinity.toFixed(1)}‰
            </span>
          </p>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-white px-2 py-1.5">
          <p className="text-[10px] text-slate-500">Con nước</p>
          <p className="inline-flex items-center gap-1 text-[11.5px] font-bold text-slate-900">
            {metrics.tidePhase === 'rising' ? (
              <>
                <ArrowUpCircle className="h-3.5 w-3.5 text-amber-600" />
                Triều lên
              </>
            ) : (
              <>
                <ArrowDownCircle className="h-3.5 w-3.5 text-sky-600" />
                Triều xuống
              </>
            )}
          </p>
        </div>

        <div className="col-span-2 flex items-center justify-between rounded-lg border border-slate-200/80 bg-white px-2 py-1.5">
          <span className="text-[10px] text-slate-500">Mực nước Ngoài / Trong</span>
          <span className="font-mono text-[11.5px] font-bold tabular-nums text-slate-900">
            {Math.round(metrics.outerWaterCm)} cm
            <span className="mx-1 text-slate-400">vs.</span>
            <span className="text-teal-800">{Math.round(metrics.innerWaterCm)} cm</span>
          </span>
        </div>

        <div className="col-span-2 rounded-lg border border-slate-200/80 bg-white px-2 py-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-600">
              <Droplets className="h-3 w-3 text-sky-600" />
              Nước ngọt dự trữ
            </span>
            <span className="font-mono font-bold tabular-nums text-sky-800">
              {Math.round(metrics.freshwaterReserve)}%
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-300"
              style={{ width: `${Math.max(0, Math.min(100, metrics.freshwaterReserve))}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2 nút điều khiển ĐÓNG / MỞ cống */}
      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onSetGateClosed(true)}
          className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-bold transition-colors ${
            metrics.gateClosed
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'border border-emerald-700/30 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
          }`}
        >
          <Lock className="h-3.5 w-3.5" />
          ĐÓNG CỐNG
        </button>
        <button
          type="button"
          onClick={() => onSetGateClosed(false)}
          className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-bold transition-colors ${
            !metrics.gateClosed
              ? 'bg-amber-600 text-white shadow-sm'
              : 'border border-amber-600/30 bg-amber-50 text-amber-900 hover:bg-amber-100'
          }`}
        >
          <Unlock className="h-3.5 w-3.5" />
          MỞ CỐNG
        </button>
      </div>

      {/* Lưu ý hệ quả thực tế khi đóng cống kín lâu */}
      {closedLong && (
        <p className="mt-2 rounded-lg border border-amber-600/25 bg-amber-50/90 px-2 py-1.5 text-[10.5px] leading-snug text-amber-950">
          Cống 1 khoang không có âu thuyền nên ghe bị kẹt khi đóng kín lâu. Nước kênh phía trong bắt đầu đọng tù &amp; mọc lục bình.
        </p>
      )}

      {/* Nhật ký Sổ Tay Hiện Trường thu gọn */}
      <div className="mt-2 border-t border-slate-900/10 pt-2">
        <button
          type="button"
          onClick={() => setShowLog((v) => !v)}
          className="flex w-full items-center justify-between text-[10.5px] font-semibold text-teal-800 hover:text-teal-950"
        >
          <span className="inline-flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5" />
            Sổ Tay Hiện Trường ({metrics.operationLog.length})
          </span>
          <span>{showLog ? 'Ẩn' : 'Xem'}</span>
        </button>

        {showLog && (
          <div className="soft-scroll mt-1.5 max-h-28 space-y-1 overflow-y-auto pr-0.5 text-[10px]">
            {metrics.operationLog.length === 0 ? (
              <p className="text-slate-500">Chưa có thao tác nào. Thử ĐÓNG hoặc MỞ cống nhé!</p>
            ) : (
              metrics.operationLog
                .slice(-4)
                .reverse()
                .map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded border px-2 py-1 ${
                      entry.correct
                        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                        : 'border-amber-200 bg-amber-50/80 text-amber-950'
                    }`}
                  >
                    <p className="font-semibold">
                      {entry.correct ? 'Đúng' : 'Chưa phù hợp'} · {entry.action === 'close' ? 'Đóng' : 'Mở'} ({entry.salinity.toFixed(1)}‰)
                    </p>
                    <p className="opacity-85">{entry.scenarioLabel}</p>
                  </div>
                ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
