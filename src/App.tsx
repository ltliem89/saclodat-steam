import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import CharacterCustomModal from './components/CharacterCustomModal';
import DialogueBox from './components/DialogueBox';
import GeographyModal from './components/GeographyModal';
import HelpMatrixModal from './components/HelpMatrixModal';
import HudBar from './components/HudBar';
import SalinityChartModal from './components/SalinityChartModal';
import SluiceControlPanel from './components/SluiceControlPanel';
import SummaryModal from './components/SummaryModal';
import WelcomeOverlay from './components/WelcomeOverlay';
import {
  detectVietnameseVoice,
  playGateSound,
  playGentleHintChime,
  playPositiveChime,
  playSoftTick,
  playVictoryChord,
  playWaterClick,
  speakBacHaiText,
  stopBacHaiSpeech,
  unlockAudio,
} from './game/audio';
import { matchUserAnswer, SLUICE_SCENARIOS, STAGES } from './game/dialogueData';
import MekongScene, { type TouchMoveInput } from './game/MekongScene';
import type {
  CameraSpotId,
  DialoguePhase,
  GameMetrics,
  HelpOption,
  PlayerAppearance,
  QuickChoice,
  SalinityHistoryPoint,
  SluiceScenarioId,
  StageIndex,
  VoiceSettings,
} from './game/types';

const DEFAULT_APPEARANCE: PlayerAppearance = {
  hairStyle: 'short',
  hatType: 'non_la',
  shirtColor: '#eef5fb',
  pantsColor: '#263345',
};

const INITIAL_METRICS: GameMetrics = {
  riverSalinity: 1.8,
  canalSalinity: 1.2,
  cropHealth: 86,
  villagerTrust: 70,
  knowledgeScore: 10,
  greenScore: 50,
  gateClosed: false,
  hasWaterStorage: false,
  toggledGateCount: 0,
  usedHelpMatrix: false,
  chosenPlanId: null,
  tidePhase: 'rising',
  outerWaterCm: 158,
  innerWaterCm: 122,
  freshwaterReserve: 68,
  closedStreakTicks: 0,
  activeScenarioId: 'saline_high',
  operationLog: [],
};

const BASE_HISTORY: SalinityHistoryPoint[] = [
  { hourLabel: '00h', river: 1.1, canal: 0.7 },
  { hourLabel: '04h', river: 1.8, canal: 1.1 },
  { hourLabel: '08h', river: 2.5, canal: 1.6 },
  { hourLabel: '12h', river: 1.6, canal: 1.3 },
  { hourLabel: '16h', river: 3.1, canal: 2.1 },
  { hourLabel: '20h', river: 4.2, canal: 2.9 },
];

