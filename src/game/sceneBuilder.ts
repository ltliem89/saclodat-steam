// Module dựng thế giới 3D low-poly Cần Thơ – Sông Hậu – Kênh rạch nội đồng.
// Mỗi đối tượng chính (Bác Hai, Cống Ngăn Mặn, Trạm Đo, Nhà Vườn, Ghe Bầu, Vườn Cây, Ruộng Lúa)
// được tổ chức thành từng THREE.Group rõ ràng với comment tiếng Việt để sau này dễ thay bằng file .glb!

import * as THREE from 'three';
import type { CameraSpotId, PlayerAppearance } from './types';
import {
  createBacHaiCharacter,
  createPlayerCharacter,
  createVillagerNPC,
  type ArticulatedCharacter,
} from './characters';
import { createRiceClumpGeometries } from './riceBuilder';
import { buildSluiceGateStructure } from './sluiceGateBuilder';
import { createCoconutPalmAssets } from './coconutPalmBuilder';
import { attachWaveShader, createWaterWaveSystem } from './waterWaves';
import { buildXuongBaLa, type XuongBaLaRig } from './xuongBaLaBuilder';
import {
  createGrassSoilTexture,
  createSalinityScreenCanvas,
  createSignBoardTexture,
  createSkyGradientTexture,
  createTinRoofTexture,
  createWoodPlankTexture,
  drawSalinityScreen,
} from './textures';

export interface SceneController {
  interactiveProxies: THREE.Object3D[];
  player: ArticulatedCharacter;
  setPlayerAppearance: (appearance: PlayerAppearance) => void;
  update: (
    elapsed: number,
    delta: number,
    state: {
      riverSalinity: number;
      canalSalinity: number;
      cropHealth: number;
      gateClosed: boolean;
      hasWaterStorage: boolean;
      bacHaiSpeaking: boolean;
      highlightSpot: CameraSpotId | null;
      activeSpot: CameraSpotId;
      playerWalking: boolean;
      outerWaterCm: number;
      innerWaterCm: number;
      closedLong: boolean;
    }
  ) => void;
  dispose: () => void;
}

// Màu sắc nước sông Hậu (phù sa nâu đục) vs kênh nội đồng (xanh rêu dịu mắt) tạo tương phản đúng thực tế
const RIVER_FRESH = new THREE.Color('#927c53');
const RIVER_WARN = new THREE.Color('#826c42');
const RIVER_SALTY = new THREE.Color('#6f5c39');
const CANAL_FRESH = new THREE.Color('#649682'); // Xanh ngọc / xanh rêu nhạt dịu mắt
const CANAL_WARN = new THREE.Color('#558165');
const CANAL_SALTY = new THREE.Color('#476b57');
const CANAL_STAGNANT = new THREE.Color('#5f6c4a'); // Hơi đục tù khi đóng cống kín lâu
const CROP_HEALTHY = new THREE.Color('#4ea843');
const CROP_STRESSED = new THREE.Color('#c8a846');
// Với vertexColors trên cụm lúa, màu trắng giữ nguyên sắc xanh lá non & vàng óng tự nhiên
const RICE_LEAF_TINT_OK = new THREE.Color('#ffffff');
const RICE_LEAF_TINT_STRESS = new THREE.Color('#e3c164');
const RICE_EAR_TINT_OK = new THREE.Color('#ffffff');
const RICE_EAR_TINT_STRESS = new THREE.Color('#c9bda0');
const _tmpColor = new THREE.Color();
const _tmpMatrix = new THREE.Matrix4();
const _tmpPos = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpEuler = new THREE.Euler();

export const BANK_Y = 0.9; // Cao độ mặt bờ đất chuẩn để mọi vật thể đặt khít đất

// Tính cao độ bề mặt đứng cho nhân vật người chơi (bến gỗ / mặt cầu / bờ đất)
export function getWalkableY(x: number, z: number): number {
  if (x >= -8.0 && x <= -3.6 && z >= 3.85 && z <= 9.0) {
    return 0.61;
  }
  // Mặt cầu đi bộ bê tông mảnh phía trước chân tháp cống ngăn mặn (world z ∈ [2.42, 3.68])
  if (Math.abs(x) <= 5.7 && z >= 2.42 && z <= 3.68) {
    if (Math.abs(x) <= 3.95) {
      return 1.72;
    }
    const t = THREE.MathUtils.clamp((Math.abs(x) - 3.95) / 1.75, 0, 1);
    return THREE.MathUtils.lerp(1.72, BANK_Y, t);
  }
  // Mặt cầu bê tông bắc qua kênh rạch phía trong
  if (Math.abs(x) <= 3.6 && z >= -11.6 && z <= -9.4) {
    const t = x / 7.2;
    return BANK_Y + 0.12 + Math.cos(t * Math.PI) * 0.85;
  }
  return BANK_Y;
}

// Giới hạn di chuyển đơn giản để người chơi không đi xuyên nhà hoặc rơi xuống giữa sông sâu
export function clampWalkablePosition(
  x: number,
  z: number,
  prevX: number,
  prevZ: number
): [number, number] {
  let nx = THREE.MathUtils.clamp(x, -23.5, 22.5);
  let nz = THREE.MathUtils.clamp(z, -29.0, 8.55);

  // Chặn lao xuống sông Hậu (chỉ cho đi ra ngoài z > 3.75 trong phạm vi sàn gỗ bến Bác Hai)
  const onDockX = nx >= -7.55 && nx <= -4.05;
  if (nz > 3.7 && !onDockX) {
    nz = 3.7;
  }
  if (onDockX && nz > 8.45) {
    nz = 8.45;
  }

  // Chặn rơi xuống kênh rạch nhánh (cho phép qua lại trên cầu trong z ∈ [-11.4, -9.6] và cầu đi bộ trước cống z ∈ [2.48, 3.62])
  const onInnerBridgeZ = nz >= -11.4 && nz <= -9.6;
  const onSluiceBridgeZ = nz >= 2.48 && nz <= 3.62;
  if (Math.abs(nx) < 3.45 && nz < 3.85 && !onInnerBridgeZ && !onSluiceBridgeZ) {
    if (prevX <= -3.45) nx = -3.45;
    else if (prevX >= 3.45) nx = 3.45;
    else if (prevZ > -9.6) nx = prevX < 0 ? -3.45 : 3.45;
  }

  // Đẩy nhẹ ra ngoài các ngôi nhà, nhà điều hành cống, bồn chứa nước, tủ điện cống & trạm đo
  const obstacles: Array<[number, number, number]> = [
    [-16.5, -5.5, 3.2],
    [-17.8, -19.2, 3.2],
    [14.8, -3.5, 3.1],
    [-7.6, -8.5, 1.55],
    [5.2, -2.5, 1.75],
    [-5.95, -0.15, 1.85], // Nhà điều hành nhỏ tường trắng viền xanh dương
    [-4.85, 2.52, 1.05],  // Đế bê tông tủ điện & cột năng lượng mặt trời
  ];
  for (const [ox, oz, rad] of obstacles) {
    const dx = nx - ox;
    const dz = nz - oz;
    const distSq = dx * dx + dz * dz;
    if (distSq < rad * rad) {
      const dist = Math.sqrt(distSq) || 0.001;
      nx = ox + (dx / dist) * rad;
      nz = oz + (dz / dist) * rad;
    }
  }

  return [nx, nz];
}

