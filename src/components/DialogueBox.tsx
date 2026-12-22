import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCw,
  Send,
  Settings2,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CAMERA_PRESETS } from '../game/dialogueData';
import type {
  CameraSpotId,
  DialoguePhase,
  GameMetrics,
  QuickChoice,
  StageDefinition,
  VoiceSettings,
} from '../game/types';

interface DialogueBoxProps {
  stage: StageDefinition;
  phase: DialoguePhase;
  displayText: string;
  choices: QuickChoice[];
  metrics: GameMetrics;
  activeSpot: CameraSpotId;
  voice: VoiceSettings;
  collapsed: boolean;
  canShowHelpMatrix: boolean;
  canAdvanceStage: boolean;
  isFinalStage: boolean;
  onToggleCollapse: () => void;
  onSelectCamera: (spot: CameraSpotId) => void;
  onChoice: (choice: QuickChoice) => void;
  onSubmitFreeText: (text: string) => void;
  onRequestHint: () => void;
  onReplaySpeech: () => void;
  onToggleVoice: () => void;
  onTestVoice: () => void;
  onRateChange: (rate: number) => void;
  onToggleGate: () => void;
  onOpenHelpMatrix: () => void;
  onOpenSalinity: () => void;
  onNextStage: () => void;
  onFinishGame: () => void;
}

// Biểu tượng chân dung Bác Hai đội nón lá (nhỏ gọn vừa khung 2 hàng)
function BacHaiAvatar() {
  return (
    <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0 rounded-full border border-teal-800/20 bg-amber-50" aria-hidden="true">
      <circle cx="32" cy="36" r="14" fill="#e6b891" />
      <path d="M12 64 C14 48, 50 48, 52 64 Z" fill="#6f7d5e" />
      <path d="M22 48 L32 54 L42 48 L38 56 L26 56 Z" fill="#f1f5f9" />
      <path d="M24 50 L29 53 M35 53 L40 50 M27 54 L37 54" stroke="#1e293b" strokeWidth="1.8" />
      <circle cx="27" cy="36" r="1.9" fill="#1e293b" />
      <circle cx="37" cy="36" r="1.9" fill="#1e293b" />
      <path d="M27 42 Q32 46 37 42" fill="none" stroke="#7f1d1d" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 29 L32 8 L58 29 Q32 34 6 29 Z" fill="#ebd397" stroke="#a67c3b" strokeWidth="1.6" />
      <path d="M14 25 Q32 28 50 25" fill="none" stroke="#c09551" strokeWidth="1" />
    </svg>
  );
}

// Thẻ giải thích nhanh hiện tượng El Niño bằng hình ảnh so sánh "cuộc kéo co" dễ nhớ
function ElNinoCard({ onClose }: { onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-label="Giải thích nhanh El Niño"
      className="mb-1.5 rounded-xl border border-amber-600/30 bg-[#fffdf6]/97 px-3.5 py-2.5 text-slate-800 shadow-lg"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[12px] font-bold text-amber-900">
            Hiểu nhanh: El Niño là gì?
          </p>
          <p className="text-[11px] text-slate-600">
            Nói ngắn gọn: mặt biển Thái Bình Dương nóng lên bất thường làm nước ta{' '}
            <strong className="text-slate-900">nắng nhiều, ít mưa và hạn kéo dài</strong> hơn mọi năm.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-amber-100 hover:text-slate-900"
          aria-label="Đóng giải thích El Niño"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-teal-700/15 bg-teal-50/80 px-2.5 py-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-900">
            <CloudRain className="h-3.5 w-3.5 text-teal-700" />
            Năm bình thường
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-teal-950">
            Mưa đều → nước ngọt từ thượng nguồn chảy mạnh →{' '}
            <strong>đẩy nước mặn ra biển</strong>.
          </p>
        </div>

        <div className="rounded-lg border border-amber-600/25 bg-amber-50/90 px-2.5 py-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
            <Sun className="h-3.5 w-3.5 text-amber-600" />
            Năm có El Niño
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-amber-950">
            Ít mưa, bốc hơi nhiều → nước ngọt yếu hẳn →{' '}
            <strong>triều cường đẩy mặn lấn sâu vào sông Hậu</strong>.
          </p>
        </div>
      </div>

      <p className="mt-1.5 text-[10.5px] font-medium text-slate-600">
        Mẹo nhớ: Cứ tưởng tượng <strong>kéo co</strong> — El Niño làm phe <em>nước ngọt</em> hụt sức, nên phe <em>nước mặn</em> thắng thế kéo sâu vào Cần Thơ.
      </p>
    </div>
  );
}

