// Module dựng toàn bộ nhân vật 3D phong cách chibi bo tròn (~1:3.5)
// Dùng SphereGeometry, CapsuleGeometry, CylinderGeometry, LatheGeometry
// với khớp THREE.Group phân cấp (cổ/đầu, vai/tay/bàn tay, hông/chân/dép) và đổ bóng tiếp xúc.
// Dễ dàng thay thế sau này bằng file .glb cho từng slot nhân vật.

import * as THREE from 'three';
import type { PlayerAppearance } from './types';
import { createContactShadowTexture, createKhanRanTexture, createNonLaTexture } from './textures';

export interface ArticulatedCharacter {
  root: THREE.Group;
  bodyBounce: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  blinkOffset: number;
  footRingMat?: THREE.MeshBasicMaterial;
  // Cập nhật tạo hình trực tiếp cho nhân vật người chơi
  applyAppearance?: (appearance: PlayerAppearance) => void;
  updateAnimation: (
    elapsed: number,
    delta: number,
    opts: {
      isWalking?: boolean;
      walkSpeed?: number;
      isSpeaking?: boolean;
      pointTargetAngle?: number;
      highlight?: boolean;
    }
  ) => void;
  dispose: () => void;
}

// Tạo đường cong Nón lá mượt bằng LatheGeometry
function createNonLaGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.37),
    new THREE.Vector2(0.11, 0.31),
    new THREE.Vector2(0.28, 0.21),
    new THREE.Vector2(0.47, 0.09),
    new THREE.Vector2(0.61, 0.0),
    new THREE.Vector2(0.6, -0.025),
    new THREE.Vector2(0.45, 0.065),
    new THREE.Vector2(0.18, 0.22),
    new THREE.Vector2(0.0, 0.32),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

// Tạo Nón tai bèo miền Tây mềm mại bằng LatheGeometry
function createTaiBeoHatGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.27),
    new THREE.Vector2(0.14, 0.26),
    new THREE.Vector2(0.26, 0.22),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.34, 0.06),
    new THREE.Vector2(0.49, 0.01),
    new THREE.Vector2(0.56, -0.04),
    new THREE.Vector2(0.54, -0.06),
    new THREE.Vector2(0.33, 0.03),
    new THREE.Vector2(0.29, 0.14),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

// Tạo vạt áo bà ba hơi loe nhẹ ở gấu bằng LatheGeometry (dáng mềm mại, không khối hộp)
function createAoBaBaGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.33, 0.0),
    new THREE.Vector2(0.31, 0.14),
    new THREE.Vector2(0.27, 0.34),
    new THREE.Vector2(0.29, 0.56),
    new THREE.Vector2(0.24, 0.66),
    new THREE.Vector2(0.12, 0.7),
    new THREE.Vector2(0.0, 0.7),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

// Tạo ống quần bà ba bo mềm
function createLegGeometry(): THREE.CapsuleGeometry {
  return new THREE.CapsuleGeometry(0.105, 0.28, 6, 12);
}

interface BuildCharacterConfig {
  name: string;
  shirtColor: string;
  pantsColor: string;
  skinColor?: string;
  hairColor?: string;
  hatType: 'non_la' | 'tai_beo' | 'none';
  hatColor?: string;
  hairStyle: 'short' | 'ponytail' | 'elder';
  hasScarf?: boolean;
  hasBeard?: boolean;
  hasBackpack?: boolean;
  hasSatchel?: boolean;
  hasFootRing?: boolean;
  footRingColor?: string;
  scale?: number;
  rolledCuffs?: boolean;
  maxAnisotropy: number;
}

