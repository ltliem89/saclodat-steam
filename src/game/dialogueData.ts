// Dữ liệu kịch bản hội thoại phân nhánh 4 chặng của Bác Hai
// Nội dung bám sát địa lý Cần Thơ (trục sông Hậu & kênh rạch nội đồng)
// và liên hệ sông Mỹ Thanh (tuyến ven biển ĐBSCL lân cận) để tránh nhầm lẫn.

import type {
  CameraPreset,
  CameraSpotId,
  HelpOption,
  PlayerSpotPlacement,
  SluiceScenario,
  StageDefinition,
} from './types';

export const SLUICE_SCENARIOS: SluiceScenario[] = [
  {
    id: 'saline_high',
    label: 'Mặn xâm nhập cao',
    shortLabel: 'Mặn cao',
    description: 'Độ mặn ngoài sông Hậu vượt ngưỡng an toàn 0,5‰ và triều đang lên mạnh.',
    tidePhase: 'rising',
    riverSalinity: 2.8,
    outerWaterCm: 168,
    innerWaterCm: 122,
    expectedGateClosed: true,
    rightFeedback:
      'Đúng bài bản rồi con! Nước sông đang mặn 2,8‰ và triều lên, đóng kín cống là khóa mặn giữ an toàn cho vườn sầu riêng, bưởi phía trong.',
    wrongFeedback:
      'Coi chừng con ơi! Ngoài sông mặn vượt 0,5‰ mà con mở cống lúc triều lên là nước mặn tràn vô kênh, hại rễ vườn cây ăn trái đó!',
  },
  {
    id: 'fresh_intake',
    label: 'Tranh thủ lấy ngọt',
    shortLabel: 'Lấy ngọt',
    description: 'Nước ngoài sông Hậu ngọt dịu (< 0,5‰) khi triều xuống, rất tốt để tích nước.',
    tidePhase: 'falling',
    riverSalinity: 0.3,
    outerWaterCm: 128,
    innerWaterCm: 112,
    expectedGateClosed: false,
    rightFeedback:
      'Hay lắm con! Tranh thủ lúc độ mặn dưới 0,5‰ mở cửa cống đón nước ngọt vô kênh để hồi phục lượng nước dự trữ cho bà con tưới vườn.',
    wrongFeedback:
      'Tiếc quá con ơi! Lúc này nước ngoài sông ngọt mát dưới 0,5‰ mà đóng kín cống thì kênh nội đồng bị hụt nước ngọt và đọng tù đó!',
  },
  {
    id: 'heavy_rain',
    label: 'Mưa lớn / ngập vườn',
    shortLabel: 'Mưa ngập',
    description: 'Mưa lớn kéo dài làm mực nước trong kênh cao hơn ngoài sông, cần xổ phèn tiêu úng.',
    tidePhase: 'falling',
    riverSalinity: 0.2,
    outerWaterCm: 118,
    innerWaterCm: 176,
    expectedGateClosed: false,
    rightFeedback:
      'Chuẩn xác quá! Mực nước trong kênh cao hơn ngoài sông lại có mưa ngọt, mở cống giúp thoát nước nhanh, chống ngập úng và xổ phèn cho vườn cây.',
    wrongFeedback:
      'Cẩn thận nghen con! Mưa lớn mà đóng kín cống là nước trong vườn không thoát kịp, dễ ngập rễ cây ăn trái và ứ phèn đó!',
  },
  {
    id: 'king_tide',
    label: 'Đỉnh triều cường',
    shortLabel: 'Triều cường',
    description: 'Triều cường ngoài sông Hậu dâng sát mép tường cánh và vạch đỏ thước đo mực nước.',
    tidePhase: 'rising',
    riverSalinity: 1.9,
    outerWaterCm: 205,
    innerWaterCm: 128,
    expectedGateClosed: true,
    rightFeedback:
      'Rất kịp thời con ơi! Đỉnh triều cường dâng cao sát mép tường cánh, đóng chặt cống là chặn nước tràn ngập cả vùng vườn nội đồng.',
    wrongFeedback:
      'Nguy hiểm lắm con! Triều cường đang dâng cao gần tràn tường cánh mà mở cống là nước sông ập vô gây ngập vườn ngay!',
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Toàn cảnh Cần Thơ',
    shortLabel: 'Toàn cảnh',
    position: [15.5, 11.2, 16.5],
    target: [-0.5, 1.8, -1.5],
  },
  {
    id: 'dock',
    label: 'Bến Sông Hậu',
    shortLabel: 'Bến Sông Hậu',
    position: [-11.0, 8.6, 16.0],
    target: [-2.2, 1.75, 2.0],
  },
  {
    id: 'sluice',
    label: 'Cống Ngăn Mặn',
    shortLabel: 'Cống Ngăn Mặn',
    position: [-10.2, 8.2, 15.2],
    target: [-0.8, 2.4, 2.2],
  },
  {
    id: 'orchard',
    label: 'Vườn Cây & Ruộng Lúa',
    shortLabel: 'Vườn & Ruộng',
    position: [-13.5, 9.2, -5.0],
    target: [-2.0, 1.4, -14.5],
  },
  {
    id: 'station',
    label: 'Trạm Đo Độ Mặn',
    shortLabel: 'Trạm Đo',
    position: [11.5, 6.2, 5.2],
    target: [4.6, 1.8, -2.5],
  },
  {
    id: 'signpost',
    label: 'Biển Chỉ Dẫn Địa Lý',
    shortLabel: 'Địa lý',
    position: [-14.2, 5.8, 10.6],
    target: [-9.8, 1.8, 2.4],
  },
];

