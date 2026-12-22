// Module dựng xuồng ba lá miền Tây truyền thống & nhân vật đứng chèo đôi mái chèo dài
// Bám sát ảnh thực tế sông nước Cần Thơ:
// - Thân xuồng cong vút hai đầu mũi/lái, vỏ gỗ dầu nâu sẫm, sạp ván & băng ghế ngang bên trong
// - Cặp cọc chèo gỗ dựng hai bên mạn gần lái + đôi mái chèo dài bắt chéo nhịp nhàng
// - Nhân vật dân làng (tái sử dụng tạo hình chibi bo tròn đồng bộ) đứng lái chèo xuồng theo nhịp sóng
// - Kèm sạp hàng/rổ bưởi cam hoặc bạn nhỏ ngồi mũi xuồng tạo sức sống cho dòng sông Hậu

import * as THREE from 'three';
import { createVillagerNPC, type ArticulatedCharacter } from './characters';

export interface XuongBaLaRig {
  group: THREE.Group;
  rower: ArticulatedCharacter;
  passenger?: ArticulatedCharacter;
  update: (
    elapsed: number,
    delta: number,
    opts: {
      rowSpeed?: number;
      waveY?: number;
      wavePhase?: number;
    }
  ) => void;
  dispose: () => void;
}

// Texture gỗ dầu lâu năm trên xuồng ba lá (màu nâu sẫm ấm, vân ván ngang mượt)
function createSampanWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#5a3a26');
  grad.addColorStop(0.5, '#472d1c');
  grad.addColorStop(1, '#362114');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Đường ghép 3 lá ván & sớ gỗ dọc
  ctx.fillStyle = 'rgba(20, 10, 4, 0.42)';
  ctx.fillRect(0, 74, 512, 5);
  ctx.fillRect(0, 178, 512, 5);

  for (let i = 0; i < 160; i++) {
    const y = (i * 17) % 256;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 88, 54, 0.14)' : 'rgba(28, 16, 8, 0.16)';
    ctx.fillRect(0, y, 512, 2 + (i % 3));
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

// Hình dáng cong chuẩn của xuồng ba lá tại hoành độ chuẩn hóa s ∈ [-1, 1]
function sampanProfileAt(s: number, halfLen: number, maxHalfBeam: number) {
  const x = s * halfLen;
  const edge = Math.max(0, 1 - s * s);
  const halfW = Math.pow(edge, 0.68) * maxHalfBeam;
  const botHalfW = halfW * 0.6;
  const yBot = Math.pow(Math.abs(s), 2.35) * 0.28 - 0.04;
  const yTop = 0.36 + Math.pow(Math.abs(s), 2.1) * 0.34;
  return { x, halfW, botHalfW, yBot, yTop };
}

// Dựng vỏ thân xuồng ba lá rỗng ruột có mũi/lái nhọn vểnh nhẹ
function createSampanHullGeometry(halfLen: number, maxHalfBeam: number): THREE.BufferGeometry {
  const segs = 26;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const s = u * 2 - 1;
    const { x, halfW, botHalfW, yBot, yTop } = sampanProfileAt(s, halfLen, maxHalfBeam);

    // 5 điểm mặt cắt ngang từ mạn trái -> đáy trái -> giữa đáy -> đáy phải -> mạn phải
    const pts: Array<[number, number, number, number]> = [
      [x, yTop, -halfW, 0.0],
      [x, yBot + 0.02, -botHalfW, 0.28],
      [x, yBot, 0, 0.5],
      [x, yBot + 0.02, botHalfW, 0.72],
      [x, yTop, halfW, 1.0],
    ];
    pts.forEach(([px, py, pz, v]) => {
      positions.push(px, py, pz);
      uvs.push(u, v);
    });
  }

  const stride = 5;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < stride - 1; j++) {
      const a = i * stride + j;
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

// Dựng viền be mạn xuồng (gunwale) uốn lượn dọc thân xuồng
function createGunwaleGeometry(
  halfLen: number,
  maxHalfBeam: number,
  side: -1 | 1
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const s = (i / 14) * 2 - 1;
    const { x, halfW, yTop } = sampanProfileAt(s, halfLen, maxHalfBeam);
    pts.push(new THREE.Vector3(x, yTop + 0.015, side * halfW));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 24, 0.032, 6, false);
}

