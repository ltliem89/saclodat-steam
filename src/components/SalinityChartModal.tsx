import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import type { GameMetrics, SalinityHistoryPoint } from '../game/types';

interface SalinityChartModalProps {
  open: boolean;
  metrics: GameMetrics;
  history: SalinityHistoryPoint[];
  onToggleGate: () => void;
  onSimulateTide: (riverSalinity: number) => void;
  onClose: () => void;
}

export default function SalinityChartModal({
  open,
  metrics,
  history,
  onToggleGate,
  onSimulateTide,
  onClose,
}: SalinityChartModalProps) {
  if (!open) return null;

  const status =
    metrics.canalSalinity >= 4.0
      ? {
          label: 'Nguy hiểm (≥ 4‰)',
          desc: 'Cần đóng kín cống ngay, tuyệt đối không bơm vào vườn cây ăn trái.',
          color: 'text-red-800 bg-red-50 border-red-200',
          Icon: ShieldAlert,
        }
      : metrics.canalSalinity >= 1.0
      ? {
          label: 'Cảnh báo (1 – 3.9‰)',
          desc: 'Theo dõi chặt lịch triều cường, ưu tiên dùng nước ngọt đã trữ.',
          color: 'text-amber-900 bg-amber-50 border-amber-200',
          Icon: AlertTriangle,
        }
      : {
          label: 'An toàn (< 1‰)',
          desc: 'Độ mặn phù hợp để lấy nước tưới vườn cây, ruộng lúa và sinh hoạt.',
          color: 'text-emerald-900 bg-emerald-50 border-emerald-200',
          Icon: CheckCircle2,
        };

  const StatusIcon = status.Icon;

  // Tọa độ biểu đồ SVG 480 x 170
  const W = 480;
  const H = 170;
  const padL = 38;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxY = 5.5;

  const toX = (i: number) => padL + (i / Math.max(1, history.length - 1)) * plotW;
  const toY = (v: number) => padT + plotH - (Math.min(maxY, Math.max(0, v)) / maxY) * plotH;

  const riverPath = history
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt.river).toFixed(1)}`)
    .join(' ');
  const canalPath = history
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt.canal).toFixed(1)}`)
    .join(' ');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Trạm Đo Độ Mặn"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
          <div>
            <p className="text-xs font-semibold text-teal-800">Trạm quan trắc tự động · Bờ kênh nhánh</p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900">Số liệu & Biểu đồ Độ Mặn</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Đóng biểu đồ"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Số đo hiện tại */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Ngoài sông Hậu</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {metrics.riverSalinity.toFixed(1)}‰
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Trong kênh nội đồng</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-teal-800">
              {metrics.canalSalinity.toFixed(1)}‰
            </p>
          </div>
        </div>

        <div className={`mt-3 flex items-start gap-2.5 rounded-xl border p-3 text-xs ${status.color}`}>
          <StatusIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">{status.label}</p>
            <p className="mt-0.5 opacity-90">{status.desc}</p>
          </div>
        </div>

        {/* Biểu đồ SVG diễn biến theo thời gian */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Biến động theo chu kỳ triều</span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-3 rounded-sm bg-amber-500" /> Sông Hậu
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-3 rounded-sm bg-teal-600" /> Kênh rạch
              </span>
            </div>
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Biểu đồ độ mặn sông Hậu và kênh rạch">
            {[0, 1, 2, 3, 4, 5].map((tick) => {
              const y = toY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={W - padR}
                    y1={y}
                    y2={y}
                    stroke={tick === 4 ? '#fca5a5' : tick === 1 ? '#fcd34d' : '#e2e8f0'}
                    strokeDasharray={tick === 1 || tick === 4 ? '4 4' : undefined}
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tick}‰
                  </text>
                </g>
              );
            })}

            <path d={riverPath} fill="none" stroke="#d97706" strokeWidth="2.5" strokeLinejoin="round" />
            <path d={canalPath} fill="none" stroke="#0d9488" strokeWidth="2.5" strokeLinejoin="round" />

            {history.map((pt, i) => (
              <text
                key={pt.hourLabel + i}
                x={toX(i)}
                y={H - 8}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
              >
                {pt.hourLabel}
              </text>
            ))}
          </svg>
        </div>

        {/* Điều khiển thực hành nhanh tại trạm đo */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-medium text-slate-600">Thử nghiệm con nước:</span>
            <button
              type="button"
              onClick={() => onSimulateTide(0.6)}
              className="rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Nước ngọt (0.6‰)
            </button>
            <button
              type="button"
              onClick={() => onSimulateTide(2.6)}
              className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 font-semibold text-amber-900 hover:bg-amber-100"
            >
              Cảnh báo (2.6‰)
            </button>
            <button
              type="button"
              onClick={() => onSimulateTide(4.4)}
              className="rounded-md border border-red-300 bg-red-50 px-2 py-1 font-semibold text-red-800 hover:bg-red-100"
            >
              Đỉnh mặn (4.4‰)
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleGate}
            className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            {metrics.gateClosed ? 'Mở cửa cống' : 'Đóng cống ngăn mặn'}
          </button>
        </div>
      </div>
    </div>
  );
}
