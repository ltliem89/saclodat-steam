// Các định nghĩa kiểu dữ liệu cho game Mùa Nước Mặn 3D – Hành Trình Giữ Đất Cần Thơ

export type CameraSpotId =
  | 'overview'
  | 'dock'
  | 'sluice'
  | 'orchard'
  | 'station'
  | 'signpost';

export interface CameraPreset {
  id: CameraSpotId;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface PlayerAppearance {
  hairStyle: 'short' | 'ponytail';
  hatType: 'non_la' | 'tai_beo' | 'none';
  shirtColor: string;
  pantsColor: string;
}

export interface PlayerSpotPlacement {
  id: CameraSpotId;
  position: [number, number, number]; // Vị trí đứng của nhân vật người chơi
  rotationY: number;                  // Hướng nhìn của nhân vật (radian, +Z là 0)
  camDistance: number;                // Khoảng cách camera sau lưng nhân vật
  camHeight: number;                  // Chiều cao camera so với mặt đất nhân vật
  targetYOffset: number;              // Nâng target trục Y để toàn thân nhân vật nằm phía trên hộp thoại
  sideOffset: number;                 // Lệch nhẹ trái/phải để nhân vật đứng đẹp ở vùng thấp-giữa
}

export type StageIndex = 1 | 2 | 3 | 4;

export type DialoguePhase =
  | 'ask'          // Bác Hai đặt câu hỏi kiểm tra hiểu biết
  | 'guided'       // Chế độ hướng dẫn từng bước (khi chưa biết / trả lời sai)
  | 'followup'     // Câu hỏi chốt ngắn sau khi hướng dẫn
  | 'feedback_ok'  // Phản hồi khen ngợi + giải thích bổ sung thực tế địa phương
  | 'stage_done';  // Hoàn tất chặng, sẵn sàng qua chặng tiếp theo

export interface QuickChoice {
  id: string;
  label: string;
  intent: 'correct' | 'partial' | 'unknown' | 'wrong' | 'help_matrix';
  replyHint?: string;
}

export interface HelpOption {
  id: 'sustainable' | 'partial' | 'unsustainable';
  title: string;
  summary: string;
  pros: string[];
  cons: string[];
  sustainability: string;
  sustainabilityLevel: 'Cao' | 'Trung bình' | 'Thấp';
  cropDelta: number;
  trustDelta: number;
  scoreDelta: number;
  greenScore: number;
  resultSpeech: string;
  triggersWaterStorage?: boolean;
  shouldCloseGate?: boolean;
}

export interface StageDefinition {
  id: StageIndex;
  title: string;
  subtitle: string;
  cameraSpot: CameraSpotId;
  guidedCameraSpot: CameraSpotId;
  askText: string;
  askChoices: QuickChoice[];
  correctKeywords: string[];
  partialKeywords: string[];
  unknownKeywords: string[];
  correctPraise: string;
  partialPraise: string;
  guidedSteps: string[];
  hintText: string;
  followupText: string;
  followupChoices: QuickChoice[];
  followupKeywords: string[];
  followupPraise: string;
  followupRetry: string;
  targetRiverSalinity: number; // Độ mặn sông Hậu ở chặng này (‰)
}

export type TidePhase = 'rising' | 'falling';

export type SluiceScenarioId = 'saline_high' | 'fresh_intake' | 'heavy_rain' | 'king_tide';

export interface SluiceScenario {
  id: SluiceScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  tidePhase: TidePhase;
  riverSalinity: number;
  outerWaterCm: number;
  innerWaterCm: number;
  expectedGateClosed: boolean;
  rightFeedback: string;
  wrongFeedback: string;
}

export interface OperationLogEntry {
  id: number;
  scenarioLabel: string;
  action: 'close' | 'open';
  salinity: number;
  correct: boolean;
  note: string;
}

export interface GameMetrics {
  riverSalinity: number;     // Độ mặn ngoài trục sông Hậu (‰)
  canalSalinity: number;     // Độ mặn thực tế trong kênh nội đồng (‰)
  cropHealth: number;        // % bảo vệ vườn cây / ruộng lúa (0–100)
  villagerTrust: number;     // Độ tin cậy dân làng (0–100)
  knowledgeScore: number;    // Điểm hiểu biết (0–100)
  greenScore: number;        // Điểm bền vững / yếu tố xanh (0–100)
  gateClosed: boolean;       // Trạng thái cửa cống ngăn mặn (true = đóng ngăn mặn)
  hasWaterStorage: boolean;  // Người chơi đã chọn phương án trữ nước ngọt bền vững chưa
  toggledGateCount: number;
  usedHelpMatrix: boolean;
  chosenPlanId: HelpOption['id'] | null;
  // Trạng thái vận hành thực tế cống ngăn mặn
  tidePhase: TidePhase;
  outerWaterCm: number;
  innerWaterCm: number;
  freshwaterReserve: number; // % nước ngọt dự trữ trong kênh nội đồng (0–100)
  closedStreakTicks: number; // Thời gian/lượt đóng cống liên tục (sinh lục bình & kẹt ghe)
  activeScenarioId: SluiceScenarioId;
  operationLog: OperationLogEntry[];
}

export interface VoiceSettings {
  enabled: boolean;
  rate: number;              // 0.75 - 1.35
  pitch: number;             // 0.85 mặc định (trầm ấm)
  hasViVoice: boolean;
  voiceName: string;
  speaking: boolean;
  fallbackNotice: string | null;
}

export interface SalinityHistoryPoint {
  hourLabel: string;
  river: number;
  canal: number;
}