// Tạo rổ cần xé tre đựng trái cây miền Tây đặt ở mũi xuồng
function createFruitBasket(
  track: <T extends { dispose: () => void }>(item: T) => T,
  x: number,
  y: number,
  z: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const basketMat = track(
    new THREE.MeshStandardMaterial({ color: '#c49a57', roughness: 0.9, flatShading: true })
  );
  const rimMat = track(new THREE.MeshStandardMaterial({ color: '#9c7338', roughness: 0.88 }));
  const basket = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.28, 0.21, 0.28, 12)),
    basketMat
  );
  basket.position.y = 0.14;
  basket.castShadow = true;
  g.add(basket);

  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.28, 0.025, 6, 14)), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.27;
  g.add(rim);

  const fruitColors = ['#7cb82f', '#eab308', '#f97316'];
  const fGeo = track(new THREE.SphereGeometry(0.085, 8, 6));
  const offsets: Array<[number, number, number]> = [
    [0, 0.3, 0],
    [0.12, 0.27, 0.06],
    [-0.12, 0.27, 0.05],
    [0.05, 0.27, -0.12],
    [-0.08, 0.27, -0.09],
  ];
  offsets.forEach(([fx, fy, fz], idx) => {
    const f = new THREE.Mesh(
      fGeo,
      track(
        new THREE.MeshStandardMaterial({
          color: fruitColors[idx % fruitColors.length],
          roughness: 0.45,
        })
      )
    );
    f.position.set(fx, fy, fz);
    g.add(f);
  });

  return g;
}

export interface XuongBaLaOptions {
  rowerVariant: 'auntie' | 'uncle' | 'farmer';
  cargo: 'fruit' | 'sack_and_fruit' | 'passenger';
  phase?: number;
  scale?: number;
  maxAnisotropy: number;
}

