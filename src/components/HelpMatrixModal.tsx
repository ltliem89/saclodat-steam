import { Check, Leaf, X } from 'lucide-react';
import { HELP_OPTIONS } from '../game/dialogueData';
import type { HelpOption } from '../game/types';

interface HelpMatrixModalProps {
  open: boolean;
  chosenId: HelpOption['id'] | null;
  onSelect: (option: HelpOption) => void;
  onClose: () => void;
}

export default function HelpMatrixModal({
  open,
  chosenId,
  onSelect,
  onClose,
}: HelpMatrixModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bảng Trợ Giúp của Bác Hai"
    >
      <div className="soft-scroll max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold text-teal-800">Chặng 4 · Tình huống thực tế</p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 sm:text-xl">
              Bảng Trợ Giúp của Bác Hai: So sánh 3 phương án
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Nước ngoài sông Hậu đang dâng lên 4.4‰. Con cân nhắc ưu điểm, nhược điểm và tính bền vững
              môi trường trước khi chọn nhé.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Đóng bảng trợ giúp"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {HELP_OPTIONS.map((opt) => {
            const isSelected = chosenId === opt.id;
            const levelStyle =
              opt.sustainabilityLevel === 'Cao'
                ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                : opt.sustainabilityLevel === 'Trung bình'
                ? 'text-amber-800 bg-amber-50 border-amber-200'
                : 'text-red-800 bg-red-50 border-red-200';

            return (
              <div
                key={opt.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-teal-700 bg-teal-50/40'
                    : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                }`}
              >
                <div>
                  <h3 className="text-sm font-bold leading-snug text-slate-900">{opt.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{opt.summary}</p>

                  <div className="mt-3 space-y-2 border-t border-slate-200/80 pt-3 text-xs">
                    <div>
                      <p className="font-semibold text-emerald-800">Ưu điểm</p>
                      <ul className="mt-1 space-y-1 text-slate-700">
                        {opt.pros.map((p, i) => (
                          <li key={i} className="leading-snug">
                            + {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-red-800">Nhược điểm</p>
                      <ul className="mt-1 space-y-1 text-slate-700">
                        {opt.cons.map((c, i) => (
                          <li key={i} className="leading-snug">
                            − {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className={`mt-3 rounded-lg border p-2.5 text-xs ${levelStyle}`}>
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Bền vững: {opt.sustainabilityLevel}</span>
                    </div>
                    <p className="mt-1 leading-snug opacity-90">{opt.sustainability}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelect(opt)}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-slate-900 text-white hover:bg-teal-800'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" />}
                  {isSelected ? 'Đã chọn phương án này' : 'Chọn phương án này'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