// Vị trí nhân vật người chơi ("Con") tương ứng từng địa điểm (tuân thủ FOV 50–55°, zoom 9.2–23.5 & góc nhìn mở rộng sông)
export const PLAYER_SPOT_PLACEMENTS: Record<CameraSpotId, PlayerSpotPlacement> = {
  // Toàn cảnh: người chơi đứng ở bãi cỏ bờ đông nhìn trọn sông Hậu, cống ngăn mặn, Bác Hai & nhà vườn
  overview: {
    id: 'overview',
    position: [6.8, 0.9, 2.8],
    rotationY: -1.78, // Nhìn về phía cống & bến Bác Hai
    camDistance: 13.5,
    camHeight: 8.2,
    targetYOffset: 1.5,
    sideOffset: 0.0,
  },
  // Bến Sông Hậu: đứng đối diện trò chuyện cùng Bác Hai trên bến gỗ (góc trung cảnh rộng sông mới, thấy bến, cống, biển chỉ dẫn & 2 nhà vườn)
  dock: {
    id: 'dock',
    position: [-6.65, 0.61, 6.95],
    rotationY: 2.34, // Hướng về Bác Hai (-5.2, 0.61, 5.4)
    camDistance: 11.2,
    camHeight: 7.4,
    targetYOffset: 1.6,
    sideOffset: -0.25,
  },
  // Cống Ngăn Mặn: đứng trên bờ đất phía trước bên trái (trước tủ điện & cột cảm biến), nhìn chéo 3/4 lên tháp giàn van cao
  sluice: {
    id: 'sluice',
    position: [-6.15, 0.9, 3.52],
    rotationY: 1.88, // Quay góc 3/4 hướng lên cửa van thép & thước đo nước đỏ-trắng
    camDistance: 13.0,
    camHeight: 5.8,
    targetYOffset: 1.8,
    sideOffset: -0.35,
  },
  // Vườn Cây & Ruộng Lúa: đứng trên bờ kênh cạnh cầu nhìn về vườn bưởi & đồng lúa
  orchard: {
    id: 'orchard',
    position: [-4.8, 0.9, -11.5],
    rotationY: -2.35, // Hướng về vườn cây ăn trái bên tây
    camDistance: 9.2,
    camHeight: 5.8,
    targetYOffset: 1.2,
    sideOffset: -0.2,
  },
  // Trạm Đo Độ Mặn: đứng trên bãi cỏ đông nhìn thẳng màn hình & cột đèn 3 màu
  station: {
    id: 'station',
    position: [4.8, 0.9, 0.4],
    rotationY: 3.0, // Hướng về trạm đo (5.2, 0.9, -2.5)
    camDistance: 8.0,
    camHeight: 5.0,
    targetYOffset: 1.1,
    sideOffset: -0.22,
  },
  // Biển Chỉ Dẫn Địa Lý: đứng cạnh bảng Sông Hậu – Cần Thơ / Sông Mỹ Thanh
  signpost: {
    id: 'signpost',
    position: [-9.2, 0.9, 4.0],
    rotationY: -2.4, // Hướng về biển thông tin (-10.6, 0.9, 2.5)
    camDistance: 8.0,
    camHeight: 4.9,
    targetYOffset: 1.05,
    sideOffset: -0.2,
  },
};