export function buildXuongBaLa(opts: XuongBaLaOptions): XuongBaLaRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const halfLen = 2.45;
  const maxHalfBeam = 0.58;
  const phase = opts.phase ?? 0;

  const group = new THREE.Group();
  group.name = 'xuong_ba_la_can_tho';
  if (opts.scale && opts.scale !== 1) {
    group.scale.setScalar(opts.scale);
  }

  const hullTex = track(createSampanWoodTexture(opts.maxAnisotropy));
  const hullMat = track(
    new THREE.MeshStandardMaterial({
      map: hullTex,
      roughness: 0.8,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const innerWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: '#7d593b',
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const oarWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: '#9e7448',
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  // 1. Vỏ thân xuồng ba lá cong mượt
  const hull = new THREE.Mesh(track(createSampanHullGeometry(halfLen, maxHalfBeam)), hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // 2. Viền be mạn xuồng hai bên
  [-1, 1].forEach((side) => {
    const rail = new THREE.Mesh(
      track(createGunwaleGeometry(halfLen, maxHalfBeam, side as -1 | 1)),
      innerWoodMat
    );
    rail.castShadow = true;
    group.add(rail);
  });

  // 3. Sạp ván sàn & 3 băng ghế ngang bên trong lòng xuồng
  const floorBoard = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.65, 0.045, 0.62)),
    innerWoodMat
  );
  floorBoard.position.set(0, 0.06, 0);
  floorBoard.receiveShadow = true;
  group.add(floorBoard);

  [
    [-1.25, 0.68],
    [0.05, 0.96],
    [1.18, 0.72],
  ].forEach(([bx, bw]) => {
    const bench = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.05, bw)), innerWoodMat);
    bench.position.set(bx, 0.28, 0);
    bench.receiveShadow = true;
    group.add(bench);
  });

  // 4. Cặp cọc chèo gỗ dựng hai bên mạn gần lái (đúng nét đặc trưng trong 2 ảnh mẫu!)
  const oarlockX = -0.78;
  const oarlockY = 0.88;
  const oarlockZ = 0.5;
  [-1, 1].forEach((side) => {
    const post = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.026, 0.032, 0.62, 7)),
      oarWoodMat
    );
    post.position.set(oarlockX, 0.58, side * oarlockZ);
    post.castShadow = true;
    group.add(post);

    // Chạc chữ U nhỏ đầu cọc giữ thân mái chèo
    const fork = new THREE.Mesh(track(new THREE.TorusGeometry(0.045, 0.012, 6, 10, Math.PI)), innerWoodMat);
    fork.position.set(oarlockX, oarlockY, side * oarlockZ);
    fork.rotation.z = Math.PI;
    group.add(fork);
  });

  // 5. Đôi mái chèo dài bắt chéo qua mạn xuồng (cán đưa lùi về tay người chèo, bản lá nhúng xuống nước)
  const buildOar = (side: -1 | 1): { yawPivot: THREE.Group; tiltPivot: THREE.Group } => {
    const yawPivot = new THREE.Group();
    yawPivot.position.set(oarlockX, oarlockY + 0.01, side * oarlockZ);
    yawPivot.rotation.y = side > 0 ? 0.45 : -0.45;
    group.add(yawPivot);

    const tiltPivot = new THREE.Group();
    tiltPivot.rotation.x = side > 0 ? 0.38 : -0.38;
    yawPivot.add(tiltPivot);

    // Thân chèo mảnh dài từ tay người chèo vươn chéo ra mặt sông
    const shaft = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.02, 0.024, 2.65, 7)),
      oarWoodMat
    );
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = side * 0.7;
    shaft.castShadow = true;
    tiltPivot.add(shaft);

    // Bản lá chèo dẹt nhúng chạm mặt sông
    const blade = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.022, 0.72)),
      innerWoodMat
    );
    blade.position.z = side * 2.02;
    blade.castShadow = true;
    tiltPivot.add(blade);

    return { yawPivot, tiltPivot };
  };
  const leftOar = buildOar(-1);
  const rightOar = buildOar(1);

  // 6. Nhân vật người chèo đứng vững ở phía lái (quay mặt về phía mũi +X)
  const rower = createVillagerNPC(opts.rowerVariant, opts.maxAnisotropy);
  rower.root.position.set(-1.32, 0.08, 0);
  rower.root.rotation.y = Math.PI / 2; // Quay mặt theo mũi xuồng +X
  rower.root.scale.setScalar(0.88);
  group.add(rower.root);
  track(rower);

  // 7. Hàng hóa / bạn nhỏ ngồi mũi xuồng giống ảnh sông nước Cần Thơ
  let passenger: ArticulatedCharacter | undefined;
  if (opts.cargo === 'fruit') {
    group.add(createFruitBasket(track, 0.82, 0.08, 0.06));
    group.add(createFruitBasket(track, 1.32, 0.1, -0.1));
  } else if (opts.cargo === 'sack_and_fruit') {
    const sack = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.28, 12, 10)),
      track(new THREE.MeshStandardMaterial({ color: '#ede8da', roughness: 0.92 }))
    );
    sack.scale.set(1.25, 0.82, 0.95);
    sack.position.set(0.55, 0.25, 0.05);
    sack.castShadow = true;
    group.add(sack);
    group.add(createFruitBasket(track, 1.25, 0.1, 0.0));
  } else {
    passenger = createVillagerNPC(
      opts.rowerVariant === 'auntie' ? 'farmer' : 'auntie',
      opts.maxAnisotropy
    );
    // Nhân vật ngồi thấp gọn ở mũi xuồng ngắm sông
    passenger.root.position.set(0.68, -0.12, 0.02);
    passenger.root.rotation.y = Math.PI / 2;
    passenger.root.scale.setScalar(0.72);
    passenger.leftLegPivot.rotation.x = -1.1;
    passenger.rightLegPivot.rotation.x = -1.1;
    group.add(passenger.root);
    track(passenger);
    group.add(createFruitBasket(track, 1.35, 0.1, 0.0));
  }

  // Hoạt ảnh chèo đôi mái chèo nhịp nhàng đồng bộ với thân người & cánh tay
  const update: XuongBaLaRig['update'] = (elapsed, delta, uOpts) => {
    const rowSpeed = uOpts.rowSpeed ?? 2.3;
    const t = elapsed * rowSpeed + phase;
    const stroke = Math.sin(t);
    const dip = Math.cos(t);

    // Đu đưa nhẹ mũi/lái xuồng theo sóng sông
    group.position.y = (uOpts.waveY ?? 0) + 0.02;
    group.rotation.z = Math.sin(elapsed * 2.0 + phase) * 0.045 + stroke * 0.015;
    group.rotation.x = Math.cos(elapsed * 1.6 + phase) * 0.03;

    // Xoay & nhúng đôi mái chèo dài đối xứng hai bên mạn xuồng quanh góc chéo tự nhiên
    leftOar.yawPivot.rotation.y = -0.45 + stroke * 0.34;
    leftOar.tiltPivot.rotation.x = -0.38 + dip * 0.09;

    rightOar.yawPivot.rotation.y = 0.45 - stroke * 0.34;
    rightOar.tiltPivot.rotation.x = 0.38 - dip * 0.09;

    // Nhân vật cập nhật chớp mắt / thở nền trước khi ghi đè tư thế tay & lưng chèo xuồng
    rower.updateAnimation(elapsed, delta, { isSpeaking: false });
    rower.bodyBounce.rotation.x = 0.08 + stroke * 0.15;
    rower.bodyBounce.position.y = Math.abs(stroke) * 0.025;
    rower.leftArmPivot.rotation.x = -0.95 - stroke * 0.36;
    rower.leftArmPivot.rotation.z = -0.18;
    rower.rightArmPivot.rotation.x = -0.95 - stroke * 0.36;
    rower.rightArmPivot.rotation.z = 0.18;
    rower.headGroup.rotation.x = -stroke * 0.06;

    if (passenger) {
      passenger.updateAnimation(elapsed, delta, { isSpeaking: false });
      passenger.leftLegPivot.rotation.x = -1.1;
      passenger.rightLegPivot.rotation.x = -1.1;
      passenger.headGroup.rotation.y = Math.sin(elapsed * 0.8 + phase) * 0.28;
    }
  };

  return {
    group,
    rower,
    passenger,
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
