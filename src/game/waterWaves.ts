// Module tạo sóng nước sông Hậu & kênh rạch sống động bằng GPU shader (onBeforeCompile):
// - Kết hợp 3 tầng sóng cuộn thực thụ theo hướng dòng chảy + pháp tuyến tính giải tích
//   để mặt sông lấp lánh ánh nắng từng đợt sóng rõ nét
// - Bản đồ pháp tuyến (normal map) cuộn mượt tạo gợn nước li ti trên khắp mặt sông
// - Bọt nước trắng kem lăn tăn ở đỉnh sóng, dải sóng vỗ ven bờ & gợn sóng quanh mạn ghe
// - Tự điều chỉnh cường độ sóng kênh rạch khi cống ngăn mặn ĐÓNG (êm ả) / MỞ (nước tràn mạnh)

import * as THREE from 'three';

export interface WaterWaveController {
  riverUniforms: {
    uWaveTime: { value: number };
    uWaveAmp: { value: number };
    uWaveSpeed: { value: number };
  };
  canalUniforms: {
    uWaveTime: { value: number };
    uWaveAmp: { value: number };
    uWaveSpeed: { value: number };
  };
  riverNormalMap: THREE.CanvasTexture;
  canalNormalMap: THREE.CanvasTexture;
  foamGroup: THREE.Group;
  update: (
    elapsed: number,
    delta: number,
    state: {
      gateClosed: boolean;
      riverSalinity: number;
      canalSalinity: number;
      boatPos?: [number, number];
    }
  ) => void;
  getRiverHeightAt: (x: number, z: number, elapsed: number) => number;
  dispose: () => void;
}

// Sinh seamless tileable normal map gợn sóng nước (linear space, không dùng SRGB)
function createWaterNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const heightAt = (u: number, v: number): number => {
    const a = u * Math.PI * 2;
    const b = v * Math.PI * 2;
    return (
      Math.sin(a * 3 + b * 1) * 0.45 +
      Math.cos(a * 2 - b * 4) * 0.35 +
      Math.sin(a * 6 + b * 5) * 0.2 +
      Math.cos(a * 5 - b * 2) * 0.18 +
      Math.sin(a * 1 + b * 7) * 0.14
    );
  };

  const eps = 1 / size;
  const strength = 2.6;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const hL = heightAt(u - eps, v);
      const hR = heightAt(u + eps, v);
      const hD = heightAt(u, v - eps);
      const hU = heightAt(u, v + eps);

      let nx = (hL - hR) * strength;
      let ny = (hD - hU) * strength;
      let nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

