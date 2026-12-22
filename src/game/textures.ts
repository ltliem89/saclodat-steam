// Bộ sinh texture thủ tục (CanvasTexture) – Không phụ thuộc file ảnh bên ngoài (zero 404)
// Toàn bộ texture màu đều đặt SRGBColorSpace và maxAnisotropy để sắc nét ở góc nhìn nghiêng.

import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

// Bầu trời nhiệt đới Cần Thơ dịu sáng (chuyển sắc chân trời -> đỉnh trời)
export function createSkyGradientTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#4f9fd6');
  grad.addColorStop(0.32, '#84c5e8');
  grad.addColorStop(0.56, '#cbe9f4');
  grad.addColorStop(0.76, '#eef4e8');
  grad.addColorStop(1.0, '#d8e8dc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Vầng nắng ấm dịu
  const sunGrad = ctx.createRadialGradient(380, 150, 8, 380, 150, 150);
  sunGrad.addColorStop(0, 'rgba(255, 249, 214, 0.85)');
  sunGrad.addColorStop(0.35, 'rgba(255, 241, 185, 0.3)');
  sunGrad.addColorStop(1, 'rgba(255, 241, 185, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, 512, 512);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

// Ván gỗ bến nước
export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 256, 256);

  const planks = 6;
  const plankH = 256 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = (i % 3) * 8 - 8;
    ctx.fillStyle = `rgb(${139 + shade}, ${94 + shade}, ${60 + shade})`;
    ctx.fillRect(0, i * plankH + 2, 256, plankH - 3);
    // Đường vân gỗ nhẹ
    ctx.strokeStyle = 'rgba(70, 40, 20, 0.22)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      const gy = i * plankH + 8 + g * 10;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(85, gy + 2, 170, gy - 2, 256, gy + 1);
      ctx.stroke();
    }
    // Khe giữa các tấm ván
    ctx.fillStyle = '#4a2f1c';
    ctx.fillRect(0, i * plankH, 256, 2.5);
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 2, 2);
}

// Mái tôn gợn sóng nhà vườn miền Tây
export function createTinRoofTexture(
  maxAnisotropy: number,
  baseHex = '#b54a3a',
  stripeHex = '#8d3528'
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = stripeHex;
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 6, 0, 3, 256);
  }
  // Nếp nối ngang nhẹ
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, 126, 256, 3);
  return finalizeColorTexture(canvas, maxAnisotropy, 2, 1);
}

// Họa tiết đất cỏ phù sa
export function createGrassSoilTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#73ab59';
  ctx.fillRect(0, 0, 256, 256);

  // Đốm màu xanh phù sa tự nhiên
  const tones = ['#689e50', '#7fb863', '#609349', '#88bd69'];
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = tones[i % tones.length];
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const r = 6 + (i % 9);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 10, 10);
}

// Khăn rằn Nam Bộ cho Bác Hai
export function createKhanRanTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#f5f2eb';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#22272f';
  for (let i = 0; i < 128; i += 16) {
    ctx.fillRect(i, 0, 6, 128);
    ctx.fillRect(0, i, 128, 6);
  }
  ctx.fillStyle = '#3c434f';
  for (let i = 0; i < 128; i += 16) {
    for (let j = 0; j < 128; j += 16) {
      ctx.fillRect(i, j, 6, 6);
    }
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 2, 1);
}

// Nón lá đan tre
export function createNonLaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e7cf96';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 10) {
    ctx.strokeStyle = y % 20 === 0 ? 'rgba(155, 118, 56, 0.35)' : 'rgba(189, 152, 82, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 2, 2);
}

// Biển chỉ dẫn địa lý trên bản đồ 3D
export function createSignBoardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 200);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 200);

  // Viền tinh gọn
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 184);

  // Thanh nhấn ngang mảnh phía trên
  ctx.fillStyle = accentHex;
  ctx.fillRect(28, 30, 64, 6);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 40px "Be Vietnam Pro", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 28, 86);

  ctx.fillStyle = '#d1fae5';
  ctx.font = '500 24px "Be Vietnam Pro", sans-serif';
  ctx.fillText(subtitle, 28, 140);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

// Màn hình số đo tại Trạm Đo Độ Mặn (cập nhật động theo thời gian thực)
export function createSalinityScreenCanvas(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
} {
  const [canvas, ctx] = makeCanvas(384, 220);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { canvas, ctx, texture };
}

export function drawSalinityScreen(
  ctx: CanvasRenderingContext2D,
  texture: THREE.CanvasTexture,
  salinity: number
): void {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 384, 220);

  let statusColor = '#10b981';
  let statusText = 'AN TOÀN';
  if (salinity >= 4.0) {
    statusColor = '#ef4444';
    statusText = 'NGUY HIỂM';
  } else if (salinity >= 1.0) {
    statusColor = '#f59e0b';
    statusText = 'CẢNH BÁO';
  }

  ctx.strokeStyle = statusColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 368, 204);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText('ĐỘ MẶN KÊNH RẠCH', 28, 46);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 78px "JetBrains Mono", monospace';
  ctx.fillText(`${salinity.toFixed(1)}‰`, 28, 130);

  ctx.fillStyle = statusColor;
  ctx.font = 'bold 28px "Be Vietnam Pro", sans-serif';
  ctx.fillText(statusText, 28, 184);

  texture.needsUpdate = true;
}

// Bóng tiếp xúc tròn mềm dưới chân nhân vật / công trình
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.14)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Sọc vàng đen cảnh báo cho đầu cống ngăn mặn
export function createHazardStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1e293b';
  for (let i = -64; i < 320; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 64);
    ctx.lineTo(i + 18, 0);
    ctx.lineTo(i + 34, 0);
    ctx.lineTo(i + 16, 64);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 2, 1);
}
