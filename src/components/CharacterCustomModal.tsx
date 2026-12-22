import { Shirt, X } from 'lucide-react';
import type { PlayerAppearance } from '../game/types';

interface CharacterCustomModalProps {
  open: boolean;
  appearance: PlayerAppearance;
  onChange: (next: PlayerAppearance) => void;
  onClose: () => void;
}

const SHIRT_COLORS = [
  { label: 'Trắng xanh học sinh', value: '#eef5fb' },
  { label: 'Xanh ngọc miền Tây', value: '#60b6a8' },
  { label: 'Vàng nắng dịu', value: '#edd26f' },
  { label: 'Hồng phấn nhẹ', value: '#efb0be' },
  { label: 'Nâu bà ba nhạt', value: '#b89474' },
];

const PANTS_COLORS = [
  { label: 'Xanh đậm', value: '#263345' },
  { label: 'Đen truyền thống', value: '#22262c' },
  { label: 'Nâu đất', value: '#4e3c30' },
  { label: 'Xám rêu', value: '#3c4a42' },
];

export default function CharacterCustomModal({
  open,
  appearance,
  onChange,
  onClose,
}: CharacterCustomModalProps) {
  if (!open) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 flex items-start justify-end p-3 pt-16 sm:p-4 sm:pt-16"
      role="dialog"
      aria-modal="false"
      aria-label="Tùy chỉnh nhân vật"
    >
      <div className="pointer-events-auto w-full max-w-[300px] rounded-2xl border border-slate-900/12 bg-[#fffdf8]/95 p-4 shadow-xl">
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-700 text-white">
              <Shirt className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Tùy chỉnh nhân vật</h2>
              <p className="text-[11px] text-slate-500">Đổi tức thì trên mô hình 3D</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Đóng bảng tùy chỉnh"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {/* Kiểu tóc */}
          <div>
            <p className="mb-1.5 font-semibold text-slate-700">Kiểu tóc</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'short' as const, label: 'Tóc ngắn năng động' },
                { id: 'ponytail' as const, label: 'Tóc buộc đuôi ngựa' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...appearance, hairStyle: opt.id })}
                  className={`rounded-lg border px-3 py-2 font-semibold transition-colors ${
                    appearance.hairStyle === opt.id
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Kiểu nón */}
          <div>
            <p className="mb-1.5 font-semibold text-slate-700">Nón đội</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'non_la' as const, label: 'Nón lá' },
                { id: 'tai_beo' as const, label: 'Nón tai bèo' },
                { id: 'none' as const, label: 'Không đội' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...appearance, hatType: opt.id })}
                  className={`rounded-lg border px-2.5 py-2 font-semibold transition-colors ${
                    appearance.hatType === opt.id
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Màu áo */}
          <div>
            <p className="mb-1.5 font-semibold text-slate-700">Màu áo</p>
            <div className="flex flex-wrap gap-2">
              {SHIRT_COLORS.map((c) => {
                const active = appearance.shirtColor === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => onChange({ ...appearance, shirtColor: c.value })}
                    title={c.label}
                    className={`h-8 w-8 rounded-full border-2 transition-transform ${
                      active ? 'scale-110 border-teal-700 ring-2 ring-teal-200' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c.value }}
                    aria-label={c.label}
                  />
                );
              })}
            </div>
          </div>

          {/* Màu quần */}
          <div>
            <p className="mb-1.5 font-semibold text-slate-700">Màu quần</p>
            <div className="flex flex-wrap gap-2">
              {PANTS_COLORS.map((c) => {
                const active = appearance.pantsColor === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => onChange({ ...appearance, pantsColor: c.value })}
                    title={c.label}
                    className={`h-8 w-8 rounded-full border-2 transition-transform ${
                      active ? 'scale-110 border-teal-700 ring-2 ring-teal-200' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c.value }}
                    aria-label={c.label}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
