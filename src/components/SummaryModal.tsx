import { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Leaf, RotateCcw, ShieldCheck, Sprout } from 'lucide-react';
import type { GameMetrics } from '../game/types';

interface SummaryModalProps {
  open: boolean;
  metrics: GameMetrics;
  onReplay: () => void;
  onClose: () => void;
}

export default function SummaryModal({ open, metrics, onReplay, onClose }: SummaryModalProps) {
  const [quizAnswer, setQuizAnswer] = useState<'a' | 'b' | null>(null);

  if (!open) return null;

  const correctOps = metrics.operationLog.filter((e) => e.correct).length;

  const badge =
    metrics.greenScore >= 85 && metrics.cropHealth >= 75
      ? {
          title: 'Người Giữ Đất Cần Thơ Xuất Sắc',
          note: 'Kết hợp hài hòa giữa kiến thức địa lý sông Hậu, vận hành cống ngăn mặn kịp thời và giải pháp trữ nước xanh bền vững.',
        }
      : metrics.knowledgeScore >= 60
      ? {
          title: 'Kỹ Sư Ngăn Mặn Triển Vọng',
          note: 'Bạn đã nắm chắc nguyên nhân, tác động và biết cách bảo vệ vườn cây ăn trái trước đợt triều mặn.',
        }
      : {
          title: 'Học Trò Ham Học Hỏi Miền Tây',
          note: 'Bạn đã hoàn thành đủ 4 chặng cùng Bác Hai. Hãy chơi lại và thử đóng cống đúng lúc để đạt huy hiệu cao nhất nhé!',
        };

  const greenChecks = [
    {
      label: 'Đóng cống ngăn mặn khi triều dâng trên sông Hậu',
      done: metrics.gateClosed || metrics.toggledGateCount > 0,
    },
    {
      label: 'Trữ nước ngọt & tưới tiết kiệm cho vườn cây ăn trái',
      done: metrics.hasWaterStorage,
    },
    {
      label: 'Không lạm dụng bơm nước ngầm gây sụt lún đất',
      done: metrics.chosenPlanId === 'sustainable',
    },
    {
      label: 'Phân biệt đúng Cần Thơ (sông Hậu) với sông Mỹ Thanh (ven biển)',
      done: true,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tổng kết hành trình"
    >
      <div className="soft-scroll max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="text-center">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-sm">
            <Award className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-semibold text-teal-800">Hoàn thành hành trình 4/4 chặng</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">{badge.title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{badge.note}</p>
        </div>

        {/* 4 chỉ số tổng kết */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
            <p className="text-[11px] text-slate-500">Hiểu biết</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-teal-800">
              {Math.min(100, Math.round(metrics.knowledgeScore))}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
            <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <Sprout className="h-3 w-3 text-emerald-700" /> Vườn/ruộng
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-emerald-800">
              {Math.round(metrics.cropHealth)}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
            <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <ShieldCheck className="h-3 w-3 text-sky-700" /> Tin cậy
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-sky-800">
              {Math.round(metrics.villagerTrust)}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
            <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <Leaf className="h-3 w-3 text-emerald-700" /> Bền vững
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-slate-900">
              {Math.round(metrics.greenScore)}%
            </p>
          </div>
        </div>

        {/* Sổ Tay Hiện Trường: tóm tắt thao tác cống ngăn mặn */}
        <div className="mt-5 rounded-xl border border-teal-700/15 bg-teal-50/50 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-900">
              <BookOpen className="h-4 w-4 text-teal-700" />
              Sổ Tay Hiện Trường · Vận hành cống
            </h3>
            <span className="font-mono text-[11px] font-bold text-teal-800">
              {correctOps}/{metrics.operationLog.length} thao tác đúng
            </span>
          </div>
          {metrics.operationLog.length === 0 ? (
            <p className="mt-2 text-xs text-slate-600">
              Lần tới bạn nhớ vào tab <strong>Cống Ngăn Mặn</strong> để trực tiếp thử ĐÓNG/MỞ cống qua 4 tình huống thực tế nhé!
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs">
              {metrics.operationLog.slice(-4).map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5"
                >
                  <span className="text-slate-700">
                    {entry.scenarioLabel} ({entry.action === 'close' ? 'Đóng' : 'Mở'} · {entry.salinity.toFixed(1)}‰)
                  </span>
                  <span
                    className={`font-semibold ${
                      entry.correct ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {entry.correct ? 'Chuẩn xác' : 'Cần rút KN'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Đánh giá yếu tố xanh / bền vững */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h3 className="text-xs font-bold text-slate-800">Đánh giá yếu tố xanh &amp; thích ứng bền vững</h3>
          <ul className="mt-2.5 space-y-2 text-xs">
            {greenChecks.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    item.done ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
                <span className={item.done ? 'text-slate-800' : 'text-slate-400'}>
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Câu hỏi củng cố cuối vòng */}
        <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-50/60 p-4">
          <p className="text-xs font-bold text-amber-950">
            Câu hỏi củng cố: Vì sao không nên đóng kín cống 1 khoang liên tục nhiều ngày dù độ mặn đang cao?
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setQuizAnswer('a')}
              className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                quizAnswer === 'a'
                  ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-950'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              A. Ghe xuồng bị kẹt ngoài phao và nước kênh đọng tù, mọc lục bình
            </button>
            <button
              type="button"
              onClick={() => setQuizAnswer('b')}
              className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                quizAnswer === 'b'
                  ? 'border-amber-600 bg-amber-100 font-semibold text-amber-950'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              B. Đóng kín sẽ làm cửa van thép nhanh rỉ sét ngay trong 1 ngày
            </button>
          </div>
          {quizAnswer === 'a' && (
            <p className="mt-2 text-xs font-medium text-emerald-800">
              Chính xác! Cống 1 khoang không có âu thuyền nên phải canh con nước ngọt (&lt; 0,5‰) để mở lấy nước, thoát tù đọng và giải tỏa ghe xuồng.
            </p>
          )}
          {quizAnswer === 'b' && (
            <p className="mt-2 text-xs font-medium text-amber-900">
              Thử lại nha: điều đáng lo nhất là giao thông ghe xuồng bị kẹt và nước trong kênh tù đọng, dễ phát sinh lục bình và thiếu nước ngọt.
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Ngắm lại bản đồ 3D
          </button>
          <button
            type="button"
            onClick={() => {
              setQuizAnswer(null);
              onReplay();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Chơi lại
          </button>
        </div>
      </div>
    </div>
  );
}