export default function App() {
  const [started, setStarted] = useState(false);
  const [stageId, setStageId] = useState<StageIndex>(1);
  const [completedStages, setCompletedStages] = useState(0);
  const [phase, setPhase] = useState<DialoguePhase>('ask');
  const [guidedStepIdx, setGuidedStepIdx] = useState(0);
  const [fullText, setFullText] = useState(STAGES[0].askText);
  const [typedText, setTypedText] = useState(STAGES[0].askText);
  const [metrics, setMetrics] = useState<GameMetrics>(INITIAL_METRICS);
  const [history, setHistory] = useState<SalinityHistoryPoint[]>(BASE_HISTORY);

  const [cameraSpot, setCameraSpot] = useState<CameraSpotId>('dock');
  const [cameraRequestKey, setCameraRequestKey] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [helpOpen, setHelpOpen] = useState(false);
  const [salinityOpen, setSalinityOpen] = useState(false);
  const [geoOpen, setGeoOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [playerAppearance, setPlayerAppearance] = useState<PlayerAppearance>(DEFAULT_APPEARANCE);

  const touchMoveRef = useRef<TouchMoveInput>({ forward: 0, right: 0 });

  const [voice, setVoice] = useState<VoiceSettings>({
    enabled: true,
    rate: 0.94,
    pitch: 0.86,
    hasViVoice: false,
    voiceName: 'Đang kiểm tra giọng đọc...',
    speaking: false,
    fallbackNotice: null,
  });

  const stopSpeechRef = useRef<(() => void) | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const currentStage = useMemo(
    () => STAGES.find((s) => s.id === stageId) || STAGES[0],
    [stageId]
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const flyToCamera = useCallback((spot: CameraSpotId) => {
    setCameraSpot(spot);
    setCameraRequestKey((k) => k + 1);
  }, []);

  // Kiểm tra danh sách giọng vi-VN khi trình duyệt nạp xong
  useEffect(() => {
    const refreshVoices = () => {
      const detected = detectVietnameseVoice();
      setVoice((prev) => ({
        ...prev,
        hasViVoice: detected.hasViVoice,
        voiceName: detected.voiceName,
      }));
    };
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
      };
    }
  }, []);

  // Hiệu ứng chữ chạy (typewriter) an toàn kèm âm nhẹ khi không có giọng vi-VN
  useEffect(() => {
    if (!started) {
      setTypedText(fullText);
      return;
    }
    let idx = 0;
    setTypedText('');
    const interval = window.setInterval(() => {
      idx += 2;
      if (idx >= fullText.length) {
        setTypedText(fullText);
        window.clearInterval(interval);
      } else {
        setTypedText(fullText.slice(0, idx));
        if (!voice.hasViVoice && voice.enabled && idx % 6 === 0) {
          playSoftTick();
        }
      }
    }, 24);
    return () => window.clearInterval(interval);
  }, [fullText, started, voice.hasViVoice, voice.enabled]);

  // Phát giọng nói Bác Hai với fallback an toàn
  const speakText = useCallback(
    (text: string, forceEnable = false) => {
      stopSpeechRef.current?.();
      setFullText(text);
      const shouldSpeak = forceEnable || voice.enabled;
      if (!shouldSpeak) {
        setVoice((prev) => ({ ...prev, speaking: false }));
        return;
      }

      stopSpeechRef.current = speakBacHaiText(text, {
        enabled: true,
        rate: voice.rate,
        pitch: voice.pitch,
        onStart: () => setVoice((prev) => ({ ...prev, speaking: true, fallbackNotice: null })),
        onEnd: () => setVoice((prev) => ({ ...prev, speaking: false })),
        onFallback: (reason) =>
          setVoice((prev) => ({ ...prev, speaking: false, fallbackNotice: reason })),
      });
    },
    [voice.enabled, voice.rate, voice.pitch]
  );

  // Mô phỏng nước kênh, mực nước triều, nước ngọt dự trữ, lục bình khi đóng kín lâu & sức khỏe vườn cây
  useEffect(() => {
    if (!started) return;
    const timer = window.setInterval(() => {
      setMetrics((prev) => {
        const targetCanal = prev.gateClosed
          ? Math.max(0.25, prev.canalSalinity - 0.14)
          : prev.riverSalinity * 0.94;
        const nextCanal =
          Math.abs(targetCanal - prev.canalSalinity) < 0.04
            ? targetCanal
            : prev.canalSalinity + (targetCanal - prev.canalSalinity) * 0.18;

        // Thời gian đóng cống liên tục (sinh lục bình & kẹt ghe sau ~10 nhịp)
        const nextClosedTicks = prev.gateClosed
          ? Math.min(20, prev.closedStreakTicks + 1)
          : Math.max(0, prev.closedStreakTicks - 2);

        // Nước ngọt dự trữ: tăng khi mở đón nước ngọt (<0.5‰), giảm dần nếu đóng kín kéo dài
        let reserveDelta = 0;
        if (!prev.gateClosed && prev.riverSalinity < 0.5) reserveDelta = 1.8;
        else if (prev.gateClosed) reserveDelta = prev.hasWaterStorage ? -0.15 : -0.35;
        else if (prev.riverSalinity >= 0.5) reserveDelta = -0.9;
        const nextReserve = Math.min(100, Math.max(10, prev.freshwaterReserve + reserveDelta));

        // Mực nước trong kênh cân bằng dần khi mở cống (xả mưa ngập / hoặc bị triều cường tràn vào)
        let nextInnerCm = prev.innerWaterCm;
        if (!prev.gateClosed) {
          nextInnerCm += (prev.outerWaterCm - prev.innerWaterCm) * 0.16;
        }

        // Sức khỏe vườn cây ăn trái nhạy cảm từ ngưỡng ~0.5‰
        let cropDelta = 0;
        if (nextCanal >= 3.4) cropDelta = -1.0;
        else if (nextCanal >= 1.5) cropDelta = -0.4;
        else if (prev.riverSalinity >= 0.5 && prev.tidePhase === 'rising' && !prev.gateClosed) cropDelta = -0.3;
        else if (prev.activeScenarioId === 'heavy_rain' && prev.gateClosed && prev.innerWaterCm > 160) cropDelta = -0.45;
        else if (prev.activeScenarioId === 'king_tide' && !prev.gateClosed && prev.outerWaterCm >= 190) cropDelta = -0.55;
        else if (nextCanal < 0.6 && prev.hasWaterStorage) cropDelta = 0.7;
        else if (nextCanal < 0.6) cropDelta = 0.35;

        const nextCrop = Math.min(100, Math.max(18, prev.cropHealth + cropDelta));
        return {
          ...prev,
          canalSalinity: Number(nextCanal.toFixed(2)),
          cropHealth: nextCrop,
          freshwaterReserve: nextReserve,
          closedStreakTicks: nextClosedTicks,
          innerWaterCm: nextInnerCm,
        };
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [started]);

  // Cập nhật điểm cuối biểu đồ khi người chơi mô phỏng con nước
  const pushHistorySample = useCallback((river: number, canal: number) => {
    setHistory((prev) => {
      const next = [...prev.slice(1)];
      next.push({
        hourLabel: 'Hiện tại',
        river: Number(river.toFixed(1)),
        canal: Number(canal.toFixed(1)),
      });
      return next;
    });
  }, []);

  // Phím tắt H để thu gọn/mở hộp thoại
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'h' && started) {
        setDockCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started]);

  const handleStart = () => {
    unlockAudio();
    playWaterClick();
    setStarted(true);
    setDockCollapsed(false);
    flyToCamera('dock');
    speakText(STAGES[0].askText);
  };

  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;

  const handleSetGateClosed = useCallback(
    (closing: boolean) => {
      unlockAudio();
      playGateSound(closing);

      const prev = metricsRef.current;
      const scenario =
        SLUICE_SCENARIOS.find((s) => s.id === prev.activeScenarioId) || SLUICE_SCENARIOS[0];
      const isCorrect = closing === scenario.expectedGateClosed;
      const feedback = isCorrect ? scenario.rightFeedback : scenario.wrongFeedback;

      showToast(
        closing
          ? 'Đang ĐÓNG cửa van thép (~3 giây) – khóa mặn bảo vệ kênh.'
          : 'Đang MỞ cửa van thép (~3 giây) – đón/thoát nước theo con nước.'
      );
      speakText(feedback);

      pushHistorySample(
        prev.riverSalinity,
        closing ? Math.max(0.3, prev.canalSalinity - 0.5) : prev.riverSalinity
      );

      const logEntry = {
        id: Date.now(),
        scenarioLabel: scenario.label,
        action: closing ? ('close' as const) : ('open' as const),
        salinity: prev.riverSalinity,
        correct: isCorrect,
        note: isCorrect ? 'Vận hành chuẩn theo con nước' : 'Cần canh lại độ mặn/mực nước',
      };

      setMetrics((cur) => ({
        ...cur,
        gateClosed: closing,
        toggledGateCount: cur.toggledGateCount + 1,
        closedStreakTicks: closing ? Math.max(cur.closedStreakTicks, 2) : 0,
        knowledgeScore: Math.min(100, cur.knowledgeScore + (isCorrect ? 6 : 0)),
        villagerTrust: Math.min(100, Math.max(20, cur.villagerTrust + (isCorrect ? 4 : -3))),
        greenScore: Math.min(100, Math.max(15, cur.greenScore + (isCorrect ? 5 : -3))),
        cropHealth: Math.min(100, Math.max(18, cur.cropHealth + (isCorrect ? 2 : -4))),
        operationLog: [...cur.operationLog, logEntry].slice(-12),
      }));
    },
    [pushHistorySample, showToast, speakText]
  );

  const handleToggleGate = useCallback(() => {
    handleSetGateClosed(!metricsRef.current.gateClosed);
  }, [handleSetGateClosed]);

  const handleSelectScenario = useCallback(
    (scenarioId: SluiceScenarioId) => {
      unlockAudio();
      playWaterClick();
      const scenario = SLUICE_SCENARIOS.find((s) => s.id === scenarioId);
      if (!scenario) return;

      setMetrics((prev) => ({
        ...prev,
        activeScenarioId: scenario.id,
        tidePhase: scenario.tidePhase,
        riverSalinity: scenario.riverSalinity,
        outerWaterCm: scenario.outerWaterCm,
        innerWaterCm: scenario.innerWaterCm,
        canalSalinity:
          scenario.riverSalinity < 0.5 ? Math.min(prev.canalSalinity, 0.4) : prev.canalSalinity,
      }));
      pushHistorySample(scenario.riverSalinity, metrics.canalSalinity);
      showToast(`Tình huống: ${scenario.label}`);
      speakText(
        `Tình huống ${scenario.label}: ${scenario.description} Con xem thông số rồi bấm ĐÓNG hoặc MỞ cống nghen!`
      );
    },
    [metrics.canalSalinity, pushHistorySample, showToast, speakText]
  );

  const handleSpotClick = useCallback(
    (spot: CameraSpotId) => {
      unlockAudio();
      playWaterClick();
      if (spot === 'sluice') {
        flyToCamera('sluice');
        if (cameraSpot === 'sluice') {
          handleToggleGate();
        }
        return;
      }
      if (spot === 'station') {
        flyToCamera('station');
        setSalinityOpen(true);
        return;
      }
      if (spot === 'signpost') {
        flyToCamera('signpost');
        setGeoOpen(true);
        return;
      }
      if (spot === 'dock') {
        flyToCamera('dock');
        setDockCollapsed(false);
        return;
      }
      flyToCamera(spot);
    },
    [cameraSpot, flyToCamera, handleToggleGate]
  );

  // Điều hướng chế độ hướng dẫn từng bước (không chê trách người chơi)
  const enterGuidedMode = useCallback(() => {
    playGentleHintChime();
    setPhase('guided');
    setGuidedStepIdx(0);
    flyToCamera(currentStage.guidedCameraSpot);
    speakText(currentStage.guidedSteps[0]);
  }, [currentStage, flyToCamera, speakText]);

  const advanceGuidedStep = useCallback(() => {
    const nextIdx = guidedStepIdx + 1;
    if (nextIdx < currentStage.guidedSteps.length) {
      setGuidedStepIdx(nextIdx);
      speakText(currentStage.guidedSteps[nextIdx]);
    } else {
      setPhase('followup');
      speakText(currentStage.followupText);
    }
  }, [currentStage, guidedStepIdx, speakText]);

  const completeCurrentStage = useCallback(
    (feedback: string, bonus: { knowledge: number; trust: number; crop: number; green: number }) => {
      playPositiveChime();
      setCompletedStages((c) => Math.max(c, currentStage.id));
      setMetrics((prev) => ({
        ...prev,
        knowledgeScore: Math.min(100, prev.knowledgeScore + bonus.knowledge),
        villagerTrust: Math.min(100, prev.villagerTrust + bonus.trust),
        cropHealth: Math.min(100, Math.max(15, prev.cropHealth + bonus.crop)),
        greenScore: Math.min(100, prev.greenScore + bonus.green),
      }));
      setPhase('stage_done');
      speakText(feedback);
    },
    [currentStage.id, speakText]
  );

  const handleEvaluateIntent = useCallback(
    (intent: 'correct' | 'partial' | 'unknown' | 'wrong' | 'help_matrix') => {
      unlockAudio();
      if (intent === 'help_matrix') {
        playWaterClick();
        setHelpOpen(true);
        setMetrics((prev) => ({ ...prev, usedHelpMatrix: true }));
        return;
      }

      if (phase === 'followup') {
        if (intent === 'correct') {
          completeCurrentStage(currentStage.followupPraise, {
            knowledge: 18,
            trust: 6,
            crop: 4,
            green: 8,
          });
        } else {
          playGentleHintChime();
          speakText(currentStage.followupRetry);
        }
        return;
      }

      // Đang ở phase 'ask'
      if (intent === 'correct') {
        if (currentStage.id === 4) {
          setMetrics((prev) => ({
            ...prev,
            gateClosed: true,
            hasWaterStorage: true,
            chosenPlanId: prev.chosenPlanId || 'sustainable',
          }));
          playGateSound(true);
        }
        completeCurrentStage(currentStage.correctPraise, {
          knowledge: 22,
          trust: 8,
          crop: 6,
          green: 10,
        });
      } else if (intent === 'partial') {
        completeCurrentStage(currentStage.partialPraise, {
          knowledge: 15,
          trust: 5,
          crop: 2,
          green: 5,
        });
      } else {
        // Người chơi chọn/nhập "không biết" hoặc trả lời sai -> chuyển Hướng dẫn từng bước
        enterGuidedMode();
      }
    },
    [phase, currentStage, completeCurrentStage, enterGuidedMode, speakText]
  );

  const handleChoice = (choice: QuickChoice) => {
    if (choice.id === 'guide-next') {
      advanceGuidedStep();
      return;
    }
    if (choice.id === 'guide-replay') {
      speakText(currentStage.guidedSteps[guidedStepIdx] || currentStage.askText);
      return;
    }
    handleEvaluateIntent(choice.intent);
  };

  const handleSubmitFreeText = (text: string) => {
    const intent = matchUserAnswer(text, currentStage, phase === 'followup');
    handleEvaluateIntent(intent);
  };

  const handleSelectHelpOption = (option: HelpOption) => {
    unlockAudio();
    setHelpOpen(false);
    setMetrics((prev) => ({
      ...prev,
      usedHelpMatrix: true,
      chosenPlanId: option.id,
      hasWaterStorage: Boolean(option.triggersWaterStorage),
      gateClosed: option.shouldCloseGate ? true : false,
      cropHealth: Math.min(100, Math.max(18, prev.cropHealth + option.cropDelta)),
      villagerTrust: Math.min(100, Math.max(20, prev.villagerTrust + option.trustDelta)),
      knowledgeScore: Math.min(100, prev.knowledgeScore + option.scoreDelta),
      greenScore: option.greenScore,
      canalSalinity: option.shouldCloseGate ? Math.min(prev.canalSalinity, 1.4) : 4.3,
    }));

    if (option.shouldCloseGate) {
      playGateSound(true);
      flyToCamera('orchard');
    } else {
      playGentleHintChime();
      flyToCamera('orchard');
    }

    pushHistorySample(metrics.riverSalinity, option.shouldCloseGate ? 1.1 : 4.3);

    if (option.id === 'unsustainable') {
      speakText(option.resultSpeech);
      setPhase('guided');
      setGuidedStepIdx(currentStage.guidedSteps.length - 1);
      showToast('Nước mặn 4.4‰ làm cây ngả vàng – hãy thử đóng cống hoặc chọn phương án 1!');
    } else {
      playPositiveChime();
      setCompletedStages(4);
      setPhase('stage_done');
      speakText(option.resultSpeech);
      showToast(
        option.id === 'sustainable'
          ? 'Đã đóng cống ngăn mặn & kích hoạt bồn trữ nước ngọt!'
          : 'Đã đóng cống khẩn cấp – lưu ý hạn chế bơm nước ngầm lâu dài.'
      );
    }
  };

  const handleNextStage = () => {
    if (stageId >= 4) return;
    const nextId = (stageId + 1) as StageIndex;
    const nextStage = STAGES.find((s) => s.id === nextId)!;
    playWaterClick();
    setStageId(nextId);
    setPhase('ask');
    setGuidedStepIdx(0);
    flyToCamera(nextStage.cameraSpot);
    setMetrics((prev) => ({
      ...prev,
      riverSalinity: nextStage.targetRiverSalinity,
    }));
    pushHistorySample(nextStage.targetRiverSalinity, metrics.canalSalinity);
    speakText(nextStage.askText);
  };

  const handleFinishGame = () => {
    stopSpeechRef.current?.();
    playVictoryChord();
    setSummaryOpen(true);
  };

  const handleReplay = () => {
    stopBacHaiSpeech();
    setSummaryOpen(false);
    setHelpOpen(false);
    setSalinityOpen(false);
    setGeoOpen(false);
    setStageId(1);
    setCompletedStages(0);
    setPhase('ask');
    setGuidedStepIdx(0);
    setMetrics(INITIAL_METRICS);
    setHistory(BASE_HISTORY);
    setDockCollapsed(false);
    flyToCamera('dock');
    speakText(STAGES[0].askText);
  };

  const handleSimulateTide = (riverSalinity: number) => {
    playWaterClick();
    setMetrics((prev) => {
      const nextCanal = prev.gateClosed ? Math.max(0.6, prev.canalSalinity - 0.3) : riverSalinity;
      pushHistorySample(riverSalinity, nextCanal);
      return { ...prev, riverSalinity, canalSalinity: nextCanal };
    });
  };

  // Xác định danh sách nút trả lời theo phase hiện tại
  const activeChoices: QuickChoice[] = useMemo(() => {
    if (phase === 'ask') return currentStage.askChoices;
    if (phase === 'guided') {
      const isLast = guidedStepIdx >= currentStage.guidedSteps.length - 1;
      return [
        {
          id: 'guide-next',
          label: isLast ? 'Trả lời câu hỏi chốt' : 'Nghe bước tiếp theo',
          intent: 'correct',
        },
        {
          id: 'guide-replay',
          label: 'Nghe Bác Hai giảng lại',
          intent: 'unknown',
        },
      ];
    }
    if (phase === 'followup') return currentStage.followupChoices;
    return [];
  }, [phase, currentStage, guidedStepIdx]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#cce8f2]">
      {/* Thế giới 3D Cần Thơ toàn màn hình */}
      <MekongScene
        cameraSpot={cameraSpot}
        cameraRequestKey={cameraRequestKey}
        riverSalinity={metrics.riverSalinity}
        canalSalinity={metrics.canalSalinity}
        cropHealth={metrics.cropHealth}
        gateClosed={metrics.gateClosed}
        hasWaterStorage={metrics.hasWaterStorage}
        bacHaiSpeaking={voice.speaking}
        started={started}
        playerAppearance={playerAppearance}
        outerWaterCm={metrics.outerWaterCm}
        innerWaterCm={metrics.innerWaterCm}
        closedLong={metrics.closedStreakTicks >= 10}
        touchMoveRef={touchMoveRef}
        onSpotClick={handleSpotClick}
      />

      {/* Thanh HUD gọn nhẹ trên cùng */}
      <HudBar
        metrics={metrics}
        stageId={stageId}
        completedStages={completedStages}
        voiceEnabled={voice.enabled}
        onToggleVoice={() => {
          setVoice((prev) => {
            const next = !prev.enabled;
            if (!next) stopBacHaiSpeech();
            return { ...prev, enabled: next, speaking: false };
          });
        }}
        onOpenCustomize={() => setCustomOpen(true)}
        onOpenGeography={() => {
          flyToCamera('signpost');
          setGeoOpen(true);
        }}
        onOpenSalinity={() => {
          flyToCamera('station');
          setSalinityOpen(true);
        }}
        onReset={handleReplay}
      />

      {/* Bảng điều khiển mini cống giàn van (CHỈ hiện khi ở tab Cống Ngăn Mặn) */}
      <SluiceControlPanel
        visible={started && cameraSpot === 'sluice'}
        metrics={metrics}
        onSelectScenario={handleSelectScenario}
        onSetGateClosed={handleSetGateClosed}
      />

      {/* Vòng điều hướng cảm ứng gọn cho thiết bị màn hình nhỏ */}
      {started && !dockCollapsed && (
        <div
          className="pointer-events-auto fixed bottom-44 left-3 z-20 grid grid-cols-3 gap-1 md:hidden"
          aria-label="Điều hướng di chuyển"
        >
          <span />
          <button
            type="button"
            onPointerDown={() => {
              touchMoveRef.current.forward = 1;
            }}
            onPointerUp={() => {
              touchMoveRef.current.forward = 0;
            }}
            onPointerLeave={() => {
              touchMoveRef.current.forward = 0;
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/15 bg-[#fffdf8]/88 text-slate-700 shadow-sm active:bg-teal-700 active:text-white"
            aria-label="Đi tới"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <span />
          <button
            type="button"
            onPointerDown={() => {
              touchMoveRef.current.right = -1;
            }}
            onPointerUp={() => {
              touchMoveRef.current.right = 0;
            }}
            onPointerLeave={() => {
              touchMoveRef.current.right = 0;
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/15 bg-[#fffdf8]/88 text-slate-700 shadow-sm active:bg-teal-700 active:text-white"
            aria-label="Đi trái"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onPointerDown={() => {
              touchMoveRef.current.forward = -1;
            }}
            onPointerUp={() => {
              touchMoveRef.current.forward = 0;
            }}
            onPointerLeave={() => {
              touchMoveRef.current.forward = 0;
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/15 bg-[#fffdf8]/88 text-slate-700 shadow-sm active:bg-teal-700 active:text-white"
            aria-label="Đi lùi"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onPointerDown={() => {
              touchMoveRef.current.right = 1;
            }}
            onPointerUp={() => {
              touchMoveRef.current.right = 0;
            }}
            onPointerLeave={() => {
              touchMoveRef.current.right = 0;
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/15 bg-[#fffdf8]/88 text-slate-700 shadow-sm active:bg-teal-700 active:text-white"
            aria-label="Đi phải"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Thông báo thao tác nhanh (không che màn hình) */}
      {toast && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-slate-900/15 bg-slate-900/90 px-4 py-1.5 text-xs font-medium text-white shadow-md">
          {toast}
        </div>
      )}

      {/* Màn chào mở đầu */}
      {!started && (
        <WelcomeOverlay
          onStart={handleStart}
          onOpenGeography={() => setGeoOpen(true)}
        />
      )}

      {/* Hộp thoại Bác Hai & thanh điểm nhìn 3D ở cạnh dưới */}
      {started && (
        <DialogueBox
          stage={currentStage}
          phase={phase}
          displayText={typedText}
          choices={activeChoices}
          metrics={metrics}
          activeSpot={cameraSpot}
          voice={voice}
          collapsed={dockCollapsed}
          canShowHelpMatrix={stageId === 4}
          canAdvanceStage={phase === 'stage_done'}
          isFinalStage={stageId === 4}
          onToggleCollapse={() => setDockCollapsed((v) => !v)}
          onSelectCamera={(spot) => {
            playWaterClick();
            flyToCamera(spot);
          }}
          onChoice={handleChoice}
          onSubmitFreeText={handleSubmitFreeText}
          onRequestHint={() => {
            playGentleHintChime();
            speakText(currentStage.hintText);
          }}
          onReplaySpeech={() => speakText(fullText)}
          onToggleVoice={() => {
            setVoice((prev) => {
              const next = !prev.enabled;
              if (!next) stopBacHaiSpeech();
              return { ...prev, enabled: next, speaking: false };
            });
          }}
          onTestVoice={() =>
            speakText(
              'Chào con! Bác Hai đây, mùa nước mặn này mình cùng nhau giữ ngọt cho sông Hậu Cần Thơ nghen!',
              true
            )
          }
          onRateChange={(rate) => setVoice((prev) => ({ ...prev, rate }))}
          onToggleGate={handleToggleGate}
          onOpenHelpMatrix={() => setHelpOpen(true)}
          onOpenSalinity={() => setSalinityOpen(true)}
          onNextStage={handleNextStage}
          onFinishGame={handleFinishGame}
        />
      )}

      {/* Các bảng tương tác */}
      <HelpMatrixModal
        open={helpOpen}
        chosenId={metrics.chosenPlanId}
        onSelect={handleSelectHelpOption}
        onClose={() => setHelpOpen(false)}
      />

      <SalinityChartModal
        open={salinityOpen}
        metrics={metrics}
        history={history}
        onToggleGate={handleToggleGate}
        onSimulateTide={handleSimulateTide}
        onClose={() => setSalinityOpen(false)}
      />

      <GeographyModal open={geoOpen} onClose={() => setGeoOpen(false)} />

      <SummaryModal
        open={summaryOpen}
        metrics={metrics}
        onReplay={handleReplay}
        onClose={() => setSummaryOpen(false)}
      />

      <CharacterCustomModal
        open={customOpen}
        appearance={playerAppearance}
        onChange={setPlayerAppearance}
        onClose={() => setCustomOpen(false)}
      />
    </main>
  );
}
