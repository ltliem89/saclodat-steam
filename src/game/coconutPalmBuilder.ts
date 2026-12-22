// Module dựng cây dừa miền Tây 3D chân thực bám sát hình minh họa:
// - Thân dừa cong mềm, gốc loe bám đất có bụi cỏ xanh & vân đốt ngang nổi rõ
// - Bẹ mo nâu ôm cổ ngọn dừa & buồng 6 trái dừa xanh bóng treo tự nhiên dưới tán
// - 12 tàu dừa lông vũ cong vút chia 3 tầng (non vươn lên, giữa tỏa rộng, già rủ mềm)
//   dùng CanvasTexture alpha-cutout sắc nét (đổ bóng thật, không lỗi alpha sorting)
// - Toàn bộ cây dừa dùng chung texture & material để tối ưu FPS học sinh

import * as THREE from 'three';

export interface CoconutPalmAssets {
  createPalm: (
    x: number,
    y: number,
    z: number,
    height?: number,
    leanX?: number,
    leanZ?: number
  ) => { group: THREE.Group; crown: THREE.Group };
  dispose: () => void;
}

// Texture thân dừa vàng nâu ấm có các đốt lá ngang nổi bật đúng như ảnh mẫu
function createCoconutBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Gradient ấm từ gốc sẫm nâu lên thân vàng nâu nhạt
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 1024);
  baseGrad.addColorStop(0, '#9f7044');
  baseGrad.addColorStop(0.55, '#b88856');
  baseGrad.addColorStop(0.85, '#9d6d40');
  baseGrad.addColorStop(1, '#6f4826');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 1024);

  // Sớ dọc vỏ gỗ tự nhiên
  for (let i = 0; i < 180; i++) {
    const x = (i * 19) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(72,44,20,0.1)' : 'rgba(235,204,158,0.1)';
    ctx.fillRect(x, 0, 2 + (i % 3), 1024);
  }

  // Các vòng đốt sẹo lá ngang đặc trưng của cây dừa
  const rings = 36;
  const stepY = 1024 / rings;
  for (let r = 0; r < rings; r++) {
    const y = r * stepY;
    const wobble = Math.sin(r * 1.9) * 2.5;

    // Khe bóng tối dưới gờ đốt
    ctx.fillStyle = 'rgba(66, 39, 17, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, y + wobble + 5);
    ctx.quadraticCurveTo(128, y + wobble + 11, 256, y + wobble + 5);
    ctx.lineTo(256, y + wobble + 11);
    ctx.quadraticCurveTo(128, y + wobble + 16, 0, y + wobble + 11);
    ctx.closePath();
    ctx.fill();

    // Gờ đốt sáng màu bên trên
    ctx.fillStyle = 'rgba(230, 192, 138, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, y + wobble);
    ctx.quadraticCurveTo(128, y + wobble + 5, 256, y + wobble);
    ctx.lineTo(256, y + wobble + 5);
    ctx.quadraticCurveTo(128, y + wobble + 10, 0, y + wobble + 5);
    ctx.closePath();
    ctx.fill();

    // Chấm sẹo nhỏ trên từng đốt
    for (let s = 0; s < 5; s++) {
      const sx = ((r * 53 + s * 49) % 240) + 8;
      ctx.fillStyle = 'rgba(84, 51, 22, 0.28)';
      ctx.fillRect(sx, y + wobble + 13, 14, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

// Texture tàu dừa lông vũ sắc nét (alpha-cutout RGBA) với sống lá vàng xanh & hàng chục lá chét nhọn
function createPalmFrondTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;

  // 1. Vẽ cuống lá & sống lá chính chạy dọc giữa (v=0 ở đáy canvas là tip? Lật đúng theo Plane UV!)
  // Quy ước: y = h là gốc tàu lá (v = 0), y = 0 là ngọn tàu lá (v = 1)
  const stemGrad = ctx.createLinearGradient(0, h, 0, 20);
  stemGrad.addColorStop(0, '#809b28');
  stemGrad.addColorStop(0.5, '#a8c632');
  stemGrad.addColorStop(1, '#bfe048');
  ctx.strokeStyle = stemGrad;
  ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const t0 = i / 40;
    const t1 = (i + 1) / 40;
    const y0 = h - t0 * (h - 24);
    const y1 = h - t1 * (h - 24);
    ctx.lineWidth = Math.max(2.2, (1 - t0) * 18);
    ctx.beginPath();
    ctx.moveTo(cx, y0);
    ctx.lineTo(cx, y1);
    ctx.stroke();
  }

  // 2. Vẽ 42 cặp lá chét mảnh nhọn mọc đối xứng hai bên sống lá
  const leafletPairs = 42;
  for (let i = 0; i < leafletPairs; i++) {
    const t = 0.08 + (i / (leafletPairs - 1)) * 0.90; // t=0 gốc, t=1 ngọn
    const baseY = h * (1 - t);

    // Đường bao chiều dài lá chét (nhỏ ở gốc, phình rộng giữa tàu, vuốt nhọn ở ngọn)
    const envelope = Math.pow(Math.sin(Math.pow((t - 0.06) / 0.94, 0.72) * Math.PI), 0.78);
    const leafLen = 28 + envelope * 222;
    const baseHalfW = 4.2 + envelope * 7.8;

    [-1, 1].forEach((side) => {
      const jitter = Math.sin(i * 4.3 + side * 2.1) * 0.05;
      const len = leafLen * (0.94 + jitter);
      const angle = (0.36 + t * 0.56) * Math.PI * 0.5; // Lá gần gốc xòe ngang, gần ngọn vươn về trước
      const tipX = cx + side * Math.sin(angle + 0.35) * len;
      const tipY = baseY - Math.cos(angle + 0.28) * len * 0.74 - 16 * (1 - t * 0.35);

      const ctrlX = cx + side * len * 0.52;
      const ctrlY = baseY - len * 0.34 - (1 - t) * 12;

      // Màu chuyển từ xanh đậm gần sống lá sang xanh non tươi ánh vàng nơi đầu lá
      const grad = ctx.createLinearGradient(cx, baseY, tipX, tipY);
      if ((i + (side > 0 ? 1 : 0)) % 3 === 0) {
        grad.addColorStop(0, '#276b18');
        grad.addColorStop(0.42, '#419422');
        grad.addColorStop(0.84, '#6fb82f');
        grad.addColorStop(1, '#92d13d');
      } else {
        grad.addColorStop(0, '#2d7a1d');
        grad.addColorStop(0.45, '#4ca22a');
        grad.addColorStop(0.85, '#78be35');
        grad.addColorStop(1, '#9cd645');
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, baseY + baseHalfW * 0.55);
      ctx.quadraticCurveTo(ctrlX, ctrlY + baseHalfW * 0.65, tipX, tipY);
      ctx.quadraticCurveTo(ctrlX, ctrlY - baseHalfW * 0.75, cx, baseY - baseHalfW * 0.6);
      ctx.closePath();
      ctx.fill();

      // Gân sáng mảnh chạy giữa mỗi lá chét giúp tán dừa bắt nắng rõ rệt
      ctx.strokeStyle = 'rgba(182, 224, 92, 0.55)';
      ctx.lineWidth = Math.max(0.8, envelope * 1.4);
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();
    });
  }

  // Chóp nhọn lá cuối ngọn
  ctx.fillStyle = '#7ac232';
  ctx.beginPath();
  ctx.moveTo(cx - 5, 36);
  ctx.lineTo(cx, 2);
  ctx.lineTo(cx + 5, 36);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

// Tạo tàu dừa 3D cong vút tự nhiên, mặt cắt gập chữ V mềm để nhìn đẹp từ mọi góc
function createArchedFrondGeometry(
  length: number,
  width: number,
  archRise: number,
  tipDroop: number,
  vFold: number
): THREE.BufferGeometry {
  const segLen = 12;
  const segW = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segLen; iz++) {
    const t = iz / segLen; // 0 gốc -> 1 ngọn
    const z = t * length;
    const archY = Math.sin(t * Math.PI * 0.76) * archRise - Math.pow(t, 2.25) * tipDroop;
    const foldAmt = vFold * (0.35 + 0.65 * Math.sin(t * Math.PI));

    for (let ix = 0; ix <= segW; ix++) {
      const u = ix / segW; // 0..1
      const side = (u - 0.5) * 2; // -1..+1
      const x = side * (width * 0.5);
      // Gập chữ V rủ hai cánh lá chét xuống tự nhiên hai bên sống lá
      const y = archY - Math.abs(side) * foldAmt;
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  const stride = segW + 1;
  for (let iz = 0; iz < segLen; iz++) {
    for (let ix = 0; ix < segW; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Tạo thân dừa cong mềm có gốc loe và vòng đốt nổi nhẹ 3D
function createCurvedTrunkGeometry(
  height: number,
  leanX: number,
  leanZ: number
): { geometry: THREE.BufferGeometry; topPoint: THREE.Vector3 } {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(leanX * 0.12, height * 0.3, leanZ * 0.12),
    new THREE.Vector3(leanX * 0.48, height * 0.64, leanZ * 0.48),
    new THREE.Vector3(leanX * 1.05, height, leanZ * 1.05),
  ]);

  const hSegs = 22;
  const rSegs = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= hSegs; iy++) {
    const t = iy / hSegs;
    const p = curve.getPointAt(t);

    // Gốc loe mềm như ảnh mẫu, thân thon dần lên đỉnh + gợn đốt ngang nhẹ
    const flare = Math.pow(Math.max(0, 1 - t / 0.16), 2.1) * 0.14;
    const ringBump = Math.sin(t * 28 * Math.PI) * 0.008;
    const radius = THREE.MathUtils.lerp(0.225, 0.115, Math.pow(t, 0.8)) + flare + ringBump;

    for (let ix = 0; ix <= rSegs; ix++) {
      const u = ix / rSegs;
      const ang = u * Math.PI * 2;
      positions.push(p.x + Math.cos(ang) * radius, p.y, p.z + Math.sin(ang) * radius);
      uvs.push(u, t);
    }
  }

  const stride = rSegs + 1;
  for (let iy = 0; iy < hSegs; iy++) {
    for (let ix = 0; ix < rSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return { geometry, topPoint: curve.getPointAt(1) };
}

export function createCoconutPalmAssets(maxAnisotropy: number): CoconutPalmAssets {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const barkTex = track(createCoconutBarkTexture(maxAnisotropy));
  const frondTex = track(createPalmFrondTexture(maxAnisotropy));

  const barkMat = track(
    new THREE.MeshStandardMaterial({
      map: barkTex,
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  // Vật liệu alphaTest giúp lá dừa lông vũ sắc nét & đổ bóng thật xuống đất/sông
  const frondUpperMat = track(
    new THREE.MeshStandardMaterial({
      map: frondTex,
      color: '#eaf7bf',
      alphaTest: 0.36,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const frondMidMat = track(
    new THREE.MeshStandardMaterial({
      map: frondTex,
      color: '#ffffff',
      alphaTest: 0.36,
      roughness: 0.65,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const frondLowerMat = track(
    new THREE.MeshStandardMaterial({
      map: frondTex,
      color: '#d4ecc4',
      alphaTest: 0.36,
      roughness: 0.7,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const sheathMat = track(
    new THREE.MeshStandardMaterial({
      color: '#7a5230',
      roughness: 0.9,
      side: THREE.DoubleSide,
      flatShading: true,
    })
  );
  const coconutMat = track(
    new THREE.MeshStandardMaterial({
      color: '#6eb22d',
      roughness: 0.36,
      metalness: 0.04,
    })
  );
  const coconutTipMat = track(
    new THREE.MeshStandardMaterial({
      color: '#5a7828',
      roughness: 0.6,
    })
  );
  const grassBladeMat = track(
    new THREE.MeshStandardMaterial({
      color: '#55a62b',
      roughness: 0.75,
      side: THREE.DoubleSide,
      flatShading: true,
    })
  );

  // 3 dáng tàu dừa dùng chung (tầng non trên, tầng giữa tỏa rộng, tầng dưới rủ mềm)
  const upperFrondGeo = track(createArchedFrondGeometry(2.35, 1.38, 1.25, 0.72, 0.24));
  const midFrondGeo = track(createArchedFrondGeometry(3.1, 1.65, 1.05, 1.48, 0.34));
  const lowerFrondGeo = track(createArchedFrondGeometry(2.75, 1.52, 0.56, 2.05, 0.38));

  // Dáng trái dừa bầu dục tròn đầy & bẹ mo dừa nâu
  const coconutGeo = track(new THREE.SphereGeometry(0.175, 12, 10));
  coconutGeo.scale(0.95, 1.15, 0.95);
  const coconutCapGeo = track(new THREE.ConeGeometry(0.06, 0.08, 6));

  const sheathGeo = track(new THREE.ConeGeometry(0.08, 0.62, 5));
  sheathGeo.translate(0, 0.31, 0);

  // Lá cỏ nhọn mọc quanh gốc dừa
  const grassGeo = track(new THREE.ConeGeometry(0.065, 0.52, 3));
  grassGeo.translate(0, 0.26, 0);
  grassGeo.rotateX(0.55);

  const createPalm: CoconutPalmAssets['createPalm'] = (
    x,
    y,
    z,
    height = 5.6,
    leanX = 0.25,
    leanZ = 0.08
  ) => {
    const group = new THREE.Group();
    group.name = 'cay_dua_mien_tay';
    group.position.set(x, y, z);

    // 1. Thân dừa cong có vòng đốt & gốc loe
    const { geometry: trunkGeo, topPoint } = createCurvedTrunkGeometry(height, leanX, leanZ);
    track(trunkGeo);
    const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    group.add(trunkMesh);

    // 2. Bụi cỏ xanh tươi ôm quanh gốc dừa
    const grassCount = 12;
    for (let i = 0; i < grassCount; i++) {
      const ang = (i / grassCount) * Math.PI * 2 + (x * 0.3);
      const blade = new THREE.Mesh(grassGeo, grassBladeMat);
      blade.position.set(Math.cos(ang) * 0.28, 0.0, Math.sin(ang) * 0.28);
      blade.rotation.y = -ang + Math.PI / 2;
      blade.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.22;
      const sc = 0.72 + (i % 3) * 0.24;
      blade.scale.set(sc, sc * (0.9 + (i % 2) * 0.25), sc);
      group.add(blade);
    }

    // 3. Đỉnh tán dừa (group riêng để đung đưa theo gió sông)
    const crown = new THREE.Group();
    crown.position.copy(topPoint);
    crown.position.y -= 0.08;
    group.add(crown);

    // Bẹ mo dừa nâu ôm sát chân các tàu lá
    for (let b = 0; b < 8; b++) {
      const ang = (b / 8) * Math.PI * 2;
      const bract = new THREE.Mesh(sheathGeo, sheathMat);
      bract.position.set(Math.cos(ang) * 0.1, -0.18, Math.sin(ang) * 0.1);
      bract.rotation.y = -ang;
      bract.rotation.z = -0.85 - (b % 2) * 0.22;
      crown.add(bract);
    }

    // Buồng 6 trái dừa xanh tươi bóng mượt treo ngay dưới tán lá
    const coconutOffsets: Array<[number, number, number, number]> = [
      [0.24, -0.26, 0.12, 0.22],
      [0.06, -0.34, 0.24, -0.18],
      [-0.22, -0.25, 0.16, 0.15],
      [-0.18, -0.32, -0.2, -0.2],
      [0.14, -0.38, -0.22, 0.25],
      [0.02, -0.48, 0.04, 0.05],
    ];
    coconutOffsets.forEach(([cx, cy, cz, tilt]) => {
      const nut = new THREE.Mesh(coconutGeo, coconutMat);
      nut.position.set(cx, cy, cz);
      nut.rotation.z = tilt;
      nut.castShadow = true;
      crown.add(nut);

      const cap = new THREE.Mesh(coconutCapGeo, coconutTipMat);
      cap.position.set(0, 0.19, 0);
      nut.add(cap);
    });

    // Tầng 1: 4 tàu lá non vươn lên trên
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.35;
      const frond = new THREE.Mesh(upperFrondGeo, frondUpperMat);
      frond.rotation.y = ang;
      frond.rotation.x = -0.28 - (i % 2) * 0.08;
      frond.position.y = 0.08;
      frond.castShadow = true;
      crown.add(frond);
    }

    // Tầng 2: 4 tàu lá trưởng thành xòe rộng cong vút đẹp mắt
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.95;
      const frond = new THREE.Mesh(midFrondGeo, frondMidMat);
      frond.rotation.y = ang;
      frond.rotation.x = 0.02 + (i % 2) * 0.06;
      frond.position.y = 0.02;
      frond.castShadow = true;
      crown.add(frond);
    }

    // Tầng 3: 4 tàu lá dưới rủ cong mềm ôm lấy buồng dừa
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.1;
      const frond = new THREE.Mesh(lowerFrondGeo, frondLowerMat);
      frond.rotation.y = ang;
      frond.rotation.x = 0.16 + (i % 2) * 0.06;
      frond.position.y = -0.04;
      frond.castShadow = true;
      crown.add(frond);
    }

    return { group, crown };
  };

  return {
    createPalm,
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
