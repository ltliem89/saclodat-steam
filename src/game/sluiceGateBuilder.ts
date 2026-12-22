// Module dựng công trình Cống Giàn Van Cao 1 khoang bằng Three.js (bám sát 2 ảnh thực tế):
// - 2 trụ tháp đôi chữ H bê tông kem xám sáng (cột trước-sau + thanh giằng ngang giữa thân)
// - Thang sắt bảo trì thẳng đứng gắn trên trụ bên phải
// - Dầm giàn van ngang trên đỉnh có lan can ống thép xám + bệ bảo trì nhô phía trước + cụm tời/bơm
// - 2 tường cánh bê tông xiên kết hợp kè đá hộc màu xám dọc mái dốc
// - 1 cầu đi bộ bê tông mảnh ngay phía trước cửa van (luôn cao hơn đỉnh triều cường, đi lại được)
// - 1 cửa van phẳng bằng thép mờ #3D5566 nổi rõ gân ngang/dọc, đóng/mở mượt đúng ~3 giây
// - 2 thân ống xi-lanh thủy lực xám gắn CỐ ĐỊNH trên dầm giàn van + 2 ty piston sáng bóng co/duỗi khít tai móc
// - Thước đo mực nước đỏ - trắng mặt trong tường cánh trái
// - Nhà điều hành nhỏ tường trắng viền xanh dương trên bờ trái sau trụ
// - Tủ điều khiển điện xám nhạt + đèn cảnh báo vàng hình trụ + cột cảm biến năng lượng mặt trời
// - 2 phao dẫn luồng xanh (trái) - đỏ (phải) + 1 ghe gỗ nhỏ chờ ngoài phao + đám lục bình khi đóng kín lâu

import * as THREE from 'three';
import { buildXuongBaLa, type XuongBaLaRig } from './xuongBaLaBuilder';

export interface SluiceGateState {
  gateClosed: boolean;
  riverSalinity: number;
  canalSalinity: number;
  outerWaterCm: number;
  innerWaterCm: number;
  closedLong: boolean; // true khi đóng cống kín liên tục nhiều lượt/ngày -> hiện lục bình & kẹt ghe
}

export interface SluiceGateRig {
  group: THREE.Group;
  waitingBoat: XuongBaLaRig;
  getWaitingBoatWorldPos: (out?: THREE.Vector3) => THREE.Vector3;
  update: (elapsed: number, delta: number, state: SluiceGateState) => void;
  dispose: () => void;
}

// Texture bê tông kem xám sáng phong hóa tự nhiên, có vệt ẩm/rêu nhẹ sát mực nước
function createWeatheredConcreteTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#cfccc4';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 160; i++) {
    const x = (i * 41) % 256;
    const y = (i * 73) % 256;
    const r = 8 + (i % 16);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(110,104,92,0.09)' : 'rgba(240,238,232,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(85,80,68,0.07)';
    ctx.fillRect(x, 0, 4 + (x % 6), 88 + (x % 120));
  }
  const grad = ctx.createLinearGradient(0, 165, 0, 256);
  grad.addColorStop(0, 'rgba(78,72,54,0)');
  grad.addColorStop(0.55, 'rgba(64,70,50,0.2)');
  grad.addColorStop(1, 'rgba(46,54,36,0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 165, 256, 91);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Màn hình LCD mini trên cột cảm biến năng lượng mặt trời (đồng bộ độ mặn kênh)
function createMiniSensorScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, texture };
}

function drawMiniSensorScreen(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  salinity: number
) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 160, 96);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 156, 92);

  const color = salinity >= 2.0 ? '#ef4444' : salinity >= 0.5 ? '#f59e0b' : '#22c55e';
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(24, 24, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 16px "Be Vietnam Pro", sans-serif';
  ctx.fillText('ĐỘ MẶN', 40, 30);

  ctx.fillStyle = color;
  ctx.font = 'bold 38px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${salinity.toFixed(1)}‰`, 80, 74);
  ctx.textAlign = 'left';

  tex.needsUpdate = true;
}

// Texture thước đo mực nước vạch đỏ - trắng (thủy chí Việt Nam)
function createWaterGaugeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 96, 512);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 92, 508);

  const steps = 16;
  const stepH = 512 / steps;
  for (let i = 0; i < steps; i++) {
    const y = i * stepH;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(4, y + 2, 28, stepH * 0.56);
    ctx.fillRect(32, y + 2, 28, stepH * 0.14);
    ctx.fillRect(32, y + stepH * 0.25, 22, stepH * 0.12);
    ctx.fillRect(32, y + stepH * 0.44, 28, stepH * 0.14);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    const val = (steps - i) * 0.2;
    ctx.fillText(val.toFixed(1), 62, y + stepH * 0.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

// Texture tấm pin mặt trời có ô xanh dương đậm và vạch chia trắng mảnh
function createSolarPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#15345c';
  ctx.fillRect(0, 0, 256, 192);

  for (let c = 0; c < 6; c++) {
    for (let r = 0; r < 4; r++) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#1b4173' : '#163966';
      ctx.fillRect(c * 42 + 4, r * 47 + 4, 36, 40);
    }
  }
  ctx.strokeStyle = 'rgba(226,232,240,0.75)';
  ctx.lineWidth = 2;
  for (let c = 1; c < 6; c++) {
    ctx.beginPath();
    ctx.moveTo(c * 42, 0);
    ctx.lineTo(c * 42, 192);
    ctx.stroke();
  }
  for (let r = 1; r < 4; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * 47);
    ctx.lineTo(256, r * 47);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

// Texture bọt nước mềm quanh ngưỡng cửa van khi cửa đang chạy
function createGateSplashTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);
  for (let i = 0; i < 36; i++) {
    const x = 14 + (i / 35) * 228;
    const y = 32 + Math.sin(i * 1.8) * 10;
    const r = 10 + (i % 4) * 5;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(255,253,245,0.82)');
    grad.addColorStop(0.55, 'rgba(240,248,245,0.38)');
    grad.addColorStop(1, 'rgba(240,248,245,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Bụi chuối miền Tây xanh mướt tạo điểm nhấn bên phải cống
function createBananaClump(
  track: <T extends { dispose: () => void }>(item: T) => T,
  x: number,
  y: number,
  z: number,
  scale = 1.0
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const stemMat = track(
    new THREE.MeshStandardMaterial({ color: '#6b8540', roughness: 0.85, flatShading: true })
  );
  const leafMat = track(
    new THREE.MeshStandardMaterial({
      color: '#5fa437',
      roughness: 0.65,
      side: THREE.DoubleSide,
      flatShading: true,
    })
  );

  const stems: Array<[number, number, number, number]> = [
    [0, 0, 1.55, 0.14],
    [0.42, -0.25, 1.15, 0.11],
  ];
  stems.forEach(([sx, sz, h, r]) => {
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(r * 0.72, r, h, 8)), stemMat);
    trunk.position.set(sx, h * 0.5, sz);
    trunk.castShadow = true;
    g.add(trunk);

    const leafCount = sx === 0 ? 7 : 5;
    for (let i = 0; i < leafCount; i++) {
      const ang = (i / leafCount) * Math.PI * 2 + sx * 1.4;
      const pivot = new THREE.Group();
      pivot.position.set(sx, h - 0.12, sz);
      pivot.rotation.y = ang;
      pivot.rotation.x = 0.42 + (i % 3) * 0.24;

      const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.03, 1.55)), leafMat);
      blade.position.set(0, 0.05, 0.88);
      blade.castShadow = true;
      pivot.add(blade);
      g.add(pivot);
    }
  });
  return g;
}