// Texture vòng/dải bọt nước trắng kem vỗ bờ & quanh mạn ghe
function createFoamRibbonTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 64);

  // Dải bọt gợn lượn sóng mềm
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * 512;
    const waveY = 30 + Math.sin((i / 64) * Math.PI * 8) * 10;
    const r = 10 + (i % 4) * 4;
    const grad = ctx.createRadialGradient(x, waveY, 2, x, waveY, r);
    grad.addColorStop(0, 'rgba(255, 252, 240, 0.72)');
    grad.addColorStop(0.55, 'rgba(245, 240, 224, 0.35)');
    grad.addColorStop(1, 'rgba(245, 240, 224, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, waveY, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

// Texture gợn sóng đồng tâm quanh thân ghe gỗ
function createBoatRippleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  ctx.strokeStyle = 'rgba(255, 250, 232, 0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 88, 38, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 252, 242, 0.36)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 112, 54, 0, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

// Gắn shader sóng cuộn + bọt đỉnh sóng vào MeshStandardMaterial
export function attachWaveShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: {
    uWaveTime: { value: number };
    uWaveAmp: { value: number };
    uWaveSpeed: { value: number };
  },
  cacheKey: string,
  dir: [number, number],
  freqScale: number,
  foamStrength: number
): void {
  const dirLen = Math.hypot(dir[0], dir[1]) || 1;
  const dx = dir[0] / dirLen;
  const dz = dir[1] / dirLen;

  mat.customProgramCacheKey = () => `mekong-wave-${cacheKey}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaveTime = uniforms.uWaveTime;
    shader.uniforms.uWaveAmp = uniforms.uWaveAmp;
    shader.uniforms.uWaveSpeed = uniforms.uWaveSpeed;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWaveTime;
        uniform float uWaveAmp;
        uniform float uWaveSpeed;
        varying float vWaveCrest;
        varying vec2 vWaveLocalXZ;`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        float _tW = uWaveTime * uWaveSpeed;
        float _p1 = (position.x * ${(dx * 0.42 * freqScale).toFixed(4)} + position.z * ${(dz * 0.42 * freqScale).toFixed(4)}) + _tW * 2.1;
        float _p2 = (position.x * ${(dx * 0.85 * freqScale - dz * 0.35 * freqScale).toFixed(4)} + position.z * ${(dz * 0.85 * freqScale + dx * 0.35 * freqScale).toFixed(4)}) + _tW * 3.1;
        float _p3 = (position.x * ${(dx * 1.45 * freqScale + dz * 0.55 * freqScale).toFixed(4)} + position.z * ${(dz * 1.45 * freqScale - dx * 0.55 * freqScale).toFixed(4)}) + _tW * 4.2;

        float _dhdx = (
          cos(_p1) * ${(0.42 * freqScale * dx * 0.58).toFixed(4)} +
          cos(_p2) * ${(0.85 * freqScale * (dx - dz * 0.41) * 0.28).toFixed(4)} +
          cos(_p3) * ${(1.45 * freqScale * (dx + dz * 0.38) * 0.14).toFixed(4)}
        ) * uWaveAmp;
        float _dhdz = (
          cos(_p1) * ${(0.42 * freqScale * dz * 0.58).toFixed(4)} +
          cos(_p2) * ${(0.85 * freqScale * (dz + dx * 0.41) * 0.28).toFixed(4)} +
          cos(_p3) * ${(1.45 * freqScale * (dz - dx * 0.38) * 0.14).toFixed(4)}
        ) * uWaveAmp;
        objectNormal = normalize(vec3(-_dhdx * 1.4, 1.0, -_dhdz * 1.4));`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float _h1 = sin(_p1) * 0.58;
        float _h2 = sin(_p2) * 0.28;
        float _h3 = sin(_p3) * 0.14;
        float _waveSum = _h1 + _h2 + _h3;
        transformed.y += _waveSum * uWaveAmp;
        vWaveCrest = clamp((_waveSum + 0.15) * 0.9, 0.0, 1.0);
        vWaveLocalXZ = position.xz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWaveTime;
        uniform float uWaveSpeed;
        varying float vWaveCrest;
        varying vec2 vWaveLocalXZ;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Làm sâu rãnh sóng & sáng nhẹ đỉnh sóng đón nắng
        float _depthTint = mix(0.84, 1.14, vWaveCrest);
        diffuseColor.rgb *= _depthTint;

        // Vệt bọt trắng kem & ánh nước cuộn mảnh trên sườn sóng
        float _streakA = sin(vWaveLocalXZ.x * ${(0.62 * freqScale).toFixed(3)} + uWaveTime * uWaveSpeed * 1.9 + sin(vWaveLocalXZ.y * 0.7) * 1.6);
        float _streakB = sin(vWaveLocalXZ.y * ${(1.35 * freqScale).toFixed(3)} - uWaveTime * uWaveSpeed * 1.3 + vWaveLocalXZ.x * 0.35);
        float _crestMask = smoothstep(0.62, 0.96, vWaveCrest);
        float _rippleLine = smoothstep(0.76, 0.98, _streakA * 0.55 + _streakB * 0.45) * 0.45;
        float _foam = clamp((_crestMask * 0.65 + _rippleLine * 0.7) * ${foamStrength.toFixed(3)}, 0.0, 0.58);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.94, 0.87), _foam);`
      );
  };
}