export function buildMekongWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  initialPlayerAppearance: PlayerAppearance
): SceneController {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const interactiveProxies: THREE.Object3D[] = [];
  const addClickProxy = (
    spotId: CameraSpotId,
    pos: [number, number, number],
    size: [number, number, number],
    label: string
  ) => {
    const geo = track(new THREE.BoxGeometry(size[0], size[1], size[2]));
    const mat = track(
      new THREE.MeshBasicMaterial({
        visible: false,
      })
    );
    const proxy = new THREE.Mesh(geo, mat);
    proxy.position.set(pos[0], pos[1], pos[2]);
    proxy.userData = { spotId, label };
    scene.add(proxy);
    interactiveProxies.push(proxy);
  };

  // ==========================================================
  // 1. BẦU TRỜI & SƯƠNG MÙ CHÂN TRỜI
  // ==========================================================
  const skyTex = track(createSkyGradientTexture(maxAnisotropy));
  const skyGeo = track(new THREE.SphereGeometry(150, 28, 16));
  const skyMat = track(
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      fog: false,
    })
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  scene.background = new THREE.Color('#cce8f2');
  scene.fog = new THREE.FogExp2('#cfe8ee', 0.0085);

  // Ánh sáng ấm/mát tự nhiên vùng sông nước nhiệt đới
  const hemiLight = new THREE.HemisphereLight('#d9f1ff', '#728258', 1.15);
  hemiLight.position.set(0, 45, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff2d2', 2.05);
  sunLight.position.set(28, 36, 22);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 110;
  sunLight.shadow.camera.left = -36;
  sunLight.shadow.camera.right = 36;
  sunLight.shadow.camera.top = 34;
  sunLight.shadow.camera.bottom = -34;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#a7e3f7', 0.55);
  rimLight.position.set(-24, 14, -22);
  scene.add(rimLight);

  // Texture dùng chung
  const grassTex = track(createGrassSoilTexture(maxAnisotropy));
  const woodTex = track(createWoodPlankTexture(maxAnisotropy));
  const roofRedTex = track(createTinRoofTexture(maxAnisotropy, '#b84c3c', '#8e3629'));
  const roofBlueTex = track(createTinRoofTexture(maxAnisotropy, '#386f8c', '#28536a'));
  const roofGreenTex = track(createTinRoofTexture(maxAnisotropy, '#437961', '#2f5846'));

  const grassMat = track(
    new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.92,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const mudBankMat = track(
    new THREE.MeshStandardMaterial({
      color: '#8f6d4a',
      roughness: 0.95,
      metalness: 0.0,
      flatShading: true,
    })
  );
  const woodMat = track(
    new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.85,
      metalness: 0.04,
    })
  );
  const concreteMat = track(
    new THREE.MeshStandardMaterial({
      color: '#c8cfd4',
      roughness: 0.86,
      metalness: 0.06,
      flatShading: true,
    })
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#34414f',
      roughness: 0.42,
      metalness: 0.68,
    })
  );

  // ==========================================================
  // 2. ĐỊA HÌNH BỜ SÔNG HẬU & KÊNH RẠCH NHÁNH
  // (Trải rộng ra chân trời, không tạo hộp tường giả tạo)
  // ==========================================================
  const terrainGroup = new THREE.Group();
  terrainGroup.name = 'dia_hinh_can_tho';
  scene.add(terrainGroup);

  // Đáy sông sâu
  const bedGeo = track(new THREE.PlaneGeometry(240, 220));
  const bedMat = track(
    new THREE.MeshStandardMaterial({
      color: '#465d4f',
      roughness: 0.98,
      metalness: 0.0,
    })
  );
  const riverBed = new THREE.Mesh(bedGeo, bedMat);
  riverBed.rotation.x = -Math.PI / 2;
  riverBed.position.y = -0.9;
  riverBed.receiveShadow = true;
  terrainGroup.add(riverBed);

  // Helper tạo khối bờ đất có vát mép (phù sa bờ sông)
  const addLandBlock = (
    w: number,
    d: number,
    cx: number,
    cz: number,
    h = BANK_Y,
    mat: THREE.Material = grassMat
  ) => {
    const soilGeo = track(new THREE.BoxGeometry(w + 0.5, h + 0.7, d + 0.5));
    const soil = new THREE.Mesh(soilGeo, mudBankMat);
    soil.position.set(cx, h * 0.5 - 0.55, cz);
    soil.receiveShadow = true;
    terrainGroup.add(soil);

    const topGeo = track(new THREE.BoxGeometry(w, 0.24, d));
    const top = new THREE.Mesh(topGeo, mat);
    top.position.set(cx, h - 0.12, cz);
    top.receiveShadow = true;
    terrainGroup.add(top);
  };

  // Bờ Bắc - Phía Tây (Khu Bến Sông Hậu + Nhà Bác Hai + Vườn Cây Ăn Trái)
  addLandBlock(98, 72, -51.9, -31.8);
  // Bờ Bắc - Phía Đông (Trạm Đo Độ Mặn + Ruộng Lúa + Nhà Vườn)
  addLandBlock(98, 72, 51.9, -31.8);
  // Bờ phía thượng nguồn xa sau rạch nhánh (khép kín rạch nội đồng mềm mại)
  addLandBlock(14, 34, 0, -54);
  // Bờ Nam sông Hậu (phía bên kia sông tạo chiều sâu không gian tự nhiên)
  addLandBlock(220, 74, 0, 56.5, 1.05);

  // Bến đường đất nhỏ ven rạch và lối đi
  const pathGeo = track(new THREE.BoxGeometry(2.8, 0.06, 22));
  const pathMat = track(
    new THREE.MeshStandardMaterial({ color: '#c8b28a', roughness: 0.96, metalness: 0 })
  );
  const westPath = new THREE.Mesh(pathGeo, pathMat);
  westPath.position.set(-4.7, BANK_Y + 0.03, -6.5);
  westPath.receiveShadow = true;
  terrainGroup.add(westPath);

  const eastPath = new THREE.Mesh(pathGeo, pathMat);
  eastPath.position.set(4.8, BANK_Y + 0.03, -7.0);
  eastPath.receiveShadow = true;
  terrainGroup.add(eastPath);

  // ==========================================================
  // 3. MẶT NƯỚC 3D CÓ SÓNG CUỘN, BỌT SÓNG & ĐỔI MÀU THEO ĐỘ MẶN
  // Tách 2 mặt nước: Sông Hậu (bên ngoài) và Kênh rạch nội đồng (trong cống)
  // ==========================================================
  const waveSystem = createWaterWaveSystem(maxAnisotropy, [-4.8, 10.6]);
  track(waveSystem);
  scene.add(waveSystem.foamGroup);

  const songHauGeo = track(new THREE.PlaneGeometry(230, 17.5, 118, 22));
  songHauGeo.rotateX(-Math.PI / 2);
  const songHauMat = track(
    new THREE.MeshStandardMaterial({
      color: RIVER_FRESH.clone(),
      normalMap: waveSystem.riverNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.34,
      metalness: 0.08,
      transparent: true,
      opacity: 0.95,
      flatShading: false,
    })
  );
  attachWaveShader(songHauMat, waveSystem.riverUniforms, 'river', [1.0, 0.2], 1.0, 0.48);
  const songHauMesh = new THREE.Mesh(songHauGeo, songHauMat);
  songHauMesh.position.set(0, 0.04, 12.1);
  songHauMesh.receiveShadow = true;
  scene.add(songHauMesh);

  const canalGeo = track(new THREE.PlaneGeometry(6.8, 42, 16, 48));
  canalGeo.rotateX(-Math.PI / 2);
  const canalMat = track(
    new THREE.MeshStandardMaterial({
      color: CANAL_FRESH.clone(),
      normalMap: waveSystem.canalNormalMap,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughness: 0.22,
      metalness: 0.12,
      transparent: true,
      opacity: 0.91,
      flatShading: false,
    })
  );
  attachWaveShader(canalMat, waveSystem.canalUniforms, 'canal', [0.15, 1.0], 1.35, 0.52);
  const canalMesh = new THREE.Mesh(canalGeo, canalMat);
  canalMesh.position.set(0, 0.04, -17.5);
  canalMesh.receiveShadow = true;
  scene.add(canalMesh);

  // Mũi tên 3D chỉ hướng dòng chảy xâm nhập mặn từ hạ lưu (+X) vào kênh rạch (-Z)
  const arrowGroup = new THREE.Group();
  arrowGroup.name = 'mui_ten_dong_chay';
  scene.add(arrowGroup);

  const arrowMatMain = track(
    new THREE.MeshStandardMaterial({
      color: '#ecfeff',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.1,
      transparent: true,
      opacity: 0.85,
    })
  );
  const arrowMatCanal = track(
    new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#f59e0b',
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.1,
      transparent: true,
      opacity: 0.9,
    })
  );

  const createFlowArrow = (mat: THREE.Material) => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.08, 0.32)), mat);
    shaft.position.x = -0.25;
    const head = new THREE.Mesh(track(new THREE.ConeGeometry(0.42, 0.85, 4)), mat);
    head.rotation.z = -Math.PI / 2;
    head.scale.set(1, 1, 0.3);
    head.position.x = 0.65;
    g.add(shaft, head);
    return g;
  };

  // Mũi tên dọc sông Hậu chảy từ hạ lưu (+X) ngược lên thượng lưu (-X)
  const riverArrows: Array<{ mesh: THREE.Group; phase: number; laneZ: number }> = [];
  for (let i = 0; i < 8; i++) {
    const a = createFlowArrow(arrowMatMain);
    a.rotation.y = Math.PI; // Hướng -X
    arrowGroup.add(a);
    riverArrows.push({ mesh: a, phase: i / 8, laneZ: i % 2 === 0 ? 8.2 : 14.5 });
  }

  // Mũi tên đi từ cửa sông vào kênh rạch nhánh (hướng -Z)
  const canalArrows: Array<{ mesh: THREE.Group; phase: number }> = [];
  for (let i = 0; i < 5; i++) {
    const a = createFlowArrow(arrowMatCanal);
    a.rotation.y = Math.PI / 2; // Hướng -Z
    arrowGroup.add(a);
    canalArrows.push({ mesh: a, phase: i / 5 });
  }

  // ==========================================================
  // 4. CỐNG NGĂN MẶN 3D (Dựng chi tiết theo ảnh thực tế, dễ thay bằng .glb)
  // ==========================================================
  const sluiceRig = buildSluiceGateStructure(maxAnisotropy);
  sluiceRig.group.position.set(0, 0, 1.8);
  scene.add(sluiceRig.group);
  track(sluiceRig);

  addClickProxy('sluice', [0, 4.2, 1.8], [9.2, 9.2, 4.6], 'Cống Ngăn Mặn');

  // ==========================================================
  // 5. TRẠM ĐO ĐỘ MẶN BÊN BỜ KÊNH (có đèn báo Xanh / Vàng / Đỏ)
  // ==========================================================
  const stationGroup = new THREE.Group();
  stationGroup.name = 'tram_do_do_man_glb_slot';
  stationGroup.position.set(5.2, BANK_Y, -2.5);
  scene.add(stationGroup);

  const stPad = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.24, 2.8)), concreteMat);
  stPad.position.y = 0.12;
  stPad.receiveShadow = true;
  stationGroup.add(stPad);

  // Trụ cảm biến thả xuống kênh
  const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 10)), darkMetalMat);
  pipe.position.set(-2.25, -0.5, 0);
  stationGroup.add(pipe);
  const pipeArm = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.12, 0.12)), darkMetalMat);
  pipeArm.position.set(-1.15, 0.9, 0);
  stationGroup.add(pipeArm);

  // Thân tủ kỹ thuật
  const cabinet = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.15, 1.65, 0.85)),
    track(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, metalness: 0.2 }))
  );
  cabinet.position.set(0.2, 1.05, 0);
  cabinet.castShadow = true;
  stationGroup.add(cabinet);

  // Màn hình số đo độ mặn động
  const screenCanvas = createSalinityScreenCanvas();
  track(screenCanvas.texture);
  const screenMat = track(
    new THREE.MeshStandardMaterial({
      map: screenCanvas.texture,
      emissive: '#ffffff',
      emissiveMap: screenCanvas.texture,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    })
  );
  const screenMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.45, 0.84)), screenMat);
  screenMesh.position.set(0.2, 1.38, 0.44);
  stationGroup.add(screenMesh);

  // Cột thép cao & tấm pin năng lượng mặt trời
  const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.14, 4.1, 10)), darkMetalMat);
  mast.position.set(0.2, 2.25, -0.15);
  mast.castShadow = true;
  stationGroup.add(mast);

  const solarPanel = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.5, 0.08, 1.0)),
    track(new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.2, metalness: 0.6 }))
  );
  solarPanel.position.set(0.8, 3.6, 0.05);
  solarPanel.rotation.x = 0.42;
  solarPanel.rotation.z = -0.22;
  solarPanel.castShadow = true;
  stationGroup.add(solarPanel);

  // Cột đèn 3 tầng (Xanh <1‰, Vàng 1–3‰, Đỏ ≥4‰)
  const lampHousing = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 1.55, 0.55)), darkMetalMat);
  lampHousing.position.set(-0.62, 3.4, 0.1);
  lampHousing.castShadow = true;
  stationGroup.add(lampHousing);

  const makeLampBulb = (y: number, hex: string) => {
    const mat = track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.1,
        roughness: 0.22,
      })
    );
    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 14, 10)), mat);
    bulb.position.set(-0.62, y, 0.36);
    stationGroup.add(bulb);
    return mat;
  };
  const lampRedMat = makeLampBulb(3.85, '#ef4444');
  const lampYellowMat = makeLampBulb(3.4, '#f59e0b');
  const lampGreenMat = makeLampBulb(2.95, '#10b981');

  addClickProxy('station', [5.2, 2.7, -2.5], [3.5, 4.6, 3.2], 'Trạm Đo Độ Mặn');

  // ==========================================================
  // 6. BẾN NƯỚC, GHE BẦU DẬP DỀNH & BÁC HAI NPC (3-12 part group)
  // ==========================================================
  const dockGroup = new THREE.Group();
  dockGroup.name = 'ben_song_hau_glb_slot';
  dockGroup.position.set(-5.8, 0, 5.8);
  scene.add(dockGroup);

  // Sàn gỗ bến sông nhô ra mặt sông Hậu
  const dockDeck = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.18, 4.8)), woodMat);
  dockDeck.position.set(0, 0.52, 0.8);
  dockDeck.castShadow = true;
  dockDeck.receiveShadow = true;
  dockGroup.add(dockDeck);

  // Bậc nối từ mặt bờ xuống bến gỗ
  const dockStep = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.24, 1.3)), woodMat);
  dockStep.position.set(0.6, 0.72, -1.6);
  dockStep.receiveShadow = true;
  dockGroup.add(dockStep);

  // Cột bến cắm sâu xuống sông
  [
    [-1.8, -1.2],
    [1.8, -1.2],
    [-1.8, 2.7],
    [1.8, 2.7],
  ].forEach(([cx, cz]) => {
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 8)), woodMat);
    post.position.set(cx, 0.25, cz);
    post.castShadow = true;
    dockGroup.add(post);
  });

  // 3 chiếc xuồng ba lá miền Tây truyền thống có người đứng chèo đôi mái chèo dài
  // 1) Xuồng cô Ba chèo lướt qua bến sông Bác Hai chở rổ trái cây
  const heroBoat = buildXuongBaLa({
    rowerVariant: 'auntie',
    cargo: 'fruit',
    phase: 0.2,
    maxAnisotropy,
  });
  heroBoat.group.position.set(-4.8, 0.04, 11.5);
  heroBoat.group.rotation.y = 0; // Hướng +X (lướt qua bến Bác Hai & cửa cống)
  scene.add(heroBoat.group);
  track(heroBoat);

  // 2) Xuồng ba lá lướt chậm từ hạ lưu lên thượng lưu mang bao gạo & rổ trái cây
  const riverBoatA = buildXuongBaLa({
    rowerVariant: 'uncle',
    cargo: 'sack_and_fruit',
    phase: 1.7,
    scale: 0.96,
    maxAnisotropy,
  });
  riverBoatA.group.rotation.y = Math.PI; // Hướng -X (từ hạ lưu về thượng lưu)
  scene.add(riverBoatA.group);
  track(riverBoatA);

  // 3) Xuồng ba lá chở người & trái cây dạo ven bờ Nam sông Hậu
  const riverBoatB = buildXuongBaLa({
    rowerVariant: 'farmer',
    cargo: 'passenger',
    phase: 3.1,
    scale: 0.94,
    maxAnisotropy,
  });
  riverBoatB.group.rotation.y = 0; // Hướng +X (xuôi về hạ lưu)
  scene.add(riverBoatB.group);
  track(riverBoatB);

  const glidingBoats: Array<{ rig: XuongBaLaRig; laneZ: number; dir: 1 | -1; speed: number; offset: number; rowSpeed: number }> = [
    { rig: heroBoat, laneZ: 11.5, dir: 1, speed: 1.15, offset: 0.417, rowSpeed: 2.35 },
    { rig: riverBoatA, laneZ: 14.2, dir: -1, speed: 1.05, offset: 0.15, rowSpeed: 2.55 },
    { rig: riverBoatB, laneZ: 16.9, dir: 1, speed: 0.85, offset: 0.62, rowSpeed: 2.4 },
  ];

  // --- NHÂN VẬT NPC BÁC HAI (Chibi bo tròn, áo bà ba xanh rêu, khăn rằn, nón lá) ---
  const bacHai = createBacHaiCharacter(maxAnisotropy);
  bacHai.root.position.set(-5.2, 0.61, 5.4);
  bacHai.root.rotation.y = -0.78; // Hướng về phía người chơi đứng ở bến & góc nhìn mở đầu
  scene.add(bacHai.root);
  track(bacHai);

  // --- NHÂN VẬT NGƯỜI CHƠI ("CON") ĐỘC LẬP ---
  const player = createPlayerCharacter(initialPlayerAppearance, maxAnisotropy);
  player.root.position.set(-6.65, 0.61, 6.95);
  player.root.rotation.y = 2.34;
  scene.add(player.root);
  track(player);

  // --- CÁC NPC DÂN LÀNG PHỤ (Tạo sức sống xóm vườn Cần Thơ) ---
  const villagerAuntie = createVillagerNPC('auntie', maxAnisotropy);
  villagerAuntie.root.position.set(-12.6, BANK_Y, -9.8);
  villagerAuntie.root.rotation.y = 0.85;
  scene.add(villagerAuntie.root);
  track(villagerAuntie);

  const villagerUncle = createVillagerNPC('uncle', maxAnisotropy);
  villagerUncle.root.position.set(10.8, BANK_Y, -6.4);
  villagerUncle.root.rotation.y = -1.65;
  scene.add(villagerUncle.root);
  track(villagerUncle);

  const villagerFarmer = createVillagerNPC('farmer', maxAnisotropy);
  villagerFarmer.root.position.set(-10.8, BANK_Y, -16.8);
  villagerFarmer.root.rotation.y = 1.4;
  scene.add(villagerFarmer.root);
  track(villagerFarmer);

  const villageNPCs: ArticulatedCharacter[] = [villagerAuntie, villagerUncle, villagerFarmer];

  addClickProxy('dock', [-5.2, 1.5, 5.4], [2.4, 2.8, 2.4], 'Bác Hai – Bến Sông Hậu');

  // ==========================================================
  // 7. BIỂN THÔNG TIN ĐỊA LÝ 3D (Sông Hậu vs Sông Mỹ Thanh)
  // ==========================================================
  const signGroup = new THREE.Group();
  signGroup.name = 'bien_dia_ly_can_tho';
  signGroup.position.set(-10.6, BANK_Y, 2.5);
  signGroup.rotation.y = 0.24;
  scene.add(signGroup);

  [-0.95, 0.95].forEach((sx) => {
    const p = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.1, 3.0, 8)), woodMat);
    p.position.set(sx, 1.5, 0);
    p.castShadow = true;
    signGroup.add(p);
  });

  const signMainTex = track(
    createSignBoardTexture(
      'SÔNG HẬU – CẦN THƠ',
      'Trục xâm nhập mặn chính qua kênh rạch',
      '#0f4c5c',
      '#2dd4bf',
      maxAnisotropy
    )
  );
  const signMain = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.85, 1.1, 0.14)),
    track(new THREE.MeshStandardMaterial({ map: signMainTex, roughness: 0.55 }))
  );
  signMain.position.set(0, 2.35, 0);
  signMain.castShadow = true;
  signGroup.add(signMain);

  const signRefTex = track(
    createSignBoardTexture(
      'Liên hệ: Sông Mỹ Thanh',
      'Tuyến ven biển ĐBSCL lân cận',
      '#1e3a5f',
      '#f59e0b',
      maxAnisotropy
    )
  );
  const signRef = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.25, 0.8, 0.12)),
    track(new THREE.MeshStandardMaterial({ map: signRefTex, roughness: 0.55 }))
  );
  signRef.position.set(0.35, 1.32, 0.04);
  signRef.rotation.y = -0.1;
  signRef.castShadow = true;
  signGroup.add(signRef);

  addClickProxy('signpost', [-10.6, 2.2, 2.5], [3.6, 3.2, 1.8], 'Biển Thông Tin Địa Lý');

  // ==========================================================
  // 8. CẦU BÊ TÔNG NHỎ BẮC QUA KÊNH RẠCH
  // ==========================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = 'cau_qua_rach';
  bridgeGroup.position.set(0, BANK_Y, -10.5);
  scene.add(bridgeGroup);

  const deckSteps = 7;
  for (let i = 0; i < deckSteps; i++) {
    const t = i / (deckSteps - 1) - 0.5;
    const archY = Math.cos(t * Math.PI) * 0.85;
    const seg = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.22, 2.1)), concreteMat);
    seg.position.set(t * 7.2, archY, 0);
    seg.rotation.z = -Math.sin(t * Math.PI) * 0.22;
    seg.castShadow = true;
    seg.receiveShadow = true;
    bridgeGroup.add(seg);
  }
  [-0.95, 0.95].forEach((rz) => {
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 0.1, 0.1)), woodMat);
    rail.position.set(0, 1.35, rz);
    bridgeGroup.add(rail);
    [-3.1, 0, 3.1].forEach((rx) => {
      const p = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.95, 0.12)), woodMat);
      p.position.set(rx, 0.85, rz);
      bridgeGroup.add(p);
    });
  });

  // ==========================================================
  // 9. NHÀ SÀN / NHÀ VƯỜN MÁI TÔN MIỀN TÂY
  // ==========================================================
  const buildHouse = (
    x: number,
    z: number,
    rotY: number,
    roofTex: THREE.CanvasTexture,
    wallHex: string,
    hasStilts = true
  ) => {
    const hGroup = new THREE.Group();
    hGroup.name = 'nha_vuon_mien_tay_glb_slot';
    hGroup.position.set(x, BANK_Y, z);
    hGroup.rotation.y = rotY;
    scene.add(hGroup);

    const floorY = hasStilts ? 0.95 : 0.22;
    if (hasStilts) {
      [
        [-2.0, -1.4],
        [2.0, -1.4],
        [-2.0, 1.4],
        [2.0, 1.4],
      ].forEach(([sx, sz]) => {
        const stilt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, floorY + 0.1, 8)), woodMat);
        stilt.position.set(sx, floorY * 0.5, sz);
        stilt.castShadow = true;
        hGroup.add(stilt);
      });
    }

    // Sàn gỗ + hiên
    const floor = new THREE.Mesh(track(new THREE.BoxGeometry(5.1, 0.2, 4.1)), woodMat);
    floor.position.set(0, floorY, 0.25);
    floor.castShadow = true;
    floor.receiveShadow = true;
    hGroup.add(floor);

    // Tường nhà
    const walls = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.5, 2.5, 3.2)),
      track(new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.88 }))
    );
    walls.position.set(0, floorY + 1.35, -0.05);
    walls.castShadow = true;
    walls.receiveShadow = true;
    hGroup.add(walls);

    // Cửa chính & cửa sổ ấm áp
    const doorMat = track(new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.8 }));
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 1.75, 0.08)), doorMat);
    door.position.set(0, floorY + 0.98, 1.56);
    hGroup.add(door);

    const winMat = track(
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.18 })
    );
    [-1.4, 1.4].forEach((wx) => {
      const win = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.72, 0.08)), winMat);
      win.position.set(wx, floorY + 1.45, 1.56);
      hGroup.add(win);
    });

    // Mái tôn dốc 2 phía chuẩn hình chữ A úp khít đỉnh tường + tường tam giác đầu hồi + nóc mái
    const wallTopY = floorY + 2.6;
    const roofCenterZ = -0.05;
    const pitch = 0.44; // ~25°
    const halfSpan = 1.6;
    const ridgeRise = halfSpan * Math.tan(pitch); // ~0.75m
    const slabDepth = 2.42;
    const halfSlab = slabDepth * 0.5;
    const slabOffsetZ = halfSlab * Math.cos(pitch);
    const slabOffsetY = halfSlab * Math.sin(pitch);

    const wallMat = track(new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.88 }));
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-halfSpan, 0);
    gableShape.lineTo(halfSpan, 0);
    gableShape.lineTo(0, ridgeRise + 0.02);
    gableShape.closePath();
    const gableGeo = track(
      new THREE.ExtrudeGeometry(gableShape, { depth: 4.48, bevelEnabled: false })
    );
    gableGeo.translate(0, 0, -2.24);
    const gableMesh = new THREE.Mesh(gableGeo, wallMat);
    gableMesh.rotation.y = Math.PI / 2;
    gableMesh.position.set(0, wallTopY - 0.02, roofCenterZ);
    gableMesh.castShadow = true;
    gableMesh.receiveShadow = true;
    hGroup.add(gableMesh);

    const roofMat = track(
      new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.5, metalness: 0.28 })
    );
    const roofBack = new THREE.Mesh(track(new THREE.BoxGeometry(5.5, 0.14, slabDepth)), roofMat);
    roofBack.position.set(0, wallTopY + ridgeRise - slabOffsetY + 0.04, roofCenterZ - slabOffsetZ);
    roofBack.rotation.x = -pitch;
    roofBack.castShadow = true;
    roofBack.receiveShadow = true;
    hGroup.add(roofBack);

    const roofFront = new THREE.Mesh(track(new THREE.BoxGeometry(5.5, 0.14, slabDepth)), roofMat);
    roofFront.position.set(0, wallTopY + ridgeRise - slabOffsetY + 0.04, roofCenterZ + slabOffsetZ);
    roofFront.rotation.x = pitch;
    roofFront.castShadow = true;
    roofFront.receiveShadow = true;
    hGroup.add(roofFront);

    // Thanh úp nóc mái khép kín đỉnh giữa 2 tấm tôn
    const ridgeCap = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.56, 0.14, 0.26)),
      roofMat
    );
    ridgeCap.position.set(0, wallTopY + ridgeRise + 0.06, roofCenterZ);
    ridgeCap.castShadow = true;
    hGroup.add(ridgeCap);

    // Bậc thềm nhỏ trước hiên
    const stairs = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, floorY, 0.85)), woodMat);
    stairs.position.set(0, floorY * 0.45, 2.45);
    hGroup.add(stairs);
  };

  buildHouse(-16.5, -5.5, 0.25, roofRedTex, '#f4ebd0', true);
  buildHouse(-17.8, -19.2, 0.55, roofGreenTex, '#e9f0df', false);
  buildHouse(14.8, -3.5, -0.35, roofBlueTex, '#eef2f5', false);
  // Bóng dáng nhà sàn bờ Nam
  buildHouse(-12.0, 26.5, Math.PI - 0.15, roofRedTex, '#f0e5cc', true);

  // ==========================================================
  // 10. VƯỜN CÂY ĂN TRÁI & BỒN TRỮ NƯỚC NGỌT (phản ứng theo độ mặn)
  // ==========================================================
  const orchardMat = track(
    new THREE.MeshStandardMaterial({
      color: CROP_HEALTHY.clone(),
      roughness: 0.85,
      flatShading: true,
    })
  );
  const fruitMat = track(
    new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.55,
      metalness: 0.05,
    })
  );
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: '#7c5536', roughness: 0.92 }));

  const orchardPositions: Array<[number, number]> = [
    [-7.5, -13.5],
    [-11.2, -13.2],
    [-7.8, -18.2],
    [-11.6, -18.5],
    [-8.0, -23.0],
    [-12.0, -23.5],
    [-14.8, -13.0],
    [-15.2, -18.0],
  ];

  orchardPositions.forEach(([ox, oz], idx) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(ox, BANK_Y, oz);
    const scale = 0.88 + (idx % 3) * 0.12;
    tGroup.scale.setScalar(scale);
    scene.add(tGroup);

    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.24, 1.5, 7)), trunkMat);
    trunk.position.y = 0.75;
    trunk.castShadow = true;
    tGroup.add(trunk);

    const crown1 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.15, 0)), orchardMat);
    crown1.position.set(0, 2.05, 0);
    crown1.castShadow = true;
    tGroup.add(crown1);

    const crown2 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.78, 0)), orchardMat);
    crown2.position.set(0.45, 2.55, -0.25);
    crown2.castShadow = true;
    tGroup.add(crown2);

    // Chùm trái cây (bưởi/cam)
    [
      [0.75, 1.75, 0.52],
      [-0.68, 1.85, 0.45],
      [0.12, 1.55, 0.82],
    ].forEach(([fx, fy, fz]) => {
      const f = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 8, 6)), fruitMat);
      f.position.set(fx, fy, fz);
      tGroup.add(f);
    });
  });

  // Bồn trữ nước ngọt bền vững (sáng/đầy nước xanh khi người chơi chọn phương án 1)
  const storageGroup = new THREE.Group();
  storageGroup.name = 'bon_tru_nuoc_ngot';
  storageGroup.position.set(-7.6, BANK_Y, -8.5);
  scene.add(storageGroup);

  const tankBase = new THREE.Mesh(track(new THREE.CylinderGeometry(1.15, 1.25, 0.35, 14)), concreteMat);
  tankBase.position.y = 0.175;
  storageGroup.add(tankBase);

  const tankShellMat = track(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.3,
      metalness: 0.4,
      transparent: true,
      opacity: 0.48,
    })
  );
  const tankShell = new THREE.Mesh(track(new THREE.CylinderGeometry(1.05, 1.05, 2.0, 16)), tankShellMat);
  tankShell.position.y = 1.35;
  storageGroup.add(tankShell);

  const tankWaterMat = track(
    new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      emissive: '#0284c7',
      emissiveIntensity: 0.2,
      roughness: 0.15,
      metalness: 0.1,
    })
  );
  const tankWater = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 0.95, 1.75, 16)), tankWaterMat);
  tankWater.position.y = 0.45;
  tankWater.scale.y = 0.15;
  storageGroup.add(tankWater);

  // Nắp bồn
  const tankCap = new THREE.Mesh(track(new THREE.CylinderGeometry(1.08, 1.08, 0.16, 16)), darkMetalMat);
  tankCap.position.y = 2.4;
  storageGroup.add(tankCap);

  // ==========================================================
  // 11. RUỘNG LÚA CHÂN THỰC (Lá mảnh vươn thẳng + bông lúa vàng trĩu hạt rủ cong)
  // ==========================================================
  const paddyBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(16, 0.18, 18)),
    track(new THREE.MeshStandardMaterial({ color: '#4f7356', roughness: 0.3, metalness: 0.12 }))
  );
  paddyBase.position.set(13.2, BANK_Y - 0.02, -18.5);
  paddyBase.receiveShadow = true;
  scene.add(paddyBase);

  // Bờ bao chia ô ruộng
  [-18.5, -9.6, -27.4].forEach((bz) => {
    const bund = new THREE.Mesh(track(new THREE.BoxGeometry(16.6, 0.34, 0.45)), mudBankMat);
    bund.position.set(13.2, BANK_Y + 0.08, bz);
    scene.add(bund);
  });
  [5.2, 13.2, 21.2].forEach((bx) => {
    const bund = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.34, 18.4)), mudBankMat);
    bund.position.set(bx, BANK_Y + 0.08, -18.5);
    scene.add(bund);
  });

  // Bộ đôi BufferGeometry cụm lúa: lá lúa xanh chữ V + bông lúa vàng trĩu hạt
  const riceGeos = createRiceClumpGeometries();
  track(riceGeos.leafGeo);
  track(riceGeos.panicleGeo);

  // Uniform thời gian tạo sóng gió nhẹ rì rào trên cánh đồng lúa
  const riceWindUniform = { value: 0 };
  const attachRiceWind = (mat: THREE.MeshStandardMaterial, amp: number) => {
    mat.customProgramCacheKey = () => `rice-wind-${amp.toFixed(3)}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRiceTime = riceWindUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\nuniform float uRiceTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float _swayH = clamp(position.y, 0.0, 1.5);
          #ifdef USE_INSTANCING
            float _phase = instanceMatrix[3][0] * 0.45 + instanceMatrix[3][2] * 0.38;
          #else
            float _phase = 0.0;
          #endif
          transformed.x += sin(uRiceTime * 1.9 + _phase) * _swayH * _swayH * ${amp.toFixed(3)};
          transformed.z += cos(uRiceTime * 1.45 + _phase * 0.8) * _swayH * _swayH * ${(amp * 0.6).toFixed(3)};`
        );
    };
  };

  const riceLeafMat = track(
    new THREE.MeshStandardMaterial({
      color: RICE_LEAF_TINT_OK.clone(),
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  attachRiceWind(riceLeafMat, 0.065);

  const ricePanicleMat = track(
    new THREE.MeshStandardMaterial({
      color: RICE_EAR_TINT_OK.clone(),
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  attachRiceWind(ricePanicleMat, 0.085);

  const riceCoords: Array<[number, number, number]> = [];
  const riceCols = 10;
  const riceRows = 10;
  for (let ix = 0; ix < riceCols; ix++) {
    for (let iz = 0; iz < riceRows; iz++) {
      const rx = 6.3 + ix * 1.5 + ((iz % 2) * 0.32);
      const rz = -26.2 + iz * 1.65 + ((ix % 2) * 0.24);
      if (Math.abs(rx - 13.2) < 0.75 || Math.abs(rz - -18.5) < 0.75) continue;
      const sc = 0.96 + ((ix * 7 + iz * 11) % 5) * 0.09;
      riceCoords.push([rx, rz, sc]);
    }
  }

  const riceLeafMesh = new THREE.InstancedMesh(riceGeos.leafGeo, riceLeafMat, riceCoords.length);
  const ricePanicleMesh = new THREE.InstancedMesh(
    riceGeos.panicleGeo,
    ricePanicleMat,
    riceCoords.length
  );
  riceLeafMesh.receiveShadow = true;
  ricePanicleMesh.receiveShadow = true;
  riceLeafMesh.castShadow = true;
  ricePanicleMesh.castShadow = true;

  riceCoords.forEach(([rx, rz, sc], idx) => {
    _tmpPos.set(rx, BANK_Y + 0.02, rz);
    _tmpEuler.set(0, idx * 1.37, 0);
    _tmpQuat.setFromEuler(_tmpEuler);
    _tmpScale.set(sc, sc * (0.95 + (idx % 3) * 0.06), sc);
    _tmpMatrix.compose(_tmpPos, _tmpQuat, _tmpScale);
    riceLeafMesh.setMatrixAt(idx, _tmpMatrix);
    ricePanicleMesh.setMatrixAt(idx, _tmpMatrix);
  });
  riceLeafMesh.instanceMatrix.needsUpdate = true;
  ricePanicleMesh.instanceMatrix.needsUpdate = true;
  riceLeafMesh.computeBoundingSphere();
  ricePanicleMesh.computeBoundingSphere();
  scene.add(riceLeafMesh, ricePanicleMesh);

  addClickProxy('orchard', [-10.0, 2.1, -18.0], [11.5, 4.0, 14.0], 'Vườn Cây Ăn Trái');
  addClickProxy('orchard', [13.2, 1.8, -18.5], [16.5, 3.0, 18.0], 'Ruộng Lúa Cần Thơ');

  // ==========================================================
  // 12. CÂY DỪA VEN SÔNG & RỪNG CÂY CHÂN TRỜI
  // ==========================================================
  const coconutPalms: Array<{ group: THREE.Group; phase: number }> = [];
  const palmAssets = createCoconutPalmAssets(maxAnisotropy);
  track(palmAssets);
  const buildCoconutPalm = (x: number, z: number, height = 5.6, leanX = 0.24, leanZ = 0.06) => {
    const { group, crown } = palmAssets.createPalm(x, BANK_Y, z, height, leanX, leanZ);
    scene.add(group);
    coconutPalms.push({ group: crown, phase: Math.random() * Math.PI * 2 });
  };

  buildCoconutPalm(-9.2, 3.8, 5.2, 0.22);
  buildCoconutPalm(-22.5, 3.2, 5.8, -0.15);
  buildCoconutPalm(9.5, 3.6, 5.5, -0.18);
  buildCoconutPalm(19.5, 2.8, 6.0, -0.12);
  buildCoconutPalm(-3.8, -28.0, 5.6, 0.14);
  buildCoconutPalm(4.2, -29.2, 5.3, -0.14);
  // Bờ Nam sông Hậu
  buildCoconutPalm(-18, 22.2, 6.2, 0.12);
  buildCoconutPalm(-4, 21.8, 5.8, -0.15);
  buildCoconutPalm(8, 22.4, 6.0, 0.18);
  buildCoconutPalm(22, 21.9, 5.5, -0.12);

  // Cây bụi & cây ven chân trời (InstancedMesh tạo đường viền tự nhiên)
  const bgTreeCount = 46;
  const bgTrunkGeo = track(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6));
  const bgCrownGeo = track(new THREE.DodecahedronGeometry(1.55, 0));
  const bgTrunkMesh = new THREE.InstancedMesh(bgTrunkGeo, trunkMat, bgTreeCount);
  const bgCrownMesh = new THREE.InstancedMesh(
    bgCrownGeo,
    track(new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true })),
    bgTreeCount
  );
  const treeTints = [
    new THREE.Color('#3b8644'),
    new THREE.Color('#4d9950'),
    new THREE.Color('#2f7339'),
    new THREE.Color('#5ea655'),
  ];
  for (let i = 0; i < bgTreeCount; i++) {
    let tx = 0;
    let tz = 0;
    if (i < 16) {
      tx = -46 + i * 6.2;
      tz = -36 - (i % 3) * 3.5;
    } else if (i < 30) {
      tx = -42 + (i - 16) * 6.5;
      tz = 27 + (i % 4) * 3.2;
    } else if (i < 38) {
      tx = -29 - (i % 3) * 4.5;
      tz = -24 + (i - 30) * 4.2;
    } else {
      tx = 29 + (i % 3) * 4.5;
      tz = -24 + (i - 38) * 4.2;
    }
    const sc = 0.85 + (i % 5) * 0.14;
    _tmpPos.set(tx, BANK_Y + 0.8 * sc, tz);
    _tmpEuler.set(0, i * 0.9, 0);
    _tmpQuat.setFromEuler(_tmpEuler);
    _tmpScale.set(sc, sc, sc);
    _tmpMatrix.compose(_tmpPos, _tmpQuat, _tmpScale);
    bgTrunkMesh.setMatrixAt(i, _tmpMatrix);

    _tmpPos.set(tx, BANK_Y + 2.4 * sc, tz);
    _tmpScale.set(sc, sc * 0.95, sc);
    _tmpMatrix.compose(_tmpPos, _tmpQuat, _tmpScale);
    bgCrownMesh.setMatrixAt(i, _tmpMatrix);
    bgCrownMesh.setColorAt(i, treeTints[i % treeTints.length]);
  }
  bgTrunkMesh.instanceMatrix.needsUpdate = true;
  bgCrownMesh.instanceMatrix.needsUpdate = true;
  if (bgCrownMesh.instanceColor) bgCrownMesh.instanceColor.needsUpdate = true;
  bgTrunkMesh.computeBoundingSphere();
  bgCrownMesh.computeBoundingSphere();
  scene.add(bgTrunkMesh, bgCrownMesh);

  // ==========================================================
  // 13. ĐÁM MÂY TRẮNG & ĐÀN CÒ TRẮNG BAY TRÊN SÔNG
  // ==========================================================
  const cloudMat = track(
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true })
  );
  const clouds: Array<{ group: THREE.Group; speed: number }> = [];
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    const parts = [
      [0, 0, 0, 2.2],
      [1.8, -0.25, 0.3, 1.55],
      [-1.7, -0.2, -0.2, 1.65],
    ];
    parts.forEach(([px, py, pz, r]) => {
      const m = new THREE.Mesh(track(new THREE.DodecahedronGeometry(r, 0)), cloudMat);
      m.position.set(px, py, pz);
      m.scale.set(1.25, 0.72, 0.9);
      cg.add(m);
    });
    cg.position.set(-45 + i * 18, 22 + (i % 3) * 3, -24 + (i % 4) * 14);
    scene.add(cg);
    clouds.push({ group: cg, speed: 0.45 + (i % 3) * 0.22 });
  }

  // Đàn cò trắng nhỏ lướt qua bầu trời Cần Thơ
  const egretMat = track(new THREE.MeshBasicMaterial({ color: '#f8fafc', side: THREE.DoubleSide }));
  const egrets: Array<{
    group: THREE.Group;
    leftW: THREE.Mesh;
    rightW: THREE.Mesh;
    phase: number;
    radius: number;
    height: number;
  }> = [];
  for (let i = 0; i < 5; i++) {
    const eg = new THREE.Group();
    const wingGeo = track(new THREE.PlaneGeometry(0.9, 0.28));
    const lw = new THREE.Mesh(wingGeo, egretMat);
    lw.position.x = -0.45;
    lw.rotation.x = Math.PI / 2;
    const rw = new THREE.Mesh(wingGeo, egretMat);
    rw.position.x = 0.45;
    rw.rotation.x = Math.PI / 2;
    eg.add(lw, rw);
    scene.add(eg);
    egrets.push({
      group: eg,
      leftW: lw,
      rightW: rw,
      phase: i * 1.25,
      radius: 14 + i * 3.5,
      height: 11.5 + (i % 3) * 1.8,
    });
  }

  // ==========================================================
  // 14. VÒNG CẬP NHẬT HOẠT ẢNH MƯỢT THEO DELTA TIME
  // ==========================================================
  let currentTankLevel = 0.15;
  let lastDisplayedSalinity = -99;
  const currentRiverColor = RIVER_FRESH.clone();
  const currentCanalColor = CANAL_FRESH.clone();
  const currentCropColor = CROP_HEALTHY.clone();
  const currentRiceLeafTint = RICE_LEAF_TINT_OK.clone();
  const currentRiceEarTint = RICE_EAR_TINT_OK.clone();

  drawSalinityScreen(screenCanvas.ctx, screenCanvas.texture, 1.8);

  const update: SceneController['update'] = (elapsed, delta, state) => {
    const dt = Math.min(delta, 0.08);

    // 1. Sóng cuộn GPU, bản đồ pháp tuyến trôi, bọt sóng ven bờ & gợn nước quanh mạn ghe
    waveSystem.update(elapsed, dt, {
      gateClosed: state.gateClosed,
      riverSalinity: state.riverSalinity,
      canalSalinity: state.canalSalinity,
      boatPos: [heroBoat.group.position.x, heroBoat.group.position.z],
    });

    // 2. Chuyển màu nước theo độ mặn (sông Hậu phù sa nâu đục vs kênh nội đồng xanh rêu dịu)
    const salinityToColor = (
      sal: number,
      fresh: THREE.Color,
      warn: THREE.Color,
      salty: THREE.Color,
      target: THREE.Color
    ) => {
      if (sal < 1.5) {
        target.copy(fresh).lerp(warn, Math.max(0, sal / 1.5));
      } else {
        target.copy(warn).lerp(salty, Math.min(1, (sal - 1.5) / 3.0));
      }
    };
    salinityToColor(state.riverSalinity, RIVER_FRESH, RIVER_WARN, RIVER_SALTY, _tmpColor);
    currentRiverColor.lerp(_tmpColor, 1 - Math.exp(-3.0 * dt));
    songHauMat.color.copy(currentRiverColor);

    // Mực nước sông Hậu và kênh nội đồng dâng/hạ nhẹ theo số đo cm (luôn thấp hơn cầu đi bộ y=1.72!)
    const targetOuterY = 0.04 + THREE.MathUtils.clamp((state.outerWaterCm - 135) * 0.004, -0.06, 0.34);
    const targetInnerY = 0.04 + THREE.MathUtils.clamp((state.innerWaterCm - 130) * 0.004, -0.06, 0.3);
    songHauMesh.position.y = THREE.MathUtils.damp(songHauMesh.position.y, targetOuterY, 2.4, dt);
    canalMesh.position.y = THREE.MathUtils.damp(canalMesh.position.y, targetInnerY, 2.4, dt);

    salinityToColor(state.canalSalinity, CANAL_FRESH, CANAL_WARN, CANAL_SALTY, _tmpColor);
    if (state.closedLong) {
      _tmpColor.lerp(CANAL_STAGNANT, 0.58);
    }
    currentCanalColor.lerp(_tmpColor, 1 - Math.exp(-3.0 * dt));
    canalMat.color.copy(currentCanalColor);

    // 3. Chuyển màu vườn cây & ruộng lúa theo chỉ số sức khỏe cây trồng
    const stressT = THREE.MathUtils.clamp(1 - state.cropHealth / 100, 0, 1);
    _tmpColor.copy(CROP_HEALTHY).lerp(CROP_STRESSED, Math.min(1, stressT * 1.35));
    currentCropColor.lerp(_tmpColor, 1 - Math.exp(-2.8 * dt));
    orchardMat.color.copy(currentCropColor);

    _tmpColor.copy(RICE_LEAF_TINT_OK).lerp(RICE_LEAF_TINT_STRESS, Math.min(1, stressT * 1.35));
    currentRiceLeafTint.lerp(_tmpColor, 1 - Math.exp(-2.8 * dt));
    riceLeafMat.color.copy(currentRiceLeafTint);

    _tmpColor.copy(RICE_EAR_TINT_OK).lerp(RICE_EAR_TINT_STRESS, Math.min(1, stressT * 1.35));
    currentRiceEarTint.lerp(_tmpColor, 1 - Math.exp(-2.8 * dt));
    ricePanicleMat.color.copy(currentRiceEarTint);

    riceWindUniform.value = elapsed;

    // 4. Đóng / mở cửa van thép (~3s), ty piston sáng bóng, phao dẫn luồng, ghe gỗ chờ & lục bình
    sluiceRig.update(elapsed, dt, {
      gateClosed: state.gateClosed,
      riverSalinity: state.riverSalinity,
      canalSalinity: state.canalSalinity,
      outerWaterCm: state.outerWaterCm,
      innerWaterCm: state.innerWaterCm,
      closedLong: state.closedLong,
    });

    // 5. Hoạt ảnh mũi tên dòng chảy mặn (nổi cao hơn đỉnh sóng)
    const flowSpeed = 0.08 + state.riverSalinity * 0.025;
    riverArrows.forEach((ra) => {
      const p = (ra.phase + elapsed * flowSpeed) % 1;
      ra.mesh.position.set(28 - p * 56, 0.36, ra.laneZ);
      ra.mesh.visible = true;
    });

    const saltActive = state.canalSalinity >= 0.8 || !state.gateClosed;
    canalArrows.forEach((ca, idx) => {
      if (state.gateClosed) {
        // Cống đóng: mũi tên chỉ hiện ngắn bên ngoài cửa cống báo hiệu nước mặn bị chặn lại!
        const p = (ca.phase + elapsed * 0.12) % 1;
        ca.mesh.position.set((idx % 2 === 0 ? -0.9 : 0.9), 0.34, 7.6 - p * 3.8);
        ca.mesh.visible = true;
      } else {
        const p = (ca.phase + elapsed * (0.14 + state.riverSalinity * 0.02)) % 1;
        ca.mesh.position.set((idx % 2 === 0 ? -0.8 : 0.8), 0.34, 6.2 - p * 26);
        ca.mesh.visible = saltActive;
      }
    });

    // 6. Trạm đo độ mặn: cập nhật đèn báo & màn hình số
    lampGreenMat.emissiveIntensity = state.canalSalinity < 1.0 ? 1.5 : 0.08;
    lampYellowMat.emissiveIntensity =
      state.canalSalinity >= 1.0 && state.canalSalinity < 4.0 ? 1.6 : 0.08;
    lampRedMat.emissiveIntensity = state.canalSalinity >= 4.0 ? 1.8 : 0.08;

    if (Math.abs(state.canalSalinity - lastDisplayedSalinity) >= 0.05) {
      lastDisplayedSalinity = state.canalSalinity;
      drawSalinityScreen(screenCanvas.ctx, screenCanvas.texture, state.canalSalinity);
    }

    // 7. Bồn trữ nước ngọt dâng đầy khi chọn phương án bền vững
    const targetTank = state.hasWaterStorage ? 0.95 : 0.15;
    currentTankLevel = THREE.MathUtils.damp(currentTankLevel, targetTank, 3.0, dt);
    tankWater.scale.y = currentTankLevel;
    tankWater.position.y = 0.38 + (1.75 * currentTankLevel) * 0.5;

    // 8. Hoạt ảnh Bác Hai: khi ở tab "Cống Ngăn Mặn" đứng cạnh tủ điện đưa tay chỉ về cửa van thép & thước đo nước
    const atSluice = state.activeSpot === 'sluice';
    const bhTargetX = atSluice ? -4.45 : -5.2;
    const bhTargetY = atSluice ? BANK_Y : 0.61;
    const bhTargetZ = atSluice ? 3.48 : 5.4;
    bacHai.root.position.set(
      THREE.MathUtils.damp(bacHai.root.position.x, bhTargetX, 10, dt),
      THREE.MathUtils.damp(bacHai.root.position.y, bhTargetY, 10, dt),
      THREE.MathUtils.damp(bacHai.root.position.z, bhTargetZ, 10, dt)
    );

    if (atSluice) {
      // Quay chéo về phía cửa van thép & thước đo mực nước đỏ - trắng
      const gateYaw = Math.atan2(0 - bacHai.root.position.x, 1.8 - bacHai.root.position.z);
      let diff = gateYaw - bacHai.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      bacHai.root.rotation.y += diff * (1 - Math.exp(-6.0 * dt));
    } else {
      const dxBH = player.root.position.x - bacHai.root.position.x;
      const dzBH = player.root.position.z - bacHai.root.position.z;
      const distBH = Math.hypot(dxBH, dzBH);
      if (distBH < 10.5) {
        const targetYaw = Math.atan2(dxBH, dzBH);
        let diff = targetYaw - bacHai.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bacHai.root.rotation.y += diff * (1 - Math.exp(-3.5 * dt));
      }
    }
    bacHai.updateAnimation(elapsed, dt, {
      isSpeaking: state.bacHaiSpeaking || atSluice,
      highlight: state.highlightSpot === 'dock' || atSluice,
      pointTargetAngle: atSluice ? -0.35 : state.highlightSpot === 'station' ? 0.5 : 0,
    });

    player.updateAnimation(elapsed, dt, {
      isWalking: state.playerWalking,
      highlight: true,
    });

    villageNPCs.forEach((npc, idx) => {
      npc.updateAnimation(elapsed, dt, {
        isSpeaking: idx === 0 && Math.sin(elapsed * 0.5) > 0.72,
      });
    });

    // 9. Cả 3 xuồng ba lá đều chèo và tiến tới nhịp nhàng dọc sông Hậu
    glidingBoats.forEach((b) => {
      const span = 58;
      const travel = ((elapsed * b.speed + b.offset * span) % span) - span * 0.5;
      const bx = b.dir * travel;
      b.rig.group.position.x = bx;
      b.rig.group.position.z = b.laneZ + Math.sin(elapsed * 0.45 + b.offset * 6) * 0.25;
      const wy = waveSystem.getRiverHeightAt(bx, b.rig.group.position.z, elapsed);
      b.rig.update(elapsed, dt, { rowSpeed: b.rowSpeed, waveY: wy * 0.85 });
    });

    // 10. Tàu dừa đung đưa gió sông
    coconutPalms.forEach((p) => {
      p.group.rotation.z = Math.sin(elapsed * 1.1 + p.phase) * 0.045;
    });

    // 11. Mây trôi & cò trắng lượn
    clouds.forEach((c) => {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 58) c.group.position.x = -58;
    });

    egrets.forEach((e) => {
      const ang = elapsed * 0.32 + e.phase;
      e.group.position.set(
        Math.cos(ang) * e.radius,
        e.height + Math.sin(elapsed * 1.4 + e.phase) * 0.6,
        Math.sin(ang) * (e.radius * 0.65)
      );
      e.group.rotation.y = -ang;
      const flap = Math.sin(elapsed * 5.2 + e.phase * 2) * 0.45;
      e.leftW.rotation.y = flap;
      e.rightW.rotation.y = -flap;
    });
  };

  const dispose = () => {
    disposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Bỏ qua lỗi giải phóng trùng lặp
      }
    });
  };

  return {
    interactiveProxies,
    player,
    setPlayerAppearance: (appearance) => player.applyAppearance?.(appearance),
    update,
    dispose,
  };
}
