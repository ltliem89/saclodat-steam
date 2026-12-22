// Hệ thống âm thanh tổng hợp (Web Audio API) & Giọng đọc Bác Hai (Web Speech API)
// Không phụ thuộc file âm thanh bên ngoài; tự chuyển về chữ chạy nếu thiếu giọng vi-VN.

let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    try {
      audioCtx = new AudioContextCtor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio(): void {
  getAudioCtx();
}

export function playSoftTick(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520 + Math.random() * 80, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.018, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}

export function playGateSound(closing: boolean): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(closing ? 240 : 180, now);
  filter.frequency.linearRampToValueAtTime(closing ? 130 : 320, now + 0.55);

  osc.frequency.setValueAtTime(closing ? 120 : 88, now);
  osc.frequency.linearRampToValueAtTime(closing ? 76 : 145, now + 0.55);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.05, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.65);
}

export function playWaterClick(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.09);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.035, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function playPositiveChime(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.08);
    gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
    gain.gain.linearRampToValueAtTime(0.045, now + idx * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.08);
    osc.stop(now + idx * 0.08 + 0.4);
  });
}

export function playGentleHintChime(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [440, 493.88];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.11);
    gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
    gain.gain.linearRampToValueAtTime(0.035, now + idx * 0.11 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.11);
    osc.stop(now + idx * 0.11 + 0.3);
  });
}

export function playVictoryChord(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const t = now + idx * 0.09;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.04, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.95);
  });
}

// ======================================================
// Quản lý giọng đọc Web Speech API tiếng Việt cho Bác Hai
// ======================================================

export interface DetectedViVoice {
  voice: SpeechSynthesisVoice | null;
  hasViVoice: boolean;
  voiceName: string;
}

export function detectVietnameseVoice(): DetectedViVoice {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: null, hasViVoice: false, voiceName: 'Không hỗ trợ giọng đọc' };
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    return { voice: null, hasViVoice: false, voiceName: 'Đang chờ danh sách giọng' };
  }

  // Ưu tiên giọng vi-VN (giọng nam nếu có tên gợi ý để giống Bác Hai)
  const viVoices = voices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith('vi') ||
      v.name.toLowerCase().includes('vietnam') ||
      v.name.toLowerCase().includes('tiếng việt')
  );

  if (viVoices.length > 0) {
    const preferred =
      viVoices.find((v) => /nam|male|minh|an|hoang|hung/i.test(v.name)) ||
      viVoices.find((v) => v.lang.toLowerCase() === 'vi-vn') ||
      viVoices[0];
    return { voice: preferred, hasViVoice: true, voiceName: preferred.name };
  }

  return { voice: null, hasViVoice: false, voiceName: 'Chưa có giọng vi-VN' };
}

export function stopBacHaiSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Bỏ qua lỗi trình duyệt hạn chế speechSynthesis
    }
  }
}

export function speakBacHaiText(
  text: string,
  options: {
    enabled: boolean;
    rate: number;
    pitch?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onFallback?: (reason: string) => void;
  }
): () => void {
  stopBacHaiSpeech();
  const cleanText = text.replace(/\s+/g, ' ').trim();
  if (!cleanText || !options.enabled) {
    options.onEnd?.();
    return () => {};
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onFallback?.('Trình duyệt chưa hỗ trợ giọng đọc – đang dùng chữ chạy kèm âm nhẹ.');
    options.onEnd?.();
    return () => {};
  }

  const detected = detectVietnameseVoice();
  if (!detected.hasViVoice || !detected.voice) {
    options.onFallback?.('Chưa tìm thấy giọng tiếng Việt (vi-VN) – đang dùng chế độ chữ chạy.');
    options.onEnd?.();
    return () => {};
  }

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    options.onEnd?.();
  };

  try {
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.voice = detected.voice;
    utterance.lang = 'vi-VN';
    utterance.rate = Math.min(1.4, Math.max(0.7, options.rate));
    utterance.pitch = options.pitch ?? 0.86; // Trầm ấm kiểu Bác Hai

    utterance.onstart = () => {
      options.onStart?.();
    };
    utterance.onend = finish;
    utterance.onerror = () => {
      options.onFallback?.('Không thể phát giọng đọc lúc này – chuyển sang chế độ chữ chạy.');
      finish();
    };

    // An toàn tránh trường hợp trình duyệt không bắn sự kiện onend
    const maxTimeoutMs = Math.max(4500, cleanText.length * 140);
    const timer = window.setTimeout(finish, maxTimeoutMs);
    utterance.onend = () => {
      window.clearTimeout(timer);
      finish();
    };

    window.speechSynthesis.speak(utterance);
    return () => {
      window.clearTimeout(timer);
      stopBacHaiSpeech();
      finish();
    };
  } catch {
    options.onFallback?.('Không thể phát giọng đọc lúc này – chuyển sang chế độ chữ chạy.');
    finish();
    return () => {};
  }
}