export function createWaterWaveSystem(
  maxAnisotropy: number,
  boatPos: [number, number]
): WaterWaveController {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const riverNormalMap = track(createWaterNormalTexture(maxAnisotropy));
  riverNormalMap.repeat.set(16, 4);

  const canalNormalMap = track(createWaterNormalTexture(maxAnisotropy));
  canalNormalMap.repeat.set(2.5, 10);

  const riverUniforms = {
    uWaveTime: { value: 0 },
    uWaveAmp: { value: 0.21 }, // Sông Hậu có sóng cuộn rõ mắt
    uWaveSpeed: { value: 1.0 },
  };
  const canalUniforms = {
    uWaveTime: { value: 0 },
    uWaveAmp: { value: 0.1 }, // Kênh rạch gợn sóng vừa phải
    uWaveSpeed: { value: 0.95 },
  };

  const foamGroup = new THREE.Group();
  foamGroup.name = 'bot_song_ven_bo';

  const foamRibbonTex = track(createFoamRibbonTexture(maxAnisotropy));
  foamRibbonTex.repeat.set(6, 1);

  const northFoamMat = track(
    new THREE.MeshBasicMaterial({
      map: foamRibbonTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  // Tách 2 dải bọt bờ Bắc hai bên cửa cống để không xuyên ngang tường cánh bê tông
  const northFoamL = new THREE.Mesh(track(new THREE.PlaneGeometry(29, 1.05)), northFoamMat);
  northFoamL.rotation.x = -Math.PI / 2;
  northFoamL.position.set(-18.2, 0.18, 4.18);
  foamGroup.add(northFoamL);

  const northFoamR = new THREE.Mesh(track(new THREE.PlaneGeometry(29, 1.05)), northFoamMat);
  northFoamR.rotation.x = -Math.PI / 2;
  northFoamR.position.set(18.2, 0.18, 4.18);
  foamGroup.add(northFoamR);

  const southFoam = new THREE.Mesh(track(new THREE.PlaneGeometry(68, 1.25)), northFoamMat);
  southFoam.rotation.x = -Math.PI / 2;
  southFoam.rotation.z = Math.PI;
  southFoam.position.set(0, 0.18, 19.8);
  foamGroup.add(southFoam);

  // Dải bọt sóng trắng vỗ nhẹ ngay trước cửa cống ngăn mặn
  const gateFoamTex = track(createFoamRibbonTexture(maxAnisotropy));
  gateFoamTex.repeat.set(2.2, 1);
  const gateFoamMat = track(
    new THREE.MeshBasicMaterial({
      map: gateFoamTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    })
  );
  const gateFoam = new THREE.Mesh(track(new THREE.PlaneGeometry(5.2, 0.95)), gateFoamMat);
  gateFoam.rotation.x = -Math.PI / 2;
  gateFoam.position.set(0, 0.21, 2.55);
  foamGroup.add(gateFoam);

  // Gợn sóng tròn lăn tăn tỏa ra quanh thân ghe gỗ bên bến Bác Hai
  const rippleTex = track(createBoatRippleTexture(maxAnisotropy));
  const boatRippleMat = track(
    new THREE.MeshBasicMaterial({
      map: rippleTex,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    })
  );
  const boatRipple = new THREE.Mesh(track(new THREE.PlaneGeometry(5.8, 2.9)), boatRippleMat);
  boatRipple.rotation.x = -Math.PI / 2;
  boatRipple.position.set(boatPos[0], 0.19, boatPos[1]);
  foamGroup.add(boatRipple);

  const boatRipple2 = new THREE.Mesh(track(new THREE.PlaneGeometry(6.6, 3.3)), boatRippleMat);
  boatRipple2.rotation.x = -Math.PI / 2;
  boatRipple2.position.set(boatPos[0], 0.18, boatPos[1]);
  foamGroup.add(boatRipple2);

  // Tính gần đúng cao độ sóng tại tọa độ ghe để ghe nhấp nhô khớp sóng thật
  const getRiverHeightAt = (x: number, z: number, elapsed: number) => {
    const localZ = z - 12.1;
    const tW = elapsed * riverUniforms.uWaveSpeed.value;
    const p1 = x * 0.42 + localZ * 0.08 + tW * 2.1;
    const p2 = x * 0.8 + localZ * 0.42 + tW * 3.1;
    return (Math.sin(p1) * 0.58 + Math.sin(p2) * 0.28) * riverUniforms.uWaveAmp.value;
  };

  let curCanalAmp = 0.1;
  let curCanalSpeed = 0.95;

  const update: WaterWaveController['update'] = (elapsed, delta, state) => {
    const dt = Math.min(delta, 0.08);
    riverUniforms.uWaveTime.value = elapsed;
    canalUniforms.uWaveTime.value = elapsed;

    // Sông Hậu luôn có sóng sống động, tăng nhẹ khi triều cường/mặn cao
    riverUniforms.uWaveAmp.value = 0.19 + Math.min(0.08, state.riverSalinity * 0.015);
    riverUniforms.uWaveSpeed.value = 0.95 + Math.min(0.35, state.riverSalinity * 0.06);

    // Kênh rạch: khi cống ĐÓNG nước êm hơn, khi cống MỞ sóng dồn vào mạnh hơn
    const targetCanalAmp = state.gateClosed ? 0.045 : 0.115;
    const targetCanalSpeed = state.gateClosed ? 0.55 : 1.15;
    curCanalAmp = THREE.MathUtils.damp(curCanalAmp, targetCanalAmp, 3.0, dt);
    curCanalSpeed = THREE.MathUtils.damp(curCanalSpeed, targetCanalSpeed, 3.0, dt);
    canalUniforms.uWaveAmp.value = curCanalAmp;
    canalUniforms.uWaveSpeed.value = curCanalSpeed;

    // Cuộn bản đồ pháp tuyến mặt nước tạo phản chiếu nắng nhấp nhô tự nhiên
    riverNormalMap.offset.x = (elapsed * 0.11) % 1;
    riverNormalMap.offset.y = (elapsed * 0.03) % 1;
    canalNormalMap.offset.y = (elapsed * (state.gateClosed ? 0.025 : 0.09)) % 1;
    canalNormalMap.offset.x = Math.sin(elapsed * 0.35) * 0.08;

    // Bọt sóng vỗ vào bờ bắc / nam nhịp nhàng
    foamRibbonTex.offset.x = (elapsed * 0.06) % 1;
    northFoamL.position.z = 4.18 + Math.sin(elapsed * 1.9) * 0.22;
    northFoamL.position.y = 0.14 + Math.sin(elapsed * 1.9 + 0.5) * 0.04;
    northFoamR.position.z = 4.18 + Math.sin(elapsed * 1.9 + 0.4) * 0.22;
    northFoamR.position.y = 0.14 + Math.sin(elapsed * 1.9 + 0.9) * 0.04;
    southFoam.position.z = 19.8 - Math.sin(elapsed * 1.7 + 1.0) * 0.22;
    southFoamMatPulse(northFoamMat, elapsed);

    // Bọt sóng cuộn ngay trước cửa cống (tăng rõ khi sóng sông vỗ mạnh vào cửa cống đóng!)
    gateFoamTex.offset.x = (-elapsed * 0.14) % 1;
    gateFoam.position.z = state.gateClosed
      ? 2.72 + Math.sin(elapsed * 2.8) * 0.16
      : 2.38 + Math.sin(elapsed * 2.4) * 0.22;
    gateFoamMat.opacity = state.gateClosed ? 0.85 : 0.58;

    // Vòng gợn sóng luôn bám theo xuồng cô Ba đang chèo lướt trên sông Hậu
    if (state.boatPos) {
      boatRipple.position.x = state.boatPos[0];
      boatRipple.position.z = state.boatPos[1];
      boatRipple2.position.x = state.boatPos[0];
      boatRipple2.position.z = state.boatPos[1];
    }
    const r1 = (elapsed * 0.45) % 1;
    const r2 = (elapsed * 0.45 + 0.5) % 1;
    boatRipple.scale.set(0.85 + r1 * 0.42, 0.85 + r1 * 0.42, 1);
    boatRipple.position.y = 0.14 + Math.sin(elapsed * 2.1) * 0.04;
    boatRipple2.scale.set(0.85 + r2 * 0.42, 0.85 + r2 * 0.42, 1);
    boatRipple2.position.y = 0.13 + Math.sin(elapsed * 2.1 + 1.2) * 0.04;
    boatRippleMat.opacity = 0.45 + Math.sin(elapsed * 2.2) * 0.12;
  };

  return {
    riverUniforms,
    canalUniforms,
    riverNormalMap,
    canalNormalMap,
    foamGroup,
    update,
    getRiverHeightAt,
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

function foamRibbonPulse(t: number): number {
  return 0.58 + Math.sin(t * 2.1) * 0.16;
}

function southFoamMatPulse(mat: THREE.MeshBasicMaterial, elapsed: number): void {
  mat.opacity = foamRibbonPulse(elapsed);
}