// Tách cụm từ "El Niño" thành nút nhấn nhẹ mở thẻ giải thích ngay trong lời thoại
function renderDialogueWithTerms(text: string, onOpenElNino: () => void) {
  if (!text.includes('El Niño')) return text;
  const parts = text.split('El Niño');
  return parts.map((part, idx) => (
    <span key={idx}>
      {part}
      {idx < parts.length - 1 && (
        <button
          type="button"
          onClick={onOpenElNino}
          className="mx-0.5 inline rounded bg-amber-100/90 px-1 py-0.5 font-semibold text-amber-900 underline decoration-amber-600 decoration-dotted underline-offset-2 transition-colors hover:bg-amber-200"
          title="Bấm để xem giải thích dễ hiểu về El Niño"
        >
          El Niño?
        </button>
      )}
    </span>
  ));
}

export default function DialogueBox({
  stage,
  phase,
  displayText,
  choices,
  metrics,
  activeSpot,
  voice,
  collapsed,
  canShowHelpMatrix,
  canAdvanceStage,
  isFinalStage,
  onToggleCollapse,
  onSelectCamera,
  onChoice,
  onSubmitFreeText,
  onRequestHint,
  onReplaySpeech,
  onToggleVoice,
  onTestVoice,
  onRateChange,
  onToggleGate,
  onOpenHelpMatrix,
  onOpenSalinity,
  onNextStage,
  onFinishGame,
}: DialogueBoxProps) {
  const [inputText, setInputText] = useState('');
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [showElNinoInfo, setShowElNinoInfo] = useState(false);

  useEffect(() => {
    setInputText('');
    setShowElNinoInfo(false);
  }, [stage.id, phase]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = inputText.trim();
    if (!val) return;
    onSubmitFreeText(val);
    setInputText('');
  };

  return (
    <div className="pointer-events-none fixed right-3 bottom-2.5 left-3 z-20 flex flex-col items-center">
      <div className="pointer-events-auto w-full max-w-[960px]">
        {showElNinoInfo && !collapsed && (
          <ElNinoCard onClose={() => setShowElNinoInfo(false)} />
        )}
        {/* Thanh chuyển nhanh địa điểm + cống + nút thu gọn gọn sát mép trên hộp thoại */}
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 overflow-x-auto rounded-lg border border-slate-900/12 bg-[#fffdf8]/90 p-0.5 shadow-sm">
            {CAMERA_PRESETS.filter((p) => p.id !== 'signpost').map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectCamera(preset.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  activeSpot === preset.id
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {preset.shortLabel}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <span className="hidden rounded-md bg-[#fffdf8]/85 px-2 py-1 text-[10px] font-medium text-slate-600 ring-1 ring-slate-900/10 lg:inline">
              WASD / ↑↓←→ di chuyển
            </span>
            <button
              type="button"
              onClick={onToggleGate}
              className={`rounded-lg border px-2 py-1 text-[11px] font-semibold whitespace-nowrap shadow-sm transition-colors ${
                metrics.gateClosed
                  ? 'border-emerald-700/25 bg-emerald-50/95 text-emerald-900 hover:bg-emerald-100'
                  : 'border-amber-600/30 bg-amber-50/95 text-amber-900 hover:bg-amber-100'
              }`}
            >
              {metrics.gateClosed ? 'Cống: ĐÓNG' : 'Cống: MỞ'}
            </button>
            <button
              type="button"
              onClick={onToggleCollapse}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-900/12 bg-[#fffdf8]/92 px-2 text-[11px] font-semibold whitespace-nowrap text-slate-700 shadow-sm hover:bg-white"
              title="Thu gọn hoặc mở hộp thoại Bác Hai (phím H)"
              aria-label={collapsed ? 'Mở hội thoại' : 'Thu gọn hội thoại'}
            >
              {collapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Mở</span>
                </>
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Hộp thoại Bác Hai thu gọn 2 hàng chặt chẽ, nền trắng kem mờ hơi trong suốt */}
        {!collapsed && (
          <section
            aria-label="Hội thoại với Bác Hai"
            className="rounded-xl border border-slate-900/14 bg-[#fffdf6]/90 px-3 py-2 shadow-lg sm:px-3.5 sm:py-2.5"
          >
            {/* Hàng 1: Bác Hai + lời thoại + điều khiển giọng nói */}
            <div className="flex items-start gap-2.5">
              <BacHaiAvatar />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-slate-900">Bác Hai</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-semibold text-teal-800">{stage.title}</span>
                    {voice.speaking && (
                      <span
                        className="ml-1 inline-flex h-3 items-center gap-0.5"
                        aria-label="Bác Hai đang nói"
                      >
                        <span className="voice-bar h-2.5 w-0.5 rounded-full bg-teal-600" />
                        <span className="voice-bar h-3 w-0.5 rounded-full bg-teal-600" />
                        <span className="voice-bar h-2 w-0.5 rounded-full bg-teal-600" />
                        <span className="voice-bar h-3 w-0.5 rounded-full bg-teal-600" />
                      </span>
                    )}
                    {voice.fallbackNotice && (
                      <span className="hidden text-[10px] font-medium text-amber-800 md:inline">
                        ({voice.fallbackNotice})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={onReplaySpeech}
                      className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      title="Nghe Bác Hai đọc lại lời thoại"
                    >
                      <RotateCw className="h-3 w-3" />
                      <span className="hidden sm:inline">Phát lại</span>
                    </button>
                    <button
                      type="button"
                      onClick={onRequestHint}
                      className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-medium text-amber-800 hover:bg-amber-50"
                      title="Gợi ý thêm từ Bác Hai"
                    >
                      <Lightbulb className="h-3 w-3" />
                      <span className="hidden sm:inline">Gợi ý</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowVoiceSettings((v) => !v)}
                      className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-medium transition-colors ${
                        showVoiceSettings
                          ? 'bg-teal-50 text-teal-800'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Tùy chỉnh giọng đọc Bác Hai"
                    >
                      <Settings2 className="h-3 w-3" />
                      <span className="hidden sm:inline">Giọng</span>
                    </button>
                  </div>
                </div>

                <p className="mt-0.5 text-[13px] leading-snug text-slate-800 sm:text-sm">
                  {renderDialogueWithTerms(displayText, () => setShowElNinoInfo((v) => !v))}
                </p>

                {showVoiceSettings && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={onToggleVoice}
                      className="inline-flex items-center gap-1 font-semibold text-slate-800"
                    >
                      {voice.enabled ? (
                        <Volume2 className="h-3.5 w-3.5 text-teal-700" />
                      ) : (
                        <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      {voice.enabled ? 'Bật' : 'Tắt'}
                    </button>
                    <span className="text-slate-300">|</span>
                    <label className="flex items-center gap-1.5 text-slate-700">
                      <span>Tốc độ</span>
                      <input
                        type="range"
                        min={0.75}
                        max={1.3}
                        step={0.05}
                        value={voice.rate}
                        onChange={(e) => onRateChange(parseFloat(e.target.value))}
                        className="speed-slider w-20"
                      />
                      <span className="font-mono font-semibold tabular-nums">
                        {voice.rate.toFixed(2)}x
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={onTestVoice}
                      className="inline-flex items-center gap-1 rounded bg-slate-50 px-2 py-0.5 font-semibold text-teal-800 ring-1 ring-slate-200 hover:bg-teal-50"
                    >
                      <Play className="h-2.5 w-2.5" />
                      Test giọng
                    </button>
                    <span className="text-slate-500">
                      {voice.hasViVoice ? voice.voiceName : 'Chế độ chữ chạy'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Hàng 2: Nút chọn đáp án + ô tự nhập ngắn gọn */}
            <div className="mt-2 flex flex-col gap-1.5 border-t border-slate-900/10 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {choices.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChoice(c)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      c.intent === 'help_matrix'
                        ? 'bg-amber-600 text-white hover:bg-amber-700'
                        : c.intent === 'unknown'
                        ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}

                {canShowHelpMatrix && (
                  <button
                    type="button"
                    onClick={onOpenHelpMatrix}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-600/35 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    <HelpCircle className="h-3 w-3" />
                    Bảng 3 phương án
                  </button>
                )}

                {canAdvanceStage && !isFinalStage && (
                  <button
                    type="button"
                    onClick={onNextStage}
                    className="rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                  >
                    Sang chặng tiếp theo
                  </button>
                )}

                {canAdvanceStage && isFinalStage && (
                  <button
                    type="button"
                    onClick={onFinishGame}
                    className="rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                  >
                    Xem tổng kết &amp; Huy hiệu
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenSalinity}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 md:hidden"
                >
                  Độ mặn: {metrics.canalSalinity.toFixed(1)}‰
                </button>
              </div>

              {!canAdvanceStage && (
                <form onSubmit={handleSubmit} className="flex items-center gap-1 sm:w-[240px]">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Tự nhập câu trả lời..."
                    className="h-7 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800"
                    title="Gửi câu trả lời"
                    aria-label="Gửi câu trả lời"
                  >
                    <Send className="h-3 w-3" />
                  </button>
                </form>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
