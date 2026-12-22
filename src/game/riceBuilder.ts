// Module tạo cụm lúa 3D chân thực theo đúng dáng ảnh thực tế:
// - Gốc bó chặt gọn gàng màu xanh đậm
// - 14 lá lúa mảnh, dài, vươn thẳng rồi hơi uốn cong với mũi nhọn sắc nét và gân giữa hình chữ V
// - 6 bông lúa trĩu nặng uốn cong ra ngoài, chia nhánh phụ rủ xuống với chùm hạt thóc hình giọt nước
// - Chuyển sắc tự nhiên bằng vertex color: xanh đậm gốc -> xanh non lá -> xanh vàng cuống -> vàng óng hạt thóc
// Tối ưu FPS bằng BufferGeometry gộp + InstancedMesh + sóng gió nhẹ qua shader.

import * as THREE from 'three';

interface GeoBuilder {
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

function createGeoBuilder(): GeoBuilder {
  return { positions: [], normals: [], colors: [], indices: [] };
}

function pushTri(
  b: GeoBuilder,
  a: THREE.Vector3,
  c: THREE.Vector3,
  d: THREE.Vector3,
  ca: THREE.Color,
  cc: THREE.Color,
  cd: THREE.Color
) {
  const base = b.positions.length / 3;
  b.positions.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  b.colors.push(ca.r, ca.g, ca.b, cc.r, cc.g, cc.b, cd.r, cd.g, cd.b);

  const e1x = c.x - a.x;
  const e1y = c.y - a.y;
  const e1z = c.z - a.z;
  const e2x = d.x - a.x;
  const e2y = d.y - a.y;
  const e2z = d.z - a.z;
  let nx = e1y * e2z - e1z * e2y;
  let ny = e1z * e2x - e1x * e2z;
  let nz = e1x * e2y - e1y * e2x;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;

  b.normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  b.indices.push(base, base + 1, base + 2);
}

function toBufferGeometry(b: GeoBuilder): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
  geo.setIndex(b.indices);
  geo.computeBoundingSphere();
  return geo;
}