// Chuẩn hóa tiếng Việt không dấu để so khớp từ khóa linh hoạt
export function normalizeVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchUserAnswer(
  rawText: string,
  stage: StageDefinition,
  isFollowup: boolean
): 'correct' | 'partial' | 'unknown' | 'wrong' {
  const text = normalizeVietnamese(rawText);
  if (!text) return 'unknown';

  const unknownPhrases = isFollowup
    ? stage.unknownKeywords
    : [...stage.unknownKeywords, 'chua biet', 'khong biet', 'ko biet', 'k biet', 'bi', 'chi giup', 'giup'];
  if (unknownPhrases.some((kw) => text.includes(normalizeVietnamese(kw)))) {
    return 'unknown';
  }

  if (isFollowup) {
    const ok = stage.followupKeywords.some((kw) => text.includes(normalizeVietnamese(kw)));
    return ok ? 'correct' : 'wrong';
  }

  const correctHits = stage.correctKeywords.filter((kw) =>
    text.includes(normalizeVietnamese(kw))
  ).length;
  if (correctHits >= 2 || (text.length <= 28 && correctHits >= 1)) {
    return 'correct';
  }

  const partialHits = stage.partialKeywords.filter((kw) =>
    text.includes(normalizeVietnamese(kw))
  ).length;
  if (correctHits === 1 || partialHits >= 1) {
    return 'partial';
  }

  return 'wrong';
}