// Dựng phao dẫn luồng (trái xanh lá - phải đỏ) bám sát ảnh toàn cảnh thứ 2
function createChannelBuoy(
  track: <T extends { dispose: () => void }>(item: T) => T,
  colorHex: string,
  beaconHex: string
): { group: THREE.Group; lampMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();

  const bodyMat = track(
    new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.45,
      metalness: 0.18,
    })
  );
  const darkTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.65,
      metalness: 0.35,
    })
  );
  const lampMat = track(
    new THREE.MeshStandardMaterial({
      color: beaconHex,
      emissive: beaconHex,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    })
  );

  // Thân phao trụ tròn nổi trên mặt nước
  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.5, 0.34, 16)), bodyMat);
  base.position.y = 0.1;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.42, 0.16, 12)), darkTrimMat);
  collar.position.y = 0.31;
  g.add(collar);

  // Tháp giàn thép chữ A 4 chân vươn lên đỉnh
  const legGeo = track(new THREE.CylinderGeometry(0.032, 0.038, 1.08, 6));
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.set(Math.cos(ang) * 0.22, 0.84, Math.sin(ang) * 0.22);
    leg.rotation.z = Math.cos(ang) * 0.19;
    leg.rotation.x = -Math.sin(ang) * 0.19;
    leg.castShadow = true;
    g.add(leg);
  }

  // Vòng giằng ngang giữa tháp & sàn đỉnh
  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.22, 0.025, 6, 12)), bodyMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.78;
  g.add(ring);

  const topPlate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.18, 0.09, 10)), bodyMat);
  topPlate.position.y = 1.32;
  g.add(topPlate);

  // Đèn đỉnh phao
  const lamp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 10)), lampMat);
  lamp.position.y = 1.46;
  g.add(lamp);

  return { group: g, lampMat };
}

// Dựng cụm lục bình xanh kèm hoa tím nhạt (trôi phía trong kênh khi đóng cống kín lâu)
function createWaterHyacinthClump(
  track: <T extends { dispose: () => void }>(item: T) => T,
  seed: number
): THREE.Group {
  const g = new THREE.Group();
  const leafMat = track(
    new THREE.MeshStandardMaterial({
      color: '#4e8a3e',
      roughness: 0.72,
      flatShading: true,
    })
  );
  const flowerMat = track(
    new THREE.MeshStandardMaterial({
      color: '#a78bfa',
      roughness: 0.65,
      flatShading: true,
    })
  );
  const leafGeo = track(new THREE.SphereGeometry(0.22, 7, 5));
  const petalGeo = track(new THREE.ConeGeometry(0.065, 0.16, 5));

  const count = 4 + (seed % 3);
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + seed * 0.9;
    const rad = i === 0 ? 0 : 0.24 + (i % 2) * 0.1;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(ang) * rad, 0.05, Math.sin(ang) * rad);
    leaf.scale.set(1.15, 0.28, 1.0);
    g.add(leaf);
  }
  if (seed % 2 === 0) {
    const bloom = new THREE.Mesh(petalGeo, flowerMat);
    bloom.position.set(0.06, 0.18, -0.04);
    g.add(bloom);
  }
  return g;
}