// Hạt lúa hình giọt nước thuôn nhọn 2 đầu (6 tam giác nhẹ máy nhưng nhìn rất đầy đặn)
function addRiceGrain(
  b: GeoBuilder,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  radius: number,
  colorBase: THREE.Color,
  colorTip: THREE.Color
) {
  const up = dir.clone().normalize();
  const helper = Math.abs(up.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const sideA = new THREE.Vector3().crossVectors(up, helper).normalize();
  const sideB = new THREE.Vector3().crossVectors(up, sideA).normalize();

  const p0 = origin.clone();
  const pTip = origin.clone().addScaledVector(up, length);
  const mid = origin.clone().addScaledVector(up, length * 0.45);

  const r1 = mid.clone().addScaledVector(sideA, radius);
  const r2 = mid.clone().addScaledVector(sideB, radius * 0.72);
  const r3 = mid.clone().addScaledVector(sideA, -radius);
  const r4 = mid.clone().addScaledVector(sideB, -radius * 0.72);

  const midCol = colorBase.clone().lerp(colorTip, 0.45);

  // Nửa dưới (gốc hạt)
  pushTri(b, p0, r1, r2, colorBase, midCol, midCol);
  pushTri(b, p0, r2, r3, colorBase, midCol, midCol);
  pushTri(b, p0, r3, r4, colorBase, midCol, midCol);
  pushTri(b, p0, r4, r1, colorBase, midCol, midCol);

  // Nửa trên (mũi hạt)
  pushTri(b, r1, pTip, r2, midCol, colorTip, midCol);
  pushTri(b, r2, pTip, r3, midCol, colorTip, midCol);
  pushTri(b, r3, pTip, r4, midCol, colorTip, midCol);
  pushTri(b, r4, pTip, r1, midCol, colorTip, midCol);
}

// Cuống ngắn nối hạt / cọng bông mảnh
function addStemSegment(
  b: GeoBuilder,
  a: THREE.Vector3,
  c: THREE.Vector3,
  width: number,
  colA: THREE.Color,
  colC: THREE.Color
) {
  const dir = new THREE.Vector3().subVectors(c, a).normalize();
  const helper = Math.abs(dir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const side = new THREE.Vector3().crossVectors(dir, helper).normalize().multiplyScalar(width);

  const sideEnd = side.clone().multiplyScalar(0.85);
  const aL = a.clone().sub(side);
  const aR = a.clone().add(side);
  const cL = c.clone().sub(sideEnd);
  const cR = c.clone().add(sideEnd);
  pushTri(b, aL, aR, cR, colA, colA, colC);
  pushTri(b, aL, cR, cL, colA, colC, colC);
}

export interface RiceClumpGeometries {
  leafGeo: THREE.BufferGeometry;
  panicleGeo: THREE.BufferGeometry;
}

export function createRiceClumpGeometries(): RiceClumpGeometries {
  const leafBuilder = createGeoBuilder();
  const panicleBuilder = createGeoBuilder();

  // Bảng màu sát ảnh thực tế
  const cRoot = new THREE.Color('#3b6e18');      // Xanh đậm sát gốc
  const cMidLeaf = new THREE.Color('#66b82d');   // Xanh mạ tươi giữa thân lá
  const cTipLeaf = new THREE.Color('#9cd846');   // Xanh vàng óng đầu lá đón nắng

  const cStemGreen = new THREE.Color('#6ea32b'); // Cuống bông xanh cốm
  const cGrainGreenGold = new THREE.Color('#aec43b'); // Hạt trên xanh vàng
  const cGrainGold = new THREE.Color('#e6b63b'); // Hạt chín vàng óng
  const cGrainAmber = new THREE.Color('#d2972a'); // Hạt vàng đậm cuối nhánh

  // Helper tạo 1 bẹ lá / lá lúa cong vươn thẳng có nếp gân chữ V sắc nét
  const addBlade = (
    angleY: number,
    baseRadius: number,
    height: number,
    archOut: number,
    maxWidth: number,
    droopTip: number
  ) => {
    const segs = 5;
    const radDir = new THREE.Vector3(Math.cos(angleY), 0, Math.sin(angleY));
    const sideDir = new THREE.Vector3(-Math.sin(angleY), 0, Math.cos(angleY));

    const leftPts: THREE.Vector3[] = [];
    const midPts: THREE.Vector3[] = [];
    const rightPts: THREE.Vector3[] = [];
    const segCols: THREE.Color[] = [];

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      // Mở rộng dần rồi uốn cong mềm ở gần mũi lá
      const r = baseRadius + archOut * Math.pow(t, 1.48);
      const y = height * t - droopTip * Math.pow(Math.max(0, t - 0.55) / 0.45, 2.0);
      // Lá mảnh ở gốc bẹ, nở nhẹ ở giữa và vuốt nhọn sắc như kiếm ở đầu
      const widthFactor =
        t < 0.25 ? 0.58 + (t / 0.25) * 0.42 : Math.pow(1 - (t - 0.25) / 0.75, 1.15);
      const w = maxWidth * Math.max(0, widthFactor);
      const fold = w * 0.32;

      const center = new THREE.Vector3()
        .addScaledVector(radDir, r)
        .add(new THREE.Vector3(0, y, 0));
      const spine = center.clone().addScaledVector(radDir, -fold * 0.65);

      midPts.push(spine);
      leftPts.push(center.clone().addScaledVector(sideDir, -w).addScaledVector(radDir, fold));
      rightPts.push(center.clone().addScaledVector(sideDir, w).addScaledVector(radDir, fold));

      const col = new THREE.Color();
      if (t < 0.45) {
        col.copy(cRoot).lerp(cMidLeaf, t / 0.45);
      } else {
        col.copy(cMidLeaf).lerp(cTipLeaf, (t - 0.45) / 0.55);
      }
      segCols.push(col);
    }

    for (let s = 0; s < segs; s++) {
      if (s === segs - 1) {
        // Mũi lá nhọn sắc
        pushTri(leafBuilder, leftPts[s], midPts[s], midPts[s + 1], segCols[s], segCols[s], segCols[s + 1]);
        pushTri(leafBuilder, midPts[s], rightPts[s], midPts[s + 1], segCols[s], segCols[s], segCols[s + 1]);
      } else {
        // Nửa trái lá
        pushTri(leafBuilder, leftPts[s], midPts[s], midPts[s + 1], segCols[s], segCols[s], segCols[s + 1]);
        pushTri(leafBuilder, leftPts[s], midPts[s + 1], leftPts[s + 1], segCols[s], segCols[s + 1], segCols[s + 1]);
        // Nửa phải lá
        pushTri(leafBuilder, midPts[s], rightPts[s], rightPts[s + 1], segCols[s], segCols[s], segCols[s + 1]);
        pushTri(leafBuilder, midPts[s], rightPts[s + 1], midPts[s + 1], segCols[s], segCols[s + 1], segCols[s + 1]);
      }
    }
  };

  // 1. Dựng bó gốc lá vươn cao (6 lá trung tâm đứng thẳng + 8 lá ngoài xòe nhẹ)
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.2;
    const h = 1.24 + (i % 3) * 0.14;
    addBlade(ang, 0.032, h, 0.24 + (i % 2) * 0.08, 0.044, 0.06);
  }
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.42;
    const h = 0.96 + (i % 4) * 0.12;
    addBlade(ang, 0.052, h, 0.46 + (i % 3) * 0.12, 0.048, 0.14 + (i % 2) * 0.06);
  }
  // Thêm 2 lá thấp ở gốc bó cho tròn dày như ảnh mẫu
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.1;
    addBlade(ang, 0.062, 0.62, 0.3, 0.052, 0.09);
  }

  // 2. Dựng 6 bông lúa trĩu nặng uốn cong vòng cung ra ngoài (giống ảnh thật)
  const panicleCount = 6;
  for (let p = 0; p < panicleCount; p++) {
    const baseAngle = (p / panicleCount) * Math.PI * 2 + (p % 2 === 0 ? 0.12 : -0.1);
    const rad = new THREE.Vector3(Math.cos(baseAngle), 0, Math.sin(baseAngle));
    const side = new THREE.Vector3(-Math.sin(baseAngle), 0, Math.cos(baseAngle));

    const peakY = 1.05 + (p % 3) * 0.11;
    const reach = 0.56 + (p % 2) * 0.14;
    const droopEndY = 0.42 + (p % 3) * 0.08;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rad.x * 0.035, 0.04, rad.z * 0.035),
      new THREE.Vector3(rad.x * 0.12, peakY * 0.68, rad.z * 0.12),
      new THREE.Vector3(rad.x * (reach * 0.52), peakY, rad.z * (reach * 0.52)),
      new THREE.Vector3(rad.x * (reach * 0.92), peakY * 0.78, rad.z * (reach * 0.92)),
      new THREE.Vector3(rad.x * (reach * 1.12), droopEndY, rad.z * (reach * 1.12)),
    ]);

    const stemPts = curve.getPoints(9);
    for (let s = 0; s < stemPts.length - 1; s++) {
      const t0 = s / (stemPts.length - 1);
      const t1 = (s + 1) / (stemPts.length - 1);
      const col0 = cStemGreen.clone().lerp(cGrainGold, t0 * 0.75);
      const col1 = cStemGreen.clone().lerp(cGrainGold, t1 * 0.75);
      addStemSegment(panicleBuilder, stemPts[s], stemPts[s + 1], 0.011 * (1 - t0 * 0.35), col0, col1);
    }

    // Dọc phần uốn cong rủ xuống của bông lúa (từ t = 0.42 đến 0.98) gắn các nhánh phụ rủ hạt thóc
    const grainClusters = 7;
    for (let g = 0; g < grainClusters; g++) {
      const u = 0.42 + (g / (grainClusters - 1)) * 0.55;
      const anchor = curve.getPoint(u);
      const tangent = curve.getTangent(u).normalize();

      // Số hạt trên mỗi tầng dày ở giữa bông, thon về chóp
      const fullness = Math.sin(((u - 0.35) / 0.65) * Math.PI);
      const branchSides = g % 2 === 0 ? [-1, 1, 0] : [1, -1];

      branchSides.forEach((bSide, bIdx) => {
        const dropLen = 0.09 + fullness * 0.08 + (bIdx === 2 ? 0.05 : 0);
        const branchDir = tangent
          .clone()
          .multiplyScalar(0.45)
          .add(new THREE.Vector3(0, -1.05, 0))
          .addScaledVector(side, bSide * 0.28)
          .addScaledVector(rad, 0.12)
          .normalize();

        const bEnd = anchor.clone().addScaledVector(branchDir, dropLen * 0.55);
        const cTop = cGrainGreenGold.clone().lerp(cGrainGold, Math.min(1, u * 1.15 - 0.2));
        const cBot = cGrainGold.clone().lerp(cGrainAmber, Math.min(1, u));

        // 2–3 hạt thóc thuôn dài treo thành chuỗi rủ mềm trên mỗi nhánh phụ
        const grainDir = branchDir.clone().lerp(new THREE.Vector3(0, -1, 0), 0.38).normalize();
        const g1Start = anchor.clone().addScaledVector(side, bSide * 0.018);
        addRiceGrain(panicleBuilder, g1Start, grainDir, 0.082, 0.022, cTop, cBot);

        if (fullness > 0.35) {
          addRiceGrain(
            panicleBuilder,
            bEnd.clone().addScaledVector(side, bSide * 0.014),
            grainDir,
            0.08,
            0.021,
            cTop.clone().lerp(cGrainGold, 0.4),
            cBot
          );
        }
        if (bIdx < 2 && g >= 1 && g <= grainClusters - 2) {
          addRiceGrain(
            panicleBuilder,
            bEnd.clone().add(new THREE.Vector3(0, -0.04, 0)).addScaledVector(rad, 0.015),
            grainDir,
            0.075,
            0.02,
            cGrainGold,
            cGrainAmber
          );
        }
      });
    }
  }

  return {
    leafGeo: toBufferGeometry(leafBuilder),
    panicleGeo: toBufferGeometry(panicleBuilder),
  };
}