export const STAGES: StageDefinition[] = [
  {
    id: 1,
    title: 'Chặng 1: Khái niệm',
    subtitle: 'Xâm nhập mặn là gì?',
    cameraSpot: 'dock',
    guidedCameraSpot: 'overview',
    targetRiverSalinity: 1.8,
    askText:
      'Mùa này vùng mình lại bị xâm nhập mặn rồi. Con biết xâm nhập mặn là như thế nào không con?',
    askChoices: [
      { id: 's1-clear', label: 'Con biết rõ', intent: 'correct' },
      { id: 's1-some', label: 'Con nghe loáng thoáng', intent: 'partial' },
      { id: 's1-none', label: 'Con chưa biết', intent: 'unknown' },
    ],
    correctKeywords: [
      'nuoc bien',
      'nuoc man',
      'day vao',
      'di sau',
      'song',
      'kenh rach',
      'thay the nuoc ngot',
      'chay nguoc',
      'do man',
      'ngot thanh man',
    ],
    partialKeywords: ['man', 'bien', 'nuoc', 'song hau', 'mua kho', 'trieu cuong'],
    unknownKeywords: ['khong biet', 'chua biet', 'chua nghe', 'quen roi', 'chi gium', 'giai thich'],
    correctPraise:
      'Giỏi quá con ơi! Xâm nhập mặn là khi nước mặn từ biển đẩy ngược vào sông, len lỏi vô kênh rạch nội đồng, làm nước ngọt bị nhiễm mặn. Ở Cần Thơ mình, nước mặn đi chủ yếu theo trục sông Hậu rồi vào mạng lưới kênh rạch nhánh đó con.',
    partialPraise:
      'Con nắm được ý chính rồi đó! Bác Hai nói thêm cho trọn vẹn nghen: xâm nhập mặn xảy ra khi nước mặn từ biển lấn sâu vào sông và kênh rạch, thay thế dần nước ngọt. Riêng Cần Thơ nằm sâu hơn vùng ven biển nên chịu tác động chính qua sông Hậu.',
    guidedSteps: [
      'Đừng ngại nghen con, Bác Hai chỉ ngay trên mô hình cho dễ hình dung nè!',
      '1) Ngoài biển có nước mặn nồng độ cao. Khi nước ngọt từ thượng nguồn sông Mê Kông đổ về yếu đi, nước mặn sẽ đẩy ngược từ hạ lưu lên.',
      '2) Con nhìn các mũi tên màu trắng-xanh đang trôi từ sông Hậu vào rạch nhánh kìa: đó chính là dòng nước mặn đang len lỏi vô đồng ruộng và vườn cây!',
      '3) Lưu ý địa lý nghen: Cần Thơ chịu tác động chính qua sông Hậu và kênh rạch nội đồng, còn sông Mỹ Thanh là tuyến sông ven biển tiêu biểu của vùng ĐBSCL lân cận để mình dễ so sánh, chứ không chảy trực tiếp qua Cần Thơ.',
    ],
    hintText:
      'Gợi ý nhỏ: Xâm nhập mặn là hiện tượng nước từ đâu đẩy ngược vào sông và kênh rạch nước ngọt?',
    followupText:
      'Nói gọn lại để Bác Hai chắc con nhớ nè: xâm nhập mặn là khi nước gì đẩy sâu vào sông và kênh rạch nước ngọt?',
    followupChoices: [
      { id: 's1-f1', label: 'Nước mặn từ biển đẩy vào sông, kênh rạch', intent: 'correct' },
      { id: 's1-f2', label: 'Nước mưa ngọt dâng cao trên ruộng', intent: 'wrong' },
    ],
    followupKeywords: ['nuoc man', 'bien', 'man', 'trieu cuong', 'ha luu'],
    followupPraise:
      'Đúng chóc rồi con! Nhớ kỹ hình ảnh dòng chảy từ sông Hậu vào kênh rạch là con hiểu rõ bản chất ngay.',
    followupRetry:
      'Gần đúng rồi con! Con nhớ lại mấy mũi tên từ hạ lưu đẩy vào rạch: đó là nước mặn từ biển lấn vô dòng sông ngọt nghen.',
  },
  {
    id: 2,
    title: 'Chặng 2: Nguyên nhân',
    subtitle: 'Vì sao mặn vào sâu?',
    cameraSpot: 'station',
    guidedCameraSpot: 'station',
    targetRiverSalinity: 3.1,
    askText:
      'Giờ con nhìn trạm đo độ mặn đang nhảy lên mức cảnh báo kìa! Theo con, vì sao mùa khô năm nay nước mặn lại vào sâu trong sông Hậu tới vậy?',
    askChoices: [
      { id: 's2-clear', label: 'Nước thượng nguồn yếu + hạn hán, triều cường', intent: 'correct' },
      { id: 's2-some', label: 'Do trời nắng nóng kéo dài', intent: 'partial' },
      { id: 's2-none', label: 'Con chưa rõ nguyên nhân', intent: 'unknown' },
    ],
    correctKeywords: [
      'mua kho',
      'han han',
      'el nino',
      'thuong nguon',
      'nuoc bien dang',
      'trieu cuong',
      'thuy dien',
      'khai thac cat',
      'bien doi khi hau',
      'it mua',
    ],
    partialKeywords: ['nang', 'nong', 'kho', 'mua', 'trieu', 'bien', 'luong nuoc'],
    unknownKeywords: ['khong biet', 'chua ro', 'chua biet', 'sao vay', 'tai sao'],
    correctPraise:
      'Quá chuẩn luôn con! Có cả nguyên nhân tự nhiên lẫn con người: mùa khô ít mưa, El Niño (hiện tượng nóng hạn, ít mưa kéo dài bất thường) làm nước ngọt từ thượng nguồn sông Mê Kông đổ về ít, kết hợp triều cường dâng và nước biển dâng. Ngoài ra, đập thủy điện phía trên và khai thác cát làm hạ thấp lòng sông cũng khiến mặn tiến sâu hơn.',
    partialPraise:
      'Con nói đúng một phần quan trọng rồi! Nắng nóng mùa khô làm bốc hơi nhiều và ít nước ngọt. Cộng thêm triều cường, nước biển dâng, và việc thượng nguồn giảm lượng nước đổ về nên nước mặn có cơ hội lấn sâu qua sông Hậu đó con.',
    guidedSteps: [
      'Con nhìn đèn báo màu vàng ở Trạm Đo Độ Mặn kìa — mức 1 đến 3‰ là báo hiệu nguy cơ đang tăng!',
      '1) Nguyên nhân tự nhiên: Mùa khô ít mưa — nhất là năm El Niño (thời tiết nóng bất thường, mưa ít và hạn kéo dài) — làm nước ngọt từ thượng nguồn đổ về sông Hậu yếu hẳn, để triều cường đẩy nước mặn vào sâu.',
      '2) Tác động dài hạn & con người: Biến đổi khí hậu làm nước biển dâng cao hơn, còn xây đập giữ nước ở thượng nguồn hay hút cát lòng sông làm lòng sông sâu hơn, mặn dễ len vào đất liền.',
    ],
    hintText:
      'Gợi ý: Nghĩ tới "cuộc kéo co" giữa nước ngọt từ thượng nguồn đổ về và triều cường từ biển đẩy lên!',
    followupText:
      'Chốt nhanh nghen con: khi mùa khô làm nước ngọt thượng nguồn yếu đi thì yếu tố nào đẩy nước mặn vào sâu nhất?',
    followupChoices: [
      { id: 's2-f1', label: 'Triều cường và nước biển dâng', intent: 'correct' },
      { id: 's2-f2', label: 'Mưa lớn kéo dài suốt mùa khô', intent: 'wrong' },
    ],
    followupKeywords: ['trieu cuong', 'nuoc bien', 'bien dang', 'han han', 'el nino', 'thuy dien', 'cat'],
    followupPraise:
      'Hay lắm con! Hiểu đúng nguyên nhân thì mình mới canh đúng con nước để đóng cống ngăn mặn kịp thời.',
    followupRetry:
      'Thử nghĩ lại chút nha con: phía biển có lực đẩy nước dâng vào sông theo con nước hằng ngày — chính là triều cường và nước biển dâng đó!',
  },
  {
    id: 3,
    title: 'Chặng 3: Tác động',
    subtitle: 'Ảnh hưởng tới đời sống & cây trồng',
    cameraSpot: 'orchard',
    guidedCameraSpot: 'orchard',
    targetRiverSalinity: 3.9,
    askText:
      'Nếu mình để nước mặn chảy tự do vô kênh rạch nội đồng, theo con vườn cây ăn trái, ruộng lúa và bà con ở Cần Thơ sẽ gặp chuyện gì?',
    askChoices: [
      { id: 's3-clear', label: 'Cây héo, lúa lép, thiếu nước ngọt sinh hoạt', intent: 'correct' },
      { id: 's3-some', label: 'Cây trồng chắc sẽ khó lớn', intent: 'partial' },
      { id: 's3-none', label: 'Con chưa hình dung ra', intent: 'unknown' },
    ],
    correctKeywords: [
      'heo',
      'chet cay',
      'vang la',
      'giam nang suat',
      'mat mua',
      'thieu nuoc ngot',
      'sinh hoat',
      'sau rieng',
      'buoi',
      'lua',
      'dat nhiem man',
      'ca chet',
      'thuy san',
    ],
    partialKeywords: ['cay', 'lua', 'nuoc uong', 'nong dan', 'thiet hai', 'anh huong'],
    unknownKeywords: ['khong biet', 'chua biet', 'chua hinh dung', 'sao ha bac'],
    correctPraise:
      'Con hiểu thực tế ghê! Ở Cần Thơ có nhiều vườn sầu riêng, bưởi, cam sành rất nhạy cảm với mặn (chỉ trên 1‰ đã có thể cháy lá, rụng trái). Ruộng lúa bị nghẹt rễ, lép hạt; nước ngọt sinh hoạt khan hiếm; cá đồng cũng bị sốc mặn và đất canh tác khó phục hồi.',
    partialPraise:
      'Đúng rồi con, cây trồng là nạn nhân đầu tiên! Nói cụ thể hơn: nước mặn làm rễ cây ăn trái (sầu riêng, bưởi...) không hút được nước, lá ngả vàng rụng dần, lúa giảm năng suất. Bà con còn thiếu nước ngọt để nấu ăn, tưới tiêu và ảnh hưởng cả sinh kế.',
    guidedSteps: [
      'Con nhìn sang khu Vườn Cây & Ruộng Lúa bên bờ rạch kìa: màu lá bắt đầu úa vàng khi độ mặn chạm ngưỡng nguy hiểm gần 4‰!',
      '1) Nông nghiệp: Cây ăn trái đặc sản như sầu riêng, bưởi, cam bị cháy rìa lá, rụng bông, năng suất lúa giảm mạnh hoặc mất trắng.',
      '2) Đời sống & môi trường: Nước kênh không dùng sinh hoạt được, bà con phải mua nước ngọt tốn kém; hệ sinh thái cá nước ngọt và vi sinh vật đất bị xáo trộn.',
    ],
    hintText:
      'Gợi ý: Hầu hết cây ăn trái và lúa vùng ngọt không chịu nổi nước mặn trên 2‰ — chúng sẽ bị sao nếu tưới phải nước mặn?',
    followupText:
      'Con kiểm tra lại nha: khi nước kênh lên tới gần 4‰, mình có nên bơm thẳng vào vườn cây ăn trái và ruộng lúa đang trổ không?',
    followupChoices: [
      { id: 's3-f1', label: 'Tuyệt đối không, phải đóng cống và giữ nước ngọt', intent: 'correct' },
      { id: 's3-f2', label: 'Cứ bơm bình thường vì nước nào cũng là nước', intent: 'wrong' },
    ],
    followupKeywords: ['khong', 'tuyet doi khong', 'dong cong', 'ngan man', 'hai cay', 'chay la', 'chet'],
    followupPraise:
      'Chuẩn xác luôn! Nhìn màu lúa xanh lại khi giữ được độ mặn thấp là mừng muốn xỉu luôn ha con.',
    followupRetry:
      'Cẩn thận nghen con! Nước 4‰ mặn gấp bốn lần ngưỡng chịu đựng của cây ăn trái nhạy cảm, bơm vào là cây cháy lá liền đó.',
  },
  {
    id: 4,
    title: 'Chặng 4: Ứng phó bền vững',
    subtitle: 'Tình huống thực tế ở cửa rạch',
    cameraSpot: 'sluice',
    guidedCameraSpot: 'sluice',
    targetRiverSalinity: 4.4,
    askText:
      'Cảnh báo đỏ rồi con ơi! Nước ngoài sông Hậu vừa vọt lên 4.4‰, vườn cây ăn trái đang cần tưới và bà con thiếu nước ngọt sinh hoạt. Con sẽ chọn cách xử lý nào? (Con cũng có thể bấm thẳng vào Cống Ngăn Mặn 3D để hạ cửa cống ngay!)',
    askChoices: [
      { id: 's4-plan', label: 'Mở Bảng Trợ Giúp xem 3 phương án', intent: 'help_matrix' },
      { id: 's4-gate', label: 'Đóng cống + trữ nước ngọt + tưới tiết kiệm', intent: 'correct' },
      { id: 's4-none', label: 'Cháu chưa biết cách làm', intent: 'unknown' },
    ],
    correctKeywords: [
      'dong cong',
      'tru nuoc',
      'tiet kiem',
      'phu sa',
      'be chua',
      'ao',
      'chuyen doi',
      'giong chiu man',
      'canh bao',
      'do do man',
      'che phu',
    ],
    partialKeywords: ['dong', 'ngan', 'tuoi', 'nuoc ngot', 'giu nuoc', 'thong bao'],
    unknownKeywords: ['chua biet', 'khong biet', 'bi roi', 'giup', 'cach lam', 'phuong an'],
    correctPraise:
      'Xuất sắc quá con ơi! Giải pháp bền vững nhất là kết hợp: đóng kín cống ngăn mặn đúng thời điểm đỉnh triều, sử dụng nguồn nước ngọt đã trữ sẵn trong ao/bồn chứa, tưới nhỏ giọt tiết kiệm và giữ lớp cỏ/rơm che phủ ẩm cho đất. Đừng quên bấm vào Bảng Trợ Giúp nếu con muốn so sánh thêm 3 phương án nghen!',
    partialPraise:
      'Con đi đúng hướng rồi đó! Đóng cống kịp thời là bước cấp bách, nhưng con mở thêm Bảng Trợ Giúp của Bác Hai để so sánh cả về ưu/nhược điểm và tính bền vững lâu dài trước khi chốt phương án nha.',
    guidedSteps: [
      'Bình tĩnh xử lý từng bước nha con, đây là lúc cả xóm trông cậy vô mình đó!',
      '1) Việc khẩn cấp trước mắt: Bấm vào Cống Ngăn Mặn 3D (hoặc nút trong Bảng Trợ Giúp) để kéo cửa cống xuống ngăn nước 4.4‰ tràn vào kênh.',
      '2) Dài hạn & bền vững: Mình phải cân bằng giữa bảo vệ vườn cây, đủ nước sinh hoạt cho dân và giữ môi trường đất/nước khỏe mạnh. Con bấm nút "Mở Bảng Trợ Giúp" bên dưới để soi kỹ 3 phương án nghen!',
    ],
    hintText:
      'Mở Bảng Trợ Giúp của Bác Hai để so sánh ưu/nhược điểm và chọn phương án xanh, bền vững nhất!',
    followupText:
      'Trước khi kết thúc hành trình, con chốt nhanh nhé: để vừa cứu vườn cây vừa giữ môi trường lâu dài, mình nên chọn cách nào?',
    followupChoices: [
      { id: 's4-f1', label: 'Đóng cống theo lịch đo mặn, trữ nước ngọt & tưới tiết kiệm', intent: 'correct' },
      { id: 's4-f2', label: 'Khoan giếng sâu liên tục bất chấp sụt lún', intent: 'wrong' },
    ],
    followupKeywords: ['dong cong', 'tru nuoc', 'tiet kiem', 'ben vung', 'do man', 'canh bao', 'phuong an 1'],
    followupPraise:
      'Quá tuyệt vời! Cần Thơ và cả vùng Đồng bằng sông Cửu Long luôn cần những bạn trẻ hiểu khoa học và sống thuận tự nhiên như con vậy đó.',
    followupRetry:
      'Con cân nhắc thêm nha: khai thác nước ngầm quá mức dễ gây sụt lún đất về lâu dài. Kết hợp đóng cống theo số đo mặn, trữ nước ngọt và tưới tiết kiệm mới bền vững!',
  },
];

