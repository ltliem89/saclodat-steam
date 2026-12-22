import { Compass, X } from 'lucide-react';
import { GEOGRAPHY_FACTS } from '../game/dialogueData';

interface GeographyModalProps {
  open: boolean;
  onClose: () => void;
}

export default function GeographyModal({ open, onClose }: GeographyModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Thông tin địa lý Cần Thơ"
    >
      <div className="soft-scroll max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Bản đồ & Lưu ý Địa lý ĐBSCL</h2>
              <p className="text-xs text-slate-500">
                Phân biệt trục sông Hậu (Cần Thơ) với tuyến sông ven biển lân cận
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Đóng thông tin địa lý"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sơ đồ minh họa trực quan */}
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-sky-50/70 p-3">
          <svg viewBox="0 0 560 200" className="h-auto w-full" role="img" aria-label="Sơ đồ sông Hậu qua Cần Thơ và liên hệ sông Mỹ Thanh ven biển">
            {/* Nền đất liền ĐBSCL & Biển Đông */}
            <rect x="0" y="0" width="430" height="200" fill="#d9edd4" />
            <rect x="430" y="0" width="130" height="200" fill="#bae6fd" />
            <path d="M 430 0 Q 418 70 432 120 T 426 200 L 560 200 L 560 0 Z" fill="#93d5f8" />
            <text x="495" y="96" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0c4a6e">
              BIỂN ĐÔNG
            </text>
            <text x="495" y="116" textAnchor="middle" fontSize="11" fill="#075985">
              Triều cường mặn
            </text>

            {/* Trục sông Hậu */}
            <path
              d="M 20 55 C 120 62, 230 72, 435 100"
              fill="none"
              stroke="#0284c7"
              strokeWidth="18"
              strokeLinecap="round"
            />
            {/* Kênh rạch nhánh tại Cần Thơ */}
            <path d="M 185 68 Q 175 110 155 132" fill="none" stroke="#0ea5e9" strokeWidth="6" strokeLinecap="round" />
            <path d="M 215 72 Q 225 108 242 125" fill="none" stroke="#0ea5e9" strokeWidth="5" strokeLinecap="round" />

            {/* Mũi tên mặn đẩy ngược từ biển vào sông Hậu */}
            <path d="M 410 96 L 265 76" fill="none" stroke="#f59e0b" strokeWidth="3" strokeDasharray="6 5" />
            <polygon points="258,75 270,71 268,82" fill="#f59e0b" />

            {/* Điểm Cần Thơ */}
            <circle cx="195" cy="69" r="9" fill="#0f766e" stroke="#ffffff" strokeWidth="2.5" />
            <text x="195" y="42" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f172a">
              TP. Cần Thơ
            </text>
            <text x="195" y="152" textAnchor="middle" fontSize="10.5" fill="#0f766e" fontWeight="600">
              Chịu tác động chính qua
            </text>
            <text x="195" y="166" textAnchor="middle" fontSize="10.5" fill="#0f766e" fontWeight="600">
              sông Hậu &amp; kênh rạch
            </text>

            {/* Tuyến tham chiếu sông Mỹ Thanh (Sóc Trăng - ven biển) */}
            <path
              d="M 332 152 Q 380 158 430 164"
              fill="none"
              stroke="#0369a1"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <circle cx="352" cy="154" r="6" fill="#d97706" stroke="#ffffff" strokeWidth="2" />
            <text x="348" y="182" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e3a5f">
              Sông Mỹ Thanh (Sóc Trăng)
            </text>
            <text x="348" y="138" textAnchor="middle" fontSize="10" fill="#1e3a5f">
              Tham chiếu ven biển
            </text>
          </svg>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4">
            <h3 className="text-sm font-bold text-teal-900">{GEOGRAPHY_FACTS.canTho.title}</h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
              {GEOGRAPHY_FACTS.canTho.points.map((pt, i) => (
                <li key={i}>• {pt}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <h3 className="text-sm font-bold text-amber-900">{GEOGRAPHY_FACTS.myThanh.title}</h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
              {GEOGRAPHY_FACTS.myThanh.points.map((pt, i) => (
                <li key={i}>• {pt}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Đã hiểu rõ
          </button>
        </div>
      </div>
    </div>
  );
}