export function buildSluiceGateStructure(maxAnisotropy: number): SluiceGateRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  group.name = 'cong_ngan_man_glb_slot';

  const concreteTex = track(createWeatheredConcreteTexture(maxAnisotropy));
  const gaugeTex = track(createWaterGaugeTexture(maxAnisotropy));
  const solarTex = track(createSolarPanelTexture(maxAnisotropy));
  const splashTex = track(createGateSplashTexture());

  const concreteMat = track(
    new THREE.MeshStandardMaterial({
      map: concreteTex,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const darkConcreteMat = track(
    new THREE.MeshStandardMaterial({
      color: '#9c9b93',
      roughness: 0.93,
      metalness: 0.02,
    })
  );
  // Cửa van phẳng thép sơn mờ xanh lam xám đậm #3D5566 đúng yêu cầu
  const gateSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: '#3D5566',
      roughness: 0.62,
      metalness: 0.36,
    })
  );
  const gateRibMat = track(
    new THREE.MeshStandardMaterial({
      color: '#4c687c',
      roughness: 0.56,
      metalness: 0.4,
    })
  );
  const cylinderGreyMat = track(
    new THREE.MeshStandardMaterial({
      color: '#8f98a1',
      roughness: 0.38,
      metalness: 0.62,
    })
  );
  const chromeRodMat = track(
    new THREE.MeshStandardMaterial({
      color: '#eef2f6',
      roughness: 0.14,
      metalness: 0.9,
    })
  );
  const railMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#8b959e',
      roughness: 0.44,
      metalness: 0.56,
    })
  );
  const blackRubberMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1f262c',
      roughness: 0.78,
      metalness: 0.14,
    })
  );
  const cabinetMat = track(
    new THREE.MeshStandardMaterial({
      color: '#d4d8da',
      roughness: 0.5,
      metalness: 0.2,
    })
  );
  const dirtPathMat = track(
    new THREE.MeshStandardMaterial({
      color: '#caa978',
      roughness: 0.96,
      metalness: 0.0,
      flatShading: true,
    })
  );

  // ==========================================================
  // 1. ĐƯỜNG ĐẤT VÀNG NÂU HAI BÊN & BỜ ĐẤT ĐỆM ÔM TƯỜNG CÁNH
  // ==========================================================
  const dirtRoadL = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 0.08, 2.4)), dirtPathMat);
  dirtRoadL.position.set(-8.6, 0.91, 1.15);
  dirtRoadL.receiveShadow = true;
  group.add(dirtRoadL);

  const dirtRoadR = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 0.08, 2.4)), dirtPathMat);
  dirtRoadR.position.set(8.6, 0.91, 1.15);
  dirtRoadR.receiveShadow = true;
  group.add(dirtRoadR);

  const shoulderGeo = track(new THREE.BoxGeometry(3.5, 0.06, 2.5));
  const shoulderL = new THREE.Mesh(shoulderGeo, dirtPathMat);
  shoulderL.position.set(-5.0, 0.905, 0.45);
  shoulderL.receiveShadow = true;
  group.add(shoulderL);

  const shoulderR = new THREE.Mesh(shoulderGeo, dirtPathMat);
  shoulderR.position.set(5.0, 0.905, 0.45);
  shoulderR.receiveShadow = true;
  group.add(shoulderR);

  // ==========================================================
  // 2. KHUNG THÁP GIÀN VAN ĐÔI CHỮ H (2 BÊN BỜ) + THANG SẮT PHẢI
  // ==========================================================
  // Đế móng bê tông dưới lòng rạch (ngưỡng đóng kín cửa van y = -0.35)
  const sill = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 0.6, 2.8)), darkConcreteMat);
  sill.position.set(0, -0.65, -0.15);
  sill.receiveShadow = true;
  group.add(sill);

  const pierX = 3.12;
  const frontColZ = 0.52;
  const rearColZ = -0.82;
  const towerBeamY = 5.45; // Đáy dầm giàn van ngang
  const topBeamTopY = 6.15;

  [-pierX, pierX].forEach((px) => {
    const sideSign = Math.sign(px);

    // Khối bệ trụ lớn bên dưới ôm bờ & đỡ cầu đi bộ
    const basePier = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 2.42, 2.1)), concreteMat);
    basePier.position.set(px, 0.68, -0.15);
    basePier.castShadow = true;
    basePier.receiveShadow = true;
    group.add(basePier);

    // Cột trước & cột sau tạo khung chữ H vươn cao (giữ khoảng trống giữa thanh thoát như ảnh!)
    [frontColZ, rearColZ].forEach((cz) => {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 3.65, 0.54)), concreteMat);
      col.position.set(px, 3.68, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);
    });

    // Thanh giằng ngang bê tông nối cột trước - cột sau giữa thân tháp (tạo rõ dáng chữ H!)
    const midBrace = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.56, 0.44, frontColZ - rearColZ + 0.16)),
      concreteMat
    );
    midBrace.position.set(px, 3.68, (frontColZ + rearColZ) * 0.5);
    midBrace.castShadow = true;
    midBrace.receiveShadow = true;
    group.add(midBrace);

    // Khe ray dẫn hướng cửa van bằng thép dọc mặt trong trụ bê tông
    [-0.31, -0.01].forEach((sz) => {
      const slotRail = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.11, 5.9, 0.09)),
        gateSteelMat
      );
      slotRail.position.set(px - sideSign * 0.42, 2.55, sz);
      group.add(slotRail);
    });
  });

  // Thang sắt bảo trì thẳng đứng bên trụ phải (+X) đúng yêu cầu & ảnh chụp thực tế
  const ladderX = pierX + 0.42;
  const ladderZ = 0.05;
  [-0.22, 0.22].forEach((lzOff) => {
    const rail = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.025, 0.025, 4.65, 6)),
      railMetalMat
    );
    rail.position.set(ladderX, 3.9, ladderZ + lzOff);
    rail.castShadow = true;
    group.add(rail);
  });
  for (let i = 0; i < 14; i++) {
    const rung = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6)),
      railMetalMat
    );
    rung.rotation.x = Math.PI / 2;
    rung.position.set(ladderX, 1.85 + i * 0.31, ladderZ);
    group.add(rung);
  }
  // Vòng bảo hộ nhỏ phía trên thang
  [4.1, 4.95, 5.8].forEach((hy) => {
    const hoop = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.28, 0.018, 6, 12, Math.PI)),
      railMetalMat
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.rotation.z = -Math.PI / 2;
    hoop.position.set(ladderX + 0.14, hy, ladderZ);
    group.add(hoop);
  });

  // ==========================================================
  // 3. DẦM GIÀN VAN NGANG TRÊN ĐỈNH + LAN CAN + BỆ BẢO TRÌ PHÍA TRƯỚC
  // ==========================================================
  const topBeam = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.24, topBeamTopY - towerBeamY, 2.08)),
    concreteMat
  );
  topBeam.position.set(0, (towerBeamY + topBeamTopY) * 0.5, -0.15);
  topBeam.castShadow = true;
  topBeam.receiveShadow = true;
  group.add(topBeam);

  // Gờ mũ bê tông nhẹ trên đỉnh dầm
  const beamTrim = new THREE.Mesh(track(new THREE.BoxGeometry(7.42, 0.12, 2.2)), darkConcreteMat);
  beamTrim.position.set(0, topBeamTopY + 0.06, -0.15);
  beamTrim.castShadow = true;
  group.add(beamTrim);

  // Lan can ống thép xám bao quanh sàn đỉnh giàn van
  const topDeckY = topBeamTopY + 0.12;
  const topHalfW = 3.55;
  const topFrontZ = 0.86;
  const topBackZ = -1.16;
  const addRailSegment = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    baseY: number,
    height = 0.92
  ) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;

    [0.48, height].forEach((ry) => {
      const bar = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.032, 0.032, len, 7)),
        railMetalMat
      );
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = Math.PI / 2 - angle;
      bar.position.set(cx, baseY + ry, cz);
      bar.castShadow = true;
      group.add(bar);
    });
    const postCount = Math.max(2, Math.round(len / 1.15) + 1);
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1);
      const post = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.032, 0.032, height, 7)),
        railMetalMat
      );
      post.position.set(THREE.MathUtils.lerp(x1, x2, t), baseY + height * 0.5, THREE.MathUtils.lerp(z1, z2, t));
      post.castShadow = true;
      group.add(post);
    }
  };

  addRailSegment(-topHalfW, topFrontZ, topHalfW, topFrontZ, topDeckY, 0.88);
  addRailSegment(-topHalfW, topBackZ, topHalfW, topBackZ, topDeckY, 0.88);
  addRailSegment(-topHalfW, topBackZ, -topHalfW, topFrontZ, topDeckY, 0.88);
  addRailSegment(topHalfW, topBackZ, topHalfW, topFrontZ, topDeckY, 0.88);

  // Bệ bảo trì nhỏ nhô ra phía trước ở giữa mặt trên dầm giàn van (bám sát ảnh 1)
  const platY = topDeckY - 0.14;
  const plat = new THREE.Mesh(track(new THREE.BoxGeometry(2.35, 0.12, 0.88)), railMetalMat);
  plat.position.set(0, platY, topFrontZ + 0.44);
  plat.castShadow = true;
  group.add(plat);

  // 3 giá đỡ tam giác nghiêng dưới bệ bảo trì
  [-0.9, 0, 0.9].forEach((bx) => {
    const strut = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.1, 0.85)), gateSteelMat);
    strut.position.set(bx, platY - 0.3, topFrontZ + 0.25);
    strut.rotation.x = 0.62;
    group.add(strut);
  });
  addRailSegment(-1.12, topFrontZ + 0.82, 1.12, topFrontZ + 0.82, platY + 0.06, 0.82);

  // Cụm hộp máy thủy lực / tủ động cơ nhỏ trên đỉnh giàn van
  const pumpBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.66, 0.68)), cylinderGreyMat);
  pumpBox.position.set(0, topDeckY + 0.33, -0.05);
  pumpBox.castShadow = true;
  group.add(pumpBox);

  [-0.95, 0.95].forEach((wx) => {
    const winchDrum = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 12)),
      gateSteelMat
    );
    winchDrum.rotation.z = Math.PI / 2;
    winchDrum.position.set(wx, topDeckY + 0.28, -0.08);
    winchDrum.castShadow = true;
    group.add(winchDrum);
  });

  // ==========================================================
  // 4. TƯỜNG CÁNH XIÊN HAI BÊN & KÈ ĐÁ HỘC XÁM CHỐNG XÓI LỞ
  // ==========================================================
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.2, -0.45);
  wingShape.lineTo(3.85, -0.45);
  wingShape.lineTo(3.85, 1.05);
  wingShape.lineTo(1.25, 1.88);
  wingShape.lineTo(0.2, 1.88);
  wingShape.closePath();

  const wingGeo = track(
    new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    })
  );

  const wingL = new THREE.Mesh(wingGeo, concreteMat);
  wingL.rotation.y = -Math.PI / 2 - 0.22;
  wingL.position.set(-2.72, 0, 0.55);
  wingL.castShadow = true;
  wingL.receiveShadow = true;
  group.add(wingL);

  const wingR = new THREE.Mesh(wingGeo, concreteMat);
  wingR.rotation.y = -Math.PI / 2 + 0.22;
  wingR.position.set(3.12, 0, 0.55);
  wingR.castShadow = true;
  wingR.receiveShadow = true;
  group.add(wingR);

  // Dải rêu ẩm tối màu nhẹ sát mực nước mặt trong 2 tường cánh
  const mossBandMat = track(
    new THREE.MeshStandardMaterial({
      color: '#4e553e',
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.54,
    })
  );
  [-1, 1].forEach((side) => {
    const band = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.58, 3.15)), mossBandMat);
    band.position.set(side * 3.04, 0.16, 2.02);
    band.rotation.y = side < 0 ? -0.22 : 0.22;
    group.add(band);
  });

  // Đá hộc màu xám xếp dọc 2 mái dốc taluy sau tường cánh
  const stoneGeo = track(new THREE.DodecahedronGeometry(0.24, 0));
  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      color: '#a3a39d',
      roughness: 0.95,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const stoneCoords: Array<[number, number, number, number]> = [];
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 44; i++) {
      const row = Math.floor(i / 8);
      const col = i % 8;
      const tz = 0.8 + col * 0.34;
      const slopeY = 1.66 - col * 0.13 + Math.sin(i * 1.9) * 0.04;
      const sx = side * (3.35 + col * 0.09 + row * 0.26 + Math.cos(i * 2.7) * 0.05);
      if (side === -1 && sx < -4.0 && tz > 0.2 && tz < 1.65) continue;
      const sc = 0.72 + ((i * 13) % 7) * 0.09;
      stoneCoords.push([sx, slopeY - row * 0.05, tz, sc]);
    }
  });
  for (let i = 0; i < 10; i++) {
    stoneCoords.push([
      3.92 + (i % 4) * 0.32,
      0.26 + (i % 3) * 0.08,
      2.9 + Math.floor(i / 4) * 0.34,
      0.72 + (i % 3) * 0.18,
    ]);
  }
  const riprapMesh = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneCoords.length);
  riprapMesh.castShadow = true;
  riprapMesh.receiveShadow = true;
  const _m = new THREE.Matrix4();
  const _p = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _s = new THREE.Vector3();
  const _c = new THREE.Color();
  const stonePalette = ['#8f8d85', '#a9a79f', '#7d7b74', '#b8b5ab', '#6f6c64'];
  stoneCoords.forEach(([sx, sy, sz, sc], idx) => {
    _p.set(sx, sy, sz);
    _e.set(idx * 0.7, idx * 1.3, idx * 0.5);
    _q.setFromEuler(_e);
    _s.set(sc * 1.15, sc * 0.78, sc);
    _m.compose(_p, _q, _s);
    riprapMesh.setMatrixAt(idx, _m);
    _c.set(stonePalette[idx % stonePalette.length]);
    riprapMesh.setColorAt(idx, _c);
  });
  riprapMesh.instanceMatrix.needsUpdate = true;
  if (riprapMesh.instanceColor) riprapMesh.instanceColor.needsUpdate = true;
  riprapMesh.computeBoundingSphere();
  group.add(riprapMesh);

  // ==========================================================
  // 5. CẦU ĐI BỘ BÊ TÔNG MẢNH PHÍA TRƯỚC CHÂN THÁP (CAO HƠN TRIỀU CƯỜNG)
  // ==========================================================
  const bridgeZ = 1.25;
  const bridgeTopY = 1.72; // Cao hơn hẳn đỉnh triều cường ~0.58m -> không bao giờ ngập xuyên lưới!

  const bridgeDeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.9, 0.22, 1.12)),
    concreteMat
  );
  bridgeDeck.position.set(0, bridgeTopY - 0.11, bridgeZ);
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;
  group.add(bridgeDeck);

  // Dầm đỡ mảnh dưới sàn cầu
  const bridgeBeam = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.9, 0.2, 0.85)),
    darkConcreteMat
  );
  bridgeBeam.position.set(0, bridgeTopY - 0.28, bridgeZ - 0.05);
  group.add(bridgeBeam);

  // 2 dốc nối nhẹ hai đầu cầu xuống mặt đường đất bờ (y = 0.9) để nhân vật đi bộ qua lại mượt
  [-4.75, 4.75].forEach((rx) => {
    const ramp = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.2, 1.12)), concreteMat);
    ramp.position.set(rx, 1.26, bridgeZ);
    ramp.rotation.z = rx < 0 ? 0.41 : -0.41;
    ramp.receiveShadow = true;
    ramp.castShadow = true;
    group.add(ramp);
  });

  // Lan can ống thép xám 2 bên cầu đi bộ
  addRailSegment(-3.9, bridgeZ + 0.5, 3.9, bridgeZ + 0.5, bridgeTopY, 0.86);
  addRailSegment(-3.9, bridgeZ - 0.5, 3.9, bridgeZ - 0.5, bridgeTopY, 0.86);

  // ==========================================================
  // 6. CỬA VAN PHẲNG THÉP #3D5566 (GÂN TĂNG CỨNG NGANG - DỌC)
  // ==========================================================
  const gateWidth = 5.4;
  const gateHeight = 1.86;
  const gateZ = -0.15;
  const closedGateY = 0.58; // Đáy -0.35 chạm khít ngưỡng bê tông; đỉnh 1.51 nằm gọn dưới cầu đi bộ
  const openGateY = 3.88;   // Đáy 2.95 cao vượt lan can cầu đi bộ (2.58); đỉnh 4.81 gọn dưới dầm

  const gateDoor = new THREE.Group();
  gateDoor.position.set(0, openGateY, gateZ);
  group.add(gateDoor);

  const gatePlate = new THREE.Mesh(
    track(new THREE.BoxGeometry(gateWidth, gateHeight, 0.14)),
    gateSteelMat
  );
  gatePlate.castShadow = true;
  gatePlate.receiveShadow = true;
  gateDoor.add(gatePlate);

  // 4 gân ngang nổi mặt trước tạo 3 hàng ô chữ nhật sắc nét
  [-0.86, -0.29, 0.29, 0.86].forEach((ry) => {
    const hRib = new THREE.Mesh(
      track(new THREE.BoxGeometry(gateWidth + 0.04, 0.11, 0.24)),
      gateRibMat
    );
    hRib.position.set(0, ry, 0.06);
    hRib.castShadow = true;
    gateDoor.add(hRib);
  });

  // 6 gân dọc nổi tạo 5 ô khoang cân đối chuẩn ảnh thực tế
  [-2.62, -1.57, -0.52, 0.52, 1.57, 2.62].forEach((rx) => {
    const vRib = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, gateHeight, 0.24)),
      gateRibMat
    );
    vRib.position.set(rx, 0, 0.06);
    vRib.castShadow = true;
    gateDoor.add(vRib);
  });

  // 2 tai móc kéo trên đỉnh cửa van khớp thẳng xuống ty đẩy piston
  const lugXs = [-1.95, 1.95];
  lugXs.forEach((lx) => {
    const lug = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.32, 0.3, 0.18)),
      gateRibMat
    );
    lug.position.set(lx, gateHeight * 0.5 + 0.13, 0.02);
    gateDoor.add(lug);

    const pin = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 10)),
      chromeRodMat
    );
    pin.rotation.x = Math.PI / 2;
    pin.position.set(lx, gateHeight * 0.5 + 0.19, 0.02);
    gateDoor.add(pin);
  });

  // Dải bọt nước nhẹ quanh ngưỡng cửa van khi cửa đang trượt đóng/mở
  const splashMat = track(
    new THREE.MeshBasicMaterial({
      map: splashTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const gateSplash = new THREE.Mesh(track(new THREE.PlaneGeometry(5.6, 1.1)), splashMat);
  gateSplash.rotation.x = -Math.PI / 2;
  gateSplash.position.set(0, 0.22, 0.38);
  group.add(gateSplash);

  // ==========================================================
  // 7. 2 XI-LANH THỦY LỰC CỐ ĐỊNH & 2 TY PISTON SÁNG BÓNG CO/DUỖI
  // ==========================================================
  const cylBottomY = 5.05; // Đáy cổ xi-lanh nhô nhẹ dưới dầm ngang
  const cylTopY = 8.4;     // Đỉnh ống xi-lanh cố định trên đỉnh dầm giàn van (không bao giờ giãn xuyên trời!)
  const cylLen = cylTopY - cylBottomY;
  const pistonRods: THREE.Mesh[] = [];

  lugXs.forEach((lx) => {
    // Bệ thép cố định ôm ống xi-lanh trên mặt dầm giàn van
    const mountPlate = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.62, 0.16, 0.62)),
      railMetalMat
    );
    mountPlate.position.set(lx, topDeckY + 0.08, gateZ);
    mountPlate.castShadow = true;
    group.add(mountPlate);

    // Thân ống xi-lanh thủy lực màu kim loại xám GẮN CỐ ĐỊNH
    const barrel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.14, cylLen, 16)),
      cylinderGreyMat
    );
    barrel.position.set(lx, (cylBottomY + cylTopY) * 0.5, gateZ);
    barrel.castShadow = true;
    group.add(barrel);

    // Nắp bích dưới (gland seal) & nắp đỉnh cố định
    [cylBottomY + 0.06, cylTopY - 0.05].forEach((cy) => {
      const cap = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 14)),
        gateSteelMat
      );
      cap.position.set(lx, cy, gateZ);
      group.add(cap);
    });

    // Ty piston thép sáng bóng trượt thẳng đứng (từ đáy xi-lanh cố định khít vào tai móc đỉnh cửa van)
    const rod = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.062, 0.062, 1.0, 12)),
      chromeRodMat
    );
    rod.position.set(lx, 3.5, gateZ);
    group.add(rod);
    pistonRods.push(rod);
  });

  // 2 ống dầu thủy lực uốn cong nối hộp bơm giữa dầm tới 2 thân xi-lanh cố định
  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.35, topDeckY + 0.3, -0.05),
      new THREE.Vector3(side * 0.95, topDeckY + 0.16, 0.05),
      new THREE.Vector3(side * 1.55, topDeckY + 0.18, 0.02),
      new THREE.Vector3(side * 1.88, topDeckY + 0.55, gateZ + 0.08),
    ]);
    const pipe = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 18, 0.028, 7, false)),
      blackRubberMat
    );
    group.add(pipe);
  });

  // ==========================================================
  // 8. THƯỚC ĐO MỰC NƯỚC ĐỎ - TRẮNG (MẶT TRONG TƯỜNG CÁNH TRÁI)
  // ==========================================================
  const gaugeBoard = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.08, 1.85, 0.28)),
    track(
      new THREE.MeshStandardMaterial({
        map: gaugeTex,
        roughness: 0.45,
        metalness: 0.05,
      })
    )
  );
  gaugeBoard.position.set(-3.04, 0.78, 2.28);
  gaugeBoard.rotation.y = -0.22;
  group.add(gaugeBoard);

  // ==========================================================
  // 9. NHÀ ĐIỀU HÀNH NHỎ (TƯỜNG TRẮNG VIỀN XANH DƯƠNG) SAU TRỤ TRÁI
  // ==========================================================
  const houseGroup = new THREE.Group();
  houseGroup.position.set(-5.95, 0.9, -1.95);
  group.add(houseGroup);

  const blueTrimMat = track(
    new THREE.MeshStandardMaterial({ color: '#1d68a8', roughness: 0.55, metalness: 0.15 })
  );
  const whiteWallMat = track(
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.85, metalness: 0.02 })
  );
  const housePlinth = new THREE.Mesh(track(new THREE.BoxGeometry(2.65, 0.22, 2.25)), concreteMat);
  housePlinth.position.y = 0.11;
  housePlinth.receiveShadow = true;
  houseGroup.add(housePlinth);

  const houseBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 2.05, 1.95)), whiteWallMat);
  houseBody.position.y = 1.24;
  houseBody.castShadow = true;
  houseBody.receiveShadow = true;
  houseGroup.add(houseBody);

  // Viền xanh dương chân tường & mái
  const lowerTrim = new THREE.Mesh(track(new THREE.BoxGeometry(2.44, 0.28, 1.99)), blueTrimMat);
  lowerTrim.position.y = 0.36;
  houseGroup.add(lowerTrim);

  const houseRoof = new THREE.Mesh(track(new THREE.BoxGeometry(2.75, 0.22, 2.32)), blueTrimMat);
  houseRoof.position.y = 2.34;
  houseRoof.castShadow = true;
  houseGroup.add(houseRoof);

  // Cửa ra vào & cửa sổ kính xanh dịu
  const glassMat = track(
    new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.22, metalness: 0.45 })
  );
  const hDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 1.38, 0.06)), blueTrimMat);
  hDoor.position.set(-0.48, 0.92, 0.99);
  houseGroup.add(hDoor);

  const hWin = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.62, 0.07)), glassMat);
  hWin.position.set(0.55, 1.35, 0.99);
  houseGroup.add(hWin);

  // ==========================================================
  // 10. TỦ ĐIỀU KHIỂN ĐIỆN XÁM NHẠT + ĐÈN CẢNH BÁO VÀNG + CỘT CẢM BIẾN MẶT TRỜI
  // ==========================================================
  const padMesh = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.22, 1.15)), concreteMat);
  padMesh.position.set(-4.85, 0.94, 0.72);
  padMesh.receiveShadow = true;
  padMesh.castShadow = true;
  group.add(padMesh);

  const cabinetGroup = new THREE.Group();
  cabinetGroup.position.set(-5.2, 1.05, 0.74);
  group.add(cabinetGroup);

  const cabBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 1.18, 0.56)), cabinetMat);
  cabBody.position.y = 0.59;
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  cabinetGroup.add(cabBody);

  const cabRoof = new THREE.Mesh(track(new THREE.BoxGeometry(0.94, 0.08, 0.64)), railMetalMat);
  cabRoof.position.set(0, 1.21, 0);
  cabRoof.rotation.x = 0.06;
  cabinetGroup.add(cabRoof);

  const cabHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.16, 0.05)), gateSteelMat);
  cabHandle.position.set(0.28, 0.62, 0.3);
  cabinetGroup.add(cabHandle);

  const beaconMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#f59e0b',
      emissiveIntensity: 0.4,
      roughness: 0.22,
      metalness: 0.1,
    })
  );
  const beaconBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.105, 0.08, 12)),
    gateSteelMat
  );
  beaconBase.position.y = 1.29;
  cabinetGroup.add(beaconBase);

  const beaconLamp = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.082, 0.088, 0.18, 14)),
    beaconMat
  );
  beaconLamp.position.y = 1.42;
  cabinetGroup.add(beaconLamp);

  // Cột cảm biến năng lượng mặt trời
  const mastGroup = new THREE.Group();
  mastGroup.position.set(-4.32, 1.05, 0.68);
  group.add(mastGroup);

  const mastFoot = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.08, 0.32)), railMetalMat);
  mastFoot.position.y = 0.04;
  mastGroup.add(mastFoot);

  const mastPole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.052, 0.06, 2.95, 10)),
    cylinderGreyMat
  );
  mastPole.position.y = 1.48;
  mastPole.castShadow = true;
  mastGroup.add(mastPole);

  const sensorBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.44, 0.24)), cabinetMat);
  sensorBox.position.set(0.16, 1.52, 0.04);
  sensorBox.castShadow = true;
  mastGroup.add(sensorBox);

  const miniScreen = createMiniSensorScreen();
  track(miniScreen.texture);
  drawMiniSensorScreen(miniScreen.ctx, miniScreen.texture, 1.8);
  const miniScreenMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.24, 0.15)),
    track(
      new THREE.MeshStandardMaterial({
        map: miniScreen.texture,
        emissive: '#ffffff',
        emissiveMap: miniScreen.texture,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      })
    )
  );
  miniScreenMesh.position.set(0.16, 1.58, 0.165);
  mastGroup.add(miniScreenMesh);

  const solarFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.95, 0.05, 0.68)),
    railMetalMat
  );
  solarFrame.position.set(0, 3.0, 0.02);
  solarFrame.rotation.x = 0.46;
  solarFrame.castShadow = true;
  mastGroup.add(solarFrame);

  const solarCells = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.87, 0.6)),
    track(
      new THREE.MeshStandardMaterial({
        map: solarTex,
        roughness: 0.22,
        metalness: 0.45,
      })
    )
  );
  solarCells.position.set(0, 3.028, 0.028);
  solarCells.rotation.x = -Math.PI / 2 + 0.46;
  mastGroup.add(solarCells);

  // Dây cáp đen nối tủ điện -> cột cảm biến -> cắm xuống mép kênh cạnh thước nước
  const wire1 = new THREE.Mesh(
    track(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-4.78, 1.5, 0.74),
          new THREE.Vector3(-4.56, 1.24, 0.8),
          new THREE.Vector3(-4.32, 1.38, 0.74),
          new THREE.Vector3(-4.2, 2.28, 0.74),
        ]),
        18,
        0.018,
        6,
        false
      )
    ),
    blackRubberMat
  );
  group.add(wire1);

  const wire2 = new THREE.Mesh(
    track(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-4.78, 1.3, 0.8),
          new THREE.Vector3(-4.25, 1.18, 1.15),
          new THREE.Vector3(-3.4, 1.48, 1.95),
          new THREE.Vector3(-3.08, 0.25, 2.22),
        ]),
        20,
        0.015,
        6,
        false
      )
    ),
    blackRubberMat
  );
  group.add(wire2);

  // ==========================================================
  // 11. 2 PHAO DẪN LUỒNG XANH (TRÁI) - ĐỎ (PHẢI) NGOÀI LUỒNG SÔNG HẬU
  // ==========================================================
  const buoyGreen = createChannelBuoy(track, '#15935c', '#4ade80');
  buoyGreen.group.position.set(-2.9, 0.04, 5.55);
  group.add(buoyGreen.group);

  const buoyRed = createChannelBuoy(track, '#c9332b', '#fb7185');
  buoyRed.group.position.set(2.9, 0.04, 5.55);
  group.add(buoyRed.group);

  // ==========================================================
  // 12. 1 CHIẾC GHE GỖ NHỎ ĐẬU CHỜ NGOÀI HAI PHAO (TRÔI VÀO/RA KHI MỞ)
  // ==========================================================
  const waitingBoat = buildXuongBaLa({
    rowerVariant: 'farmer',
    cargo: 'fruit',
    phase: 0.9,
    scale: 0.76,
    maxAnisotropy,
  });
  // Hướng mũi (+X của builder) quay vào cửa cống (-Z)
  waitingBoat.group.rotation.y = Math.PI / 2;
  waitingBoat.group.position.set(0.15, 0.04, 6.75);
  group.add(waitingBoat.group);
  track(waitingBoat);

  // ==========================================================
  // 13. CÁC ĐÁM LỤC BÌNH PHÍA TRONG KÊNH (HIỆN KHI ĐÓNG CỐNG KÍN LÂU)
  // ==========================================================
  const hyacinthGroup = new THREE.Group();
  hyacinthGroup.position.set(0, 0.05, 0);
  group.add(hyacinthGroup);

  const hyacinths: Array<{ mesh: THREE.Group; baseX: number; baseZ: number; phase: number }> = [];
  const hyacinthCoords: Array<[number, number, number]> = [
    [-1.4, -2.4, 0.95],
    [0.85, -3.1, 1.05],
    [-0.25, -4.3, 0.9],
    [1.65, -4.8, 0.85],
    [-1.7, -5.6, 1.0],
    [0.45, -6.4, 1.1],
    [-0.9, -7.8, 0.92],
    [1.2, -8.5, 0.88],
    [-0.1, -9.6, 0.96],
  ];
  hyacinthCoords.forEach(([hx, hz, hs], idx) => {
    const clump = createWaterHyacinthClump(track, idx);
    clump.position.set(hx, 0, hz);
    clump.scale.setScalar(0.001);
    hyacinthGroup.add(clump);
    hyacinths.push({ mesh: clump, baseX: hx, baseZ: hz, phase: idx * 1.1 });
  });

  // Bụi chuối miền Tây bên phải cống
  group.add(createBananaClump(track, 6.4, 0.88, 1.85, 1.02));
  group.add(createBananaClump(track, 7.35, 0.88, 0.55, 0.78));

  // ==========================================================
  // 14. ANIMATION VẬN HÀNH CHUẨN VẬT LÝ (~3 GIÂY ĐÓNG/MỞ MƯỢT)
  // ==========================================================
  let gateProgress = 1.0; // 1 = mở hoàn toàn, 0 = đóng kín
  let lastMiniSalinity = -99;
  let hyacinthAlpha = 0.0;
  let boatZ = 6.75;
  const _boatWorldPos = new THREE.Vector3();

  const update: SluiceGateRig['update'] = (elapsed, delta, state) => {
    const dt = Math.min(delta, 0.08);
    const targetProgress = state.gateClosed ? 0 : 1;

    // Trượt đều ~3.0 giây để đóng/mở (không bao giờ sập đột ngột!)
    const speedPerSec = 1 / 3.0;
    if (gateProgress < targetProgress) {
      gateProgress = Math.min(targetProgress, gateProgress + dt * speedPerSec);
    } else if (gateProgress > targetProgress) {
      gateProgress = Math.max(targetProgress, gateProgress - dt * speedPerSec);
    }

    // Smoothstep easing tự nhiên
    const eased = gateProgress * gateProgress * (3 - 2 * gateProgress);
    const currentGateY = THREE.MathUtils.lerp(closedGateY, openGateY, eased);
    gateDoor.position.y = currentGateY;

    // Ty piston sáng bóng co/duỗi thẳng đứng, luôn gắn khít 2 tai móc trên đỉnh cửa van
    const topLugY = currentGateY + gateHeight * 0.5 + 0.16;
    const rodLen = Math.max(0.08, cylBottomY - topLugY);
    pistonRods.forEach((rod) => {
      rod.scale.y = rodLen;
      rod.position.y = topLugY + rodLen * 0.5;
    });

    // Bọt nước sủi nhẹ quanh ngưỡng cửa van khi đang chuyển động
    const moving = Math.abs(gateProgress - targetProgress) > 0.005;
    const targetSplash = moving ? 0.85 : state.gateClosed ? 0.35 : 0.18;
    splashMat.opacity = THREE.MathUtils.damp(splashMat.opacity, targetSplash, 4.5, dt);
    gateSplash.position.z = 0.35 + Math.sin(elapsed * 3.8) * 0.08;

    // Cập nhật màn hình mini đồng bộ Trạm Đo độ mặn
    if (Math.abs(state.canalSalinity - lastMiniSalinity) >= 0.05) {
      lastMiniSalinity = state.canalSalinity;
      drawMiniSensorScreen(miniScreen.ctx, miniScreen.texture, state.canalSalinity);
    }

    // Đèn cảnh báo vàng hình trụ trên nóc tủ: nhấp nháy khi độ mặn >= 0.5‰ hoặc cửa van đang chạy
    const warning = state.riverSalinity >= 0.5 || state.canalSalinity >= 0.5 || moving;
    if (warning) {
      const freq = state.riverSalinity >= 2.0 || moving ? 9.5 : 4.2;
      const blink = Math.sin(elapsed * freq) > -0.1;
      beaconMat.emissiveIntensity = blink ? 2.15 : 0.25;
      beaconMat.color.set(state.riverSalinity >= 2.0 && !state.gateClosed ? '#ff8800' : '#f59e0b');
    } else {
      beaconMat.emissiveIntensity = 0.18;
      beaconMat.color.set('#f59e0b');
    }

    // 2 phao dẫn luồng xanh (trái) - đỏ (phải) nhấp nhô theo sóng
    const tideOffset = THREE.MathUtils.clamp((state.outerWaterCm - 135) * 0.004, -0.06, 0.28);
    buoyGreen.group.position.y = 0.04 + tideOffset + Math.sin(elapsed * 2.2) * 0.06;
    buoyGreen.group.rotation.z = Math.sin(elapsed * 1.9 + 0.4) * 0.07;
    buoyGreen.group.rotation.x = Math.cos(elapsed * 1.6) * 0.05;
    buoyGreen.lampMat.emissiveIntensity = Math.sin(elapsed * 2.8) > 0.2 ? 1.5 : 0.25;

    buoyRed.group.position.y = 0.04 + tideOffset + Math.sin(elapsed * 2.1 + 1.1) * 0.06;
    buoyRed.group.rotation.z = Math.cos(elapsed * 1.85) * 0.07;
    buoyRed.group.rotation.x = Math.sin(elapsed * 1.65 + 0.5) * 0.05;
    buoyRed.lampMat.emissiveIntensity = Math.sin(elapsed * 2.8 + 1.5) > 0.2 ? 1.5 : 0.25;

    // 1 chiếc ghe gỗ nhỏ: đóng -> đậu chờ ngoài hai phao; mở -> trôi nhẹ vào/ra luồng cống
    const targetBoatZ = state.gateClosed
      ? 6.75 + Math.sin(elapsed * 0.7) * 0.18
      : 4.15 + Math.sin(elapsed * 0.45) * 1.35;
    boatZ = THREE.MathUtils.damp(boatZ, targetBoatZ, 1.4, dt);
    waitingBoat.group.position.z = boatZ;
    waitingBoat.group.position.x = 0.12 + Math.sin(elapsed * 0.55) * 0.22;
    waitingBoat.update(elapsed, dt, {
      rowSpeed: state.gateClosed ? 0.55 : 1.7,
      waveY: tideOffset + Math.sin(elapsed * 2.0 + 0.6) * 0.05,
    });

    // Đám lục bình trong kênh: hiện dần và trôi lững lờ khi cống đóng kín liên tục lâu
    const targetHyacinth = state.closedLong ? 1.0 : 0.0;
    hyacinthAlpha = THREE.MathUtils.damp(hyacinthAlpha, targetHyacinth, 1.8, dt);
    hyacinthGroup.visible = hyacinthAlpha > 0.02;
    if (hyacinthGroup.visible) {
      hyacinths.forEach((h, i) => {
        const s = hyacinthCoords[i][2] * hyacinthAlpha;
        h.mesh.scale.setScalar(s);
        h.mesh.position.x = h.baseX + Math.sin(elapsed * 0.45 + h.phase) * 0.25;
        h.mesh.position.z = h.baseZ + Math.cos(elapsed * 0.35 + h.phase) * 0.22;
        h.mesh.rotation.y = elapsed * 0.08 + h.phase;
      });
    }
  };

  return {
    group,
    waitingBoat,
    getWaitingBoatWorldPos: (out = _boatWorldPos) => waitingBoat.group.getWorldPosition(out),
    update,
    dispose: () => {
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // Bỏ qua lỗi giải phóng trùng lặp
        }
      });
    },
  };
}