// Bảng Trợ Giúp của Bác Hai ở chặng 4: 3 phương án so sánh ưu/nhược điểm & tính bền vững
export const HELP_OPTIONS: HelpOption[] = [
  {
    id: 'sustainable',
    title: 'Phương án 1: Đóng cống thông minh + Trữ nước ngọt + Tưới tiết kiệm',
    summary:
      'Theo dõi trạm đo độ mặn để hạ cửa cống ngăn nước 4.4‰, dùng nước đã tích trữ trong bồn/mương kín để tưới nhỏ giọt và giữ ẩm bằng rơm rạ.',
    pros: [
      'Bảo vệ an toàn vườn sầu riêng, bưởi và ruộng lúa trước đỉnh mặn.',
      'Giữ độ ẩm cho đất, giảm bốc hơi và không gây sụt lún nền đất.',
      'Chủ động nguồn nước ngọt sinh hoạt an toàn cho bà con.',
    ],
    cons: [
      'Cần đầu tư ban đầu cho bồn/ao trữ nước và hệ thống ống tưới tiết kiệm.',
      'Cần người trực theo dõi trạm đo và vận hành cống đúng giờ triều.',
    ],
    sustainability: 'Rất bền vững — thuận tự nhiên, tiết kiệm nước và bảo vệ hệ sinh thái đất ngọt.',
    sustainabilityLevel: 'Cao',
    cropDelta: 18,
    trustDelta: 16,
    scoreDelta: 22,
    greenScore: 95,
    triggersWaterStorage: true,
    shouldCloseGate: true,
    resultSpeech:
      'Quyết định quá sáng suốt con ơi! Bác Hai cùng bà con vừa đóng kín cống ngăn mặn, vừa mở van bồn trữ nước ngọt tưới tiết kiệm cho vườn cây. Cây trái xanh mướt trở lại mà môi trường đất vẫn khỏe khoắn dài lâu!',
  },
  {
    id: 'partial',
    title: 'Phương án 2: Đóng cống khẩn cấp nhưng khoan thêm giếng ngầm lấy nước',
    summary:
      'Hạ cửa cống chặn mặn kịp thời, đồng thời bơm nước ngầm lên tưới tràn cho vườn cây ăn trái và sinh hoạt.',
    pros: [
      'Giải quyết nhanh nhu cầu nước ngọt ngay trước mắt.',
      'Vườn cây tránh được sốc mặn trong ngắn hạn.',
    ],
    cons: [
      'Khai thác nước ngầm quá mức làm hạ mực nước ngầm và gia tăng sụt lún đất.',
      'Chi phí điện bơm cao và không khuyến khích lâu dài ở ĐBSCL.',
    ],
    sustainability: 'Trung bình — cứu được mùa vụ này nhưng tiềm ẩn rủi ro địa chất về sau.',
    sustainabilityLevel: 'Trung bình',
    cropDelta: 8,
    trustDelta: 4,
    scoreDelta: 12,
    greenScore: 60,
    triggersWaterStorage: false,
    shouldCloseGate: true,
    resultSpeech:
      'Cách này giúp vườn cây vượt qua đợt mặn trước mắt vì con đã đóng cống kịp thời. Tuy nhiên Bác Hai nhắc nhỏ: mình hạn chế khoan bơm nước ngầm liên tục để tránh sụt lún đất Cần Thơ về lâu dài nghen!',
  },
  {
    id: 'unsustainable',
    title: 'Phương án 3: Mở cống bơm đại nước kênh 4.4‰ tưới nhanh cho đỡ tốn',
    summary:
      'Không đóng cống và không trữ nước, cứ bơm nước kênh đang nhiễm mặn vào thẳng mương vườn để tránh cây khô đất.',
    pros: [
      'Không tốn công trực cống hay chi phí xây bồn trữ nước ngay lúc đó.',
    ],
    cons: [
      'Nước 4.4‰ làm cháy lá, rụng trái hàng loạt và chết rễ cây ăn trái nhạy cảm.',
      'Muối tích tụ lâu ngày làm thoái hóa, nhiễm mặn đất trồng.',
      'Bà con mất mùa, giảm sút niềm tin và thiếu nước sạch trầm trọng.',
    ],
    sustainability: 'Kém bền vững — gây thiệt hại kép cho cả kinh tế lẫn đất đai địa phương.',
    sustainabilityLevel: 'Thấp',
    cropDelta: -22,
    trustDelta: -18,
    scoreDelta: 4,
    greenScore: 22,
    triggersWaterStorage: false,
    shouldCloseGate: false,
    resultSpeech:
      'Ui da, con thấy đó: mới bơm thử nước 4.4‰ vô là lá lúa ngả vàng, cây ăn trái héo rũ liền. Không sao đâu, sai để hiểu sâu hơn! Con bấm vào Cống Ngăn Mặn 3D đóng lại hoặc chọn phương án 1 ở Bảng Trợ Giúp để cứu vườn nha.',
  },
];