function buildStylizedCharacter(cfg: BuildCharacterConfig): ArticulatedCharacter {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  root.name = cfg.name;
  const baseScale = cfg.scale ?? 1.0;
  root.scale.setScalar(baseScale);

  // Texture dùng chung cho nhân vật
  const nonLaTex = track(createNonLaTexture(cfg.maxAnisotropy));
  const khanRanTex = track(createKhanRanTexture(cfg.maxAnisotropy));
  const shadowTex = track(createContactShadowTexture());

  // Bóng tiếp xúc tròn mềm dưới chân giúp nhân vật bám chặt mặt đất
  const shadowMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.18, 1.18)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.58,
      })
    )
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);

  // Vòng sáng định vị mảnh dưới chân (nếu có)
  let footRingMat: THREE.MeshBasicMaterial | undefined;
  if (cfg.hasFootRing) {
    footRingMat = track(
      new THREE.MeshBasicMaterial({
        color: cfg.footRingColor ?? '#14b8a6',
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(track(new THREE.RingGeometry(0.56, 0.67, 36)), footRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    root.add(ring);
  }

  // Vật liệu ấm, nhám tự nhiên (tránh bóng nhựa giả)
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: cfg.skinColor ?? '#f0c49d',
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const shirtMat = track(
    new THREE.MeshStandardMaterial({
      color: cfg.shirtColor,
      roughness: 0.82,
      metalness: 0.03,
    })
  );
  const shirtTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.shirtColor).offsetHSL(0, 0.02, -0.1),
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const pantsMat = track(
    new THREE.MeshStandardMaterial({
      color: cfg.pantsColor,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: cfg.hairColor ?? '#2a211d',
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const sandalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#5d3e28',
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  const scarfMat = track(
    new THREE.MeshStandardMaterial({
      map: khanRanTex,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const buttonMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.45,
      metalness: 0.08,
    })
  );

  // Nhóm nhún thở & bước đi
  const bodyBounce = new THREE.Group();
  root.add(bodyBounce);

  // --- CHÂN & DÉP (khớp hông) ---
  const legGeo = track(createLegGeometry());
  const sandalSoleGeo = track(new THREE.BoxGeometry(0.18, 0.045, 0.28));
  const sandalStrapGeo = track(new THREE.TorusGeometry(0.088, 0.022, 6, 12, Math.PI));

  const buildLeg = (sideX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sideX, 0.56, 0);

    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.y = -0.22;
    leg.castShadow = true;
    leg.receiveShadow = true;
    pivot.add(leg);

    // Gấu quần xắn nhẹ (nếu là học sinh / lội ruộng)
    if (cfg.rolledCuffs) {
      const cuff = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.118, 0.116, 0.075, 14)),
        shirtTrimMat
      );
      cuff.position.y = -0.4;
      pivot.add(cuff);
    }

    // Cổ chân da & bàn chân mang dép quai
    const ankle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.068, 0.068, 0.1, 10)),
      skinMat
    );
    ankle.position.y = -0.46;
    pivot.add(ankle);

    const foot = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.09, 10, 8)),
      skinMat
    );
    foot.scale.set(0.95, 0.58, 1.38);
    foot.position.set(0, -0.51, 0.05);
    pivot.add(foot);

    const sole = new THREE.Mesh(sandalSoleGeo, sandalMat);
    sole.position.set(0, -0.54, 0.05);
    sole.castShadow = true;
    pivot.add(sole);

    const strap = new THREE.Mesh(sandalStrapGeo, sandalMat);
    strap.position.set(0, -0.51, 0.055);
    strap.rotation.x = Math.PI * 0.12;
    pivot.add(strap);

    bodyBounce.add(pivot);
    return pivot;
  };

  const leftLegPivot = buildLeg(-0.145);
  const rightLegPivot = buildLeg(0.145);

  // --- THÂN ÁO BÀ BA / ÁO TRẺ TRUNG (Lathe mềm mại) ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.46;
  bodyBounce.add(torsoGroup);

  const torso = new THREE.Mesh(track(createAoBaBaGeometry()), shirtMat);
  torso.scale.set(1.04, 1.0, 0.84);
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  // Cổ áo đứng nhẹ
  const collar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.135, 0.15, 0.09, 16)),
    shirtTrimMat
  );
  collar.position.set(0, 0.68, 0.0);
  torsoGroup.add(collar);

  // Hàng cúc giữa ngực + đường xẻ tà hai bên
  const buttonGeo = track(new THREE.SphereGeometry(0.022, 8, 6));
  for (let i = 0; i < 4; i++) {
    const btn = new THREE.Mesh(buttonGeo, buttonMat);
    btn.position.set(0, 0.56 - i * 0.115, 0.24 - i * 0.005);
    torsoGroup.add(btn);
  }
  const splitGeo = track(new THREE.BoxGeometry(0.025, 0.22, 0.12));
  [-0.31, 0.31].forEach((sx) => {
    const splitLine = new THREE.Mesh(splitGeo, pantsMat);
    splitLine.position.set(sx, 0.11, 0);
    torsoGroup.add(splitLine);
  });

  // Khăn rằn Nam Bộ vắt ngang vai mềm mại
  if (cfg.hasScarf) {
    const scarfRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.21, 0.055, 10, 22)),
      scarfMat
    );
    scarfRing.position.set(0, 0.64, 0.01);
    scarfRing.rotation.x = Math.PI / 2 - 0.12;
    scarfRing.scale.set(1.06, 0.92, 1.0);
    scarfRing.castShadow = true;
    torsoGroup.add(scarfRing);

    const scarfTailL = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.048, 0.26, 6, 8)),
      scarfMat
    );
    scarfTailL.scale.set(1.2, 1.0, 0.42);
    scarfTailL.position.set(0.11, 0.44, 0.22);
    scarfTailL.rotation.z = -0.16;
    scarfTailL.rotation.x = -0.18;
    torsoGroup.add(scarfTailL);

    const scarfTailR = scarfTailL.clone();
    scarfTailR.position.set(-0.1, 0.47, 0.22);
    scarfTailR.rotation.z = 0.2;
    torsoGroup.add(scarfTailR);
  }

  // Ba lô nhỏ sau lưng hoặc túi đeo chéo sổ tay cho nhân vật người chơi
  if (cfg.hasBackpack) {
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.38, -0.27);
    const packMat = track(
      new THREE.MeshStandardMaterial({ color: '#c87d4b', roughness: 0.78, metalness: 0.04 })
    );
    const packTrimMat = track(
      new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.85, metalness: 0.04 })
    );
    const packBody = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.18, 0.22, 8, 12)), packMat);
    packBody.scale.set(1.12, 1.0, 0.65);
    packBody.castShadow = true;
    packGroup.add(packBody);

    const pocket = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.16, 0.09)), packTrimMat);
    pocket.position.set(0, -0.07, -0.09);
    packGroup.add(pocket);

    // Dây quai ba lô vòng qua vai
    [-0.14, 0.14].forEach((sx) => {
      const strap = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.19, 0.025, 6, 16, Math.PI * 1.15)),
        packTrimMat
      );
      strap.position.set(sx, 0.12, 0.22);
      strap.rotation.y = Math.PI / 2;
      strap.rotation.x = 0.3;
      packGroup.add(strap);
    });
    torsoGroup.add(packGroup);
  }

  if (cfg.hasSatchel) {
    const strap = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.32, 0.024, 6, 22)),
      track(new THREE.MeshStandardMaterial({ color: '#784e2e', roughness: 0.85 }))
    );
    strap.position.set(0, 0.4, 0.02);
    strap.rotation.z = 0.68;
    strap.rotation.y = 0.2;
    strap.scale.set(0.95, 1.08, 0.82);
    torsoGroup.add(strap);
  }

  // --- VAI, CÁNH TAY & BÀN TAY BO TRÒN ---
  const buildArm = (sideX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sideX, 0.6, 0);

    const shoulder = new THREE.Mesh(track(new THREE.SphereGeometry(0.095, 12, 10)), shirtMat);
    shoulder.castShadow = true;
    pivot.add(shoulder);

    const sleeve = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.082, 0.21, 6, 12)),
      shirtMat
    );
    sleeve.position.y = -0.15;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    // Gấu tay áo xắn nhẹ
    const cuff = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.088, 0.084, 0.055, 12)),
      shirtTrimMat
    );
    cuff.position.y = -0.26;
    pivot.add(cuff);

    const forearm = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.062, 0.14, 6, 10)),
      skinMat
    );
    forearm.position.y = -0.34;
    pivot.add(forearm);

    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.072, 10, 8)), skinMat);
    hand.position.set(0, -0.44, 0.015);
    hand.castShadow = true;
    pivot.add(hand);

    torsoGroup.add(pivot);
    return pivot;
  };

  const leftArmPivot = buildArm(-0.33);
  const rightArmPivot = buildArm(0.33);

  // --- KHỚP CỔ & ĐẦU CHIBI BO TRÒN ---
  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.115, 0.11, 12)),
    skinMat
  );
  neck.position.y = 0.72;
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.07, 0);
  torsoGroup.add(headGroup);

  // Đầu hơi bầu dục mềm mại
  const headMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.34, 24, 18)), skinMat);
  headMesh.scale.set(1.04, 0.98, 0.96);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Hai tai nhỏ
  [-0.33, 0.33].forEach((ex) => {
    const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.072, 10, 8)), skinMat);
    ear.position.set(ex, -0.02, -0.01);
    ear.scale.set(0.55, 0.9, 0.75);
    headGroup.add(ear);
  });

  // Mũi nhỏ xinh
  const nose = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 10, 8)), skinMat);
  nose.position.set(0, -0.025, 0.325);
  nose.scale.set(1.05, 0.85, 0.9);
  headGroup.add(nose);

  // Mắt tròn có tròng đen + chấm sáng trắng lấp lánh
  const eyeWhiteMat = track(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const eyeIrisMat = track(new THREE.MeshBasicMaterial({ color: '#1e1b18' }));

  const buildEye = (ex: number) => {
    const eyePivot = new THREE.Mesh(track(new THREE.SphereGeometry(0.056, 12, 10)), eyeIrisMat);
    eyePivot.scale.set(0.95, 1.12, 0.55);
    eyePivot.position.set(ex, 0.035, 0.295);

    const glint = new THREE.Mesh(track(new THREE.SphereGeometry(0.019, 8, 6)), eyeWhiteMat);
    glint.position.set(0.018, 0.022, 0.042);
    eyePivot.add(glint);

    const glint2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.01, 6, 6)), eyeWhiteMat);
    glint2.position.set(-0.018, -0.018, 0.042);
    eyePivot.add(glint2);

    headGroup.add(eyePivot);
    return eyePivot;
  };
  const leftEye = buildEye(-0.115);
  const rightEye = buildEye(0.115);

  // Lông mày dịu hiền
  const browMat = track(
    new THREE.MeshStandardMaterial({
      color: cfg.hairStyle === 'elder' ? '#6b7280' : '#2a211d',
      roughness: 0.9,
    })
  );
  [-0.115, 0.115].forEach((bx) => {
    const brow = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.015, 0.072, 4, 6)), browMat);
    brow.position.set(bx, 0.135, 0.285);
    brow.rotation.z = Math.PI / 2 + (bx < 0 ? 0.12 : -0.12);
    headGroup.add(brow);
  });

  // Má hồng nhẹ
  const cheekMat = track(
    new THREE.MeshBasicMaterial({
      color: '#f29ea0',
      transparent: true,
      opacity: 0.42,
    })
  );
  [-0.195, 0.195].forEach((cx) => {
    const cheek = new THREE.Mesh(track(new THREE.SphereGeometry(0.056, 10, 8)), cheekMat);
    cheek.scale.set(1.2, 0.72, 0.35);
    cheek.position.set(cx, -0.065, 0.275);
    headGroup.add(cheek);
  });

  // Miệng cười tự nhiên
  const mouthMesh = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.062, 0.016, 6, 14, Math.PI)),
    track(new THREE.MeshBasicMaterial({ color: '#8f2d2d' }))
  );
  mouthMesh.position.set(0, -0.115, 0.295);
  mouthMesh.rotation.z = Math.PI;
  mouthMesh.rotation.x = 0.18;
  headGroup.add(mouthMesh);

  // Râu cằm ngắn màu muối tiêu cho Bác Hai
  if (cfg.hasBeard) {
    const beardMat = track(new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.92 }));
    const chinBeard = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 10, 8)), beardMat);
    chinBeard.scale.set(1.1, 1.35, 0.65);
    chinBeard.position.set(0, -0.255, 0.22);
    headGroup.add(chinBeard);

    const mustacheL = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.022, 0.065, 4, 6)), beardMat);
    mustacheL.position.set(-0.055, -0.088, 0.312);
    mustacheL.rotation.z = 1.25;
    headGroup.add(mustacheL);
    const mustacheR = mustacheL.clone();
    mustacheR.position.x = 0.055;
    mustacheR.rotation.z = -1.25;
    headGroup.add(mustacheR);
  }

  // --- MÁI TÓC PHỒNG TẦNG LỚP (chân tóc, mái trước, tóc sau, đuôi ngựa) ---
  const shortHairGroup = new THREE.Group();
  const ponytailGroup = new THREE.Group();
  headGroup.add(shortHairGroup, ponytailGroup);

  const buildBaseHair = (targetGroup: THREE.Group, withPonytail: boolean) => {
    // Mũ tóc bao phủ đỉnh & sau đầu
    const cap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.355, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat
    );
    cap.scale.set(1.03, 0.99, 0.98);
    cap.position.set(0, 0.025, -0.02);
    cap.rotation.x = -0.22;
    cap.castShadow = true;
    targetGroup.add(cap);

    // Phần tóc sau gáy phồng tự nhiên
    const backHair = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 16, 12)), hairMat);
    backHair.scale.set(1.08, 0.95, 0.72);
    backHair.position.set(0, -0.03, -0.185);
    targetGroup.add(backHair);

    // Tóc mái trước 3 lọn bồng nhẹ (không cắt xuyên trán)
    const bangOffsets: Array<[number, number, number, number]> = [
      [-0.14, 0.21, 0.255, 0.28],
      [0.0, 0.23, 0.272, 0.0],
      [0.14, 0.21, 0.255, -0.28],
    ];
    bangOffsets.forEach(([bx, by, bz, rz]) => {
      const bang = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 12, 10)), hairMat);
      bang.scale.set(1.05, 0.65, 0.65);
      bang.position.set(bx, by, bz);
      bang.rotation.z = rz;
      targetGroup.add(bang);
    });

    // Tóc mai hai bên
    [-0.29, 0.29].forEach((tx) => {
      const side = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.055, 0.14, 6, 8)), hairMat);
      side.position.set(tx, 0.03, 0.09);
      targetGroup.add(side);
    });

    if (withPonytail) {
      const tie = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.068, 0.022, 8, 14)),
        track(new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.55 }))
      );
      tie.position.set(0, 0.02, -0.35);
      tie.rotation.x = Math.PI * 0.4;
      targetGroup.add(tie);

      const tail = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.095, 0.22, 8, 12)), hairMat);
      tail.position.set(0, -0.14, -0.42);
      tail.rotation.x = 0.42;
      tail.castShadow = true;
      targetGroup.add(tail);
    }
  };

  buildBaseHair(shortHairGroup, false);
  buildBaseHair(ponytailGroup, true);

  const setHairStyle = (style: 'short' | 'ponytail' | 'elder') => {
    shortHairGroup.visible = style !== 'ponytail';
    ponytailGroup.visible = style === 'ponytail';
  };
  setHairStyle(cfg.hairStyle);

  // --- NÓN LÁ & NÓN TAI BÈO (LatheGeometry, đặt vừa vặn không xuyên tóc) ---
  const nonLaGroup = new THREE.Group();
  const nonLaMat = track(
    new THREE.MeshStandardMaterial({
      map: nonLaTex,
      color: cfg.hatColor ?? '#fff8e7',
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const nonLaMesh = new THREE.Mesh(track(createNonLaGeometry()), nonLaMat);
  nonLaMesh.position.set(0, 0.23, -0.02);
  nonLaMesh.rotation.x = -0.08;
  nonLaMesh.castShadow = true;
  nonLaGroup.add(nonLaMesh);

  // Quai nón lá mảnh vòng dưới cằm
  const strapMat = track(new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.75 }));
  const chinStrap = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.325, 0.008, 6, 28, Math.PI * 1.1)),
    strapMat
  );
  chinStrap.position.set(0, 0.17, 0.03);
  chinStrap.rotation.z = Math.PI * 0.95;
  chinStrap.rotation.x = 0.18;
  nonLaGroup.add(chinStrap);
  headGroup.add(nonLaGroup);

  const taiBeoGroup = new THREE.Group();
  const taiBeoMat = track(
    new THREE.MeshStandardMaterial({
      color: cfg.hatColor ?? '#4f6d4a',
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const taiBeoMesh = new THREE.Mesh(track(createTaiBeoHatGeometry()), taiBeoMat);
  taiBeoMesh.position.set(0, 0.20, -0.015);
  taiBeoMesh.rotation.x = -0.1;
  taiBeoMesh.castShadow = true;
  taiBeoGroup.add(taiBeoMesh);
  // Viền vành nón tai bèo
  const hatBand = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.32, 0.018, 6, 24)),
    track(new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.8 }))
  );
  hatBand.position.set(0, 0.28, -0.025);
  hatBand.rotation.x = Math.PI / 2 - 0.1;
  taiBeoGroup.add(hatBand);
  headGroup.add(taiBeoGroup);

  const setHatType = (hat: 'non_la' | 'tai_beo' | 'none') => {
    nonLaGroup.visible = hat === 'non_la';
    taiBeoGroup.visible = hat === 'tai_beo';
  };
  setHatType(cfg.hatType);

  const applyAppearance = (appearance: PlayerAppearance) => {
    shirtMat.color.set(appearance.shirtColor);
    shirtTrimMat.color.copy(new THREE.Color(appearance.shirtColor)).offsetHSL(0, 0.02, -0.1);
    pantsMat.color.set(appearance.pantsColor);
    setHairStyle(appearance.hairStyle);
    setHatType(appearance.hatType);
    if (appearance.hatType === 'tai_beo') {
      taiBeoMat.color.set('#4f6d4a');
    } else if (appearance.hatType === 'non_la') {
      nonLaMat.color.set('#fff8e7');
    }
  };

  // Hoạt ảnh thở, chớp mắt, đi bộ đối xứng, giảng bài chỉ tay
  const blinkOffset = Math.random() * 5;
  const updateAnimation: ArticulatedCharacter['updateAnimation'] = (elapsed, delta, opts) => {
    const dt = Math.min(delta, 0.08);
    const walking = Boolean(opts.isWalking);
    const speaking = Boolean(opts.isSpeaking);

    // Chớp mắt tự nhiên khoảng 3.4 giây / lần
    const blinkCycle = (elapsed + blinkOffset) % 3.4;
    const isBlinking = blinkCycle > 3.24 && blinkCycle < 3.36;
    const targetEyeScaleY = isBlinking ? 0.12 : 1.12;
    leftEye.scale.y = THREE.MathUtils.damp(leftEye.scale.y, targetEyeScaleY, 18, dt);
    rightEye.scale.y = THREE.MathUtils.damp(rightEye.scale.y, targetEyeScaleY, 18, dt);

    if (walking) {
      const freq = 9.5;
      const swing = Math.sin(elapsed * freq) * 0.56;
      leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, swing, 14, dt);
      rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -swing, 14, dt);
      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, -swing * 0.82, 14, dt);
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, swing * 0.82, 14, dt);
      leftArmPivot.rotation.z = THREE.MathUtils.damp(leftArmPivot.rotation.z, -0.08, 10, dt);
      rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 0.08, 10, dt);
      bodyBounce.position.y = Math.abs(Math.sin(elapsed * freq)) * 0.065;
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, 0.04, 8, dt);
      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, 0, 8, dt);
      mouthMesh.scale.y = THREE.MathUtils.damp(mouthMesh.scale.y, 1.0, 10, dt);
    } else if (speaking) {
      leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0, 10, dt);
      rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, 0, 10, dt);
      // Cử chỉ giảng bài tự nhiên: tay phải vung nhẹ chỉ về phía sông/cống/trạm đo
      rightArmPivot.rotation.x = THREE.MathUtils.damp(
        rightArmPivot.rotation.x,
        -1.08 + Math.sin(elapsed * 5.2) * 0.16,
        8,
        dt
      );
      rightArmPivot.rotation.z = THREE.MathUtils.damp(
        rightArmPivot.rotation.z,
        0.25 + Math.sin(elapsed * 3.8) * 0.12,
        8,
        dt
      );
      leftArmPivot.rotation.x = THREE.MathUtils.damp(
        leftArmPivot.rotation.x,
        -0.25 + Math.cos(elapsed * 4.1) * 0.1,
        8,
        dt
      );
      leftArmPivot.rotation.z = THREE.MathUtils.damp(leftArmPivot.rotation.z, -0.14, 8, dt);
      bodyBounce.position.y = Math.sin(elapsed * 5.6) * 0.022;
      headGroup.rotation.x = Math.sin(elapsed * 4.8) * 0.075;
      headGroup.rotation.y = Math.sin(elapsed * 2.5) * 0.12 + (opts.pointTargetAngle ?? 0) * 0.25;
      mouthMesh.scale.y = 1.0 + Math.abs(Math.sin(elapsed * 14.0)) * 0.95;
    } else {
      // Đứng thở nhẹ tự nhiên
      leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0, 10, dt);
      rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, 0, 10, dt);
      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, Math.sin(elapsed * 1.9) * 0.05, 8, dt);
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -Math.sin(elapsed * 1.9) * 0.05, 8, dt);
      leftArmPivot.rotation.z = THREE.MathUtils.damp(leftArmPivot.rotation.z, -0.12, 8, dt);
      rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 0.12, 8, dt);
      bodyBounce.position.y = Math.sin(elapsed * 2.2 + blinkOffset) * 0.018;
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, 0.02, 6, dt);
      headGroup.rotation.y = Math.sin(elapsed * 0.9 + blinkOffset) * 0.08;
      mouthMesh.scale.y = THREE.MathUtils.damp(mouthMesh.scale.y, 1.0, 10, dt);
    }

    if (footRingMat) {
      footRingMat.opacity = speaking ? 0.68 : opts.highlight ? 0.56 : 0.34;
    }
  };

  return {
    root,
    bodyBounce,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEye,
    rightEye,
    mouthMesh,
    blinkOffset,
    footRingMat,
    applyAppearance,
    updateAnimation,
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

// ==========================================================
// CÁC HÀM TẠO NHÂN VẬT CỤ THỂ TRONG THẾ GIỚI CẦN THƠ
// ==========================================================

export function createBacHaiCharacter(maxAnisotropy: number): ArticulatedCharacter {
  return buildStylizedCharacter({
    name: 'npc_bac_hai_glb_slot',
    shirtColor: '#6f7d5e', // Áo bà ba xanh rêu nhạt hiền hậu
    pantsColor: '#262b33',
    skinColor: '#e7b58b',
    hairColor: '#737982', // Tóc muối tiêu
    hatType: 'non_la',
    hairStyle: 'elder',
    hasScarf: true,
    hasBeard: true,
    hasFootRing: true,
    footRingColor: '#f59e0b',
    scale: 1.08,
    maxAnisotropy,
  });
}

export function createPlayerCharacter(
  initial: PlayerAppearance,
  maxAnisotropy: number
): ArticulatedCharacter {
  return buildStylizedCharacter({
    name: 'nhan_vat_nguoi_choi_glb_slot',
    shirtColor: initial.shirtColor,
    pantsColor: initial.pantsColor,
    skinColor: '#f2c7a2',
    hairColor: '#2b221e',
    hatType: initial.hatType,
    hairStyle: initial.hairStyle,
    hasScarf: false,
    hasBeard: false,
    hasBackpack: true,
    hasSatchel: true,
    rolledCuffs: true,
    hasFootRing: true,
    footRingColor: '#0d9488',
    scale: 0.98,
    maxAnisotropy,
  });
}

export function createVillagerNPC(
  variant: 'auntie' | 'uncle' | 'farmer',
  maxAnisotropy: number
): ArticulatedCharacter {
  if (variant === 'auntie') {
    return buildStylizedCharacter({
      name: 'npc_co_nong_dan_glb_slot',
      shirtColor: '#e8a8b8', // Hồng phấn nhạt dịu mắt
      pantsColor: '#29303b',
      skinColor: '#f0c39f',
      hairColor: '#251e1a',
      hatType: 'non_la',
      hairStyle: 'ponytail',
      hasScarf: true,
      scale: 0.96,
      maxAnisotropy,
    });
  }
  if (variant === 'uncle') {
    return buildStylizedCharacter({
      name: 'npc_chu_nong_dan_glb_slot',
      shirtColor: '#6ca6c9', // Xanh thiên thanh dịu mắt
      pantsColor: '#242b33',
      skinColor: '#e6b288',
      hairColor: '#2d2623',
      hatType: 'tai_beo',
      hatColor: '#567550',
      hairStyle: 'short',
      hasScarf: true,
      rolledCuffs: true,
      scale: 1.02,
      maxAnisotropy,
    });
  }
  return buildStylizedCharacter({
    name: 'npc_ba_con_vuon_glb_slot',
    shirtColor: '#deb24a', // Vàng nghệ ấm áp
    pantsColor: '#28303b',
    skinColor: '#ebb992',
    hairColor: '#2b2421',
    hatType: 'non_la',
    hairStyle: 'short',
    hasScarf: true,
    rolledCuffs: true,
    scale: 0.99,
    maxAnisotropy,
  });
}