export const GEOGRAPHY_FACTS = {
  canTho: {
    title: 'Cần Thơ & Trục Sông Hậu',
    points: [
      'Cần Thơ nằm ở vùng trung tâm Đồng bằng sông Cửu Long, không giáp biển trực tiếp.',
      'Tuy nhiên, xâm nhập mặn vẫn ảnh hưởng qua trục sông Hậu (một trong hai nhánh lớn của sông Mê Kông đổ ra biển Đông) và len vào hệ thống kênh rạch nhánh nội đồng.',
      'Khi mùa khô kéo dài và triều cường lên cao, ranh mặn 1‰–4‰ có thể tiến sâu vào khu vực phía hạ lưu giáp ranh Cần Thơ – Hậu Giang – Sóc Trăng.',
    ],
  },
  myThanh: {
    title: 'Liên hệ tham chiếu: Sông Mỹ Thanh',
    points: [
      'Sông Mỹ Thanh là tuyến sông ven biển tiêu biểu thuộc tỉnh Sóc Trăng (khu vực lân cận phía đông nam Cần Thơ), chịu tác động trực tiếp và sớm hơn từ thủy triều biển Đông.',
      'Việc phân biệt rõ Cần Thơ (sông Hậu – kênh rạch nội đồng) với sông Mỹ Thanh (cửa sông ven biển) giúp học sinh không nhầm lẫn vị trí địa lý khi học về xâm nhập mặn ĐBSCL.',
    ],
  },
};
