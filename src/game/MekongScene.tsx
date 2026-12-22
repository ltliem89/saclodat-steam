import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMERA_PRESETS, PLAYER_SPOT_PLACEMENTS } from './dialogueData';
import {
  buildMekongWorld,
  clampWalkablePosition,
  getWalkableY,
  type SceneController,
} from './sceneBuilder';
import type { CameraSpotId, PlayerAppearance } from './types';

export interface TouchMoveInput {
  forward: number; // -1..1
  right: number;   // -1..1
}

interface MekongSceneProps {
  cameraSpot: CameraSpotId;
  cameraRequestKey: number;
  riverSalinity: number;
  canalSalinity: number;
  cropHealth: number;
  gateClosed: boolean;
  hasWaterStorage: boolean;
  bacHaiSpeaking: boolean;
  started: boolean;
  playerAppearance: PlayerAppearance;
  outerWaterCm: number;
  innerWaterCm: number;
  closedLong: boolean;
  touchMoveRef: React.MutableRefObject<TouchMoveInput>;
  onSpotClick: (spot: CameraSpotId) => void;
}

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _mouse = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Tính tọa độ camera góc nhìn thứ 3 sau lưng nhân vật người chơi,
// nâng trục targetYOffset để toàn thân nhân vật hiện rõ phía trên hộp thoại đáy
function computeThirdPersonCamera(
  px: number,
  py: number,
  pz: number,
  yaw: number,
  camDistance: number,
  camHeight: number,
  targetYOffset: number,
  sideOffset: number
): { camPos: [number, number, number]; camTarget: [number, number, number] } {
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  // Camera nằm sau lưng nhân vật hơi chếch cao nhẹ
  const camX = px - fwdX * camDistance + rightX * sideOffset;
  const camY = py + camHeight;
  const camZ = pz - fwdZ * camDistance + rightZ * sideOffset;

  // Look target đặt hơi phía trước & hạ thấp Y vừa đủ để nhân vật nằm rõ ở 1/3 dưới trên mép hộp thoại
  const targetX = px + fwdX * 2.1 + rightX * (sideOffset * 0.4);
  const targetY = py + targetYOffset;
  const targetZ = pz + fwdZ * 2.1 + rightZ * (sideOffset * 0.4);

  return {
    camPos: [camX, camY, camZ],
    camTarget: [targetX, targetY, targetZ],
  };
}

// Tính FOV mở rộng (clamp 50°–55° theo tỷ lệ màn hình) để bề ngang sông Hậu trải rộng trọn vẹn
function computeResponsiveFov(aspect: number): number {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9;
  const target = safeAspect < 1.35 ? 55 : safeAspect < 1.65 ? 53.5 : 52;
  return THREE.MathUtils.clamp(target, 50, 55);
}

export default function MekongScene({
  cameraSpot,
  cameraRequestKey,
  riverSalinity,
  canalSalinity,
  cropHealth,
  gateClosed,
  hasWaterStorage,
  bacHaiSpeaking,
  started,
  playerAppearance,
  outerWaterCm,
  innerWaterCm,
  closedLong,
  touchMoveRef,
  onSpotClick,
}: MekongSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<SceneController | null>(null);
  const [hoverTip, setHoverTip] = useState<{ label: string; x: number; y: number } | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    riverSalinity,
    canalSalinity,
    cropHealth,
    gateClosed,
    hasWaterStorage,
    bacHaiSpeaking,
    cameraSpot,
    started,
    playerAppearance,
    outerWaterCm,
    innerWaterCm,
    closedLong,
  });
  stateRef.current = {
    riverSalinity,
    canalSalinity,
    cropHealth,
    gateClosed,
    hasWaterStorage,
    bacHaiSpeaking,
    cameraSpot,
    started,
    playerAppearance,
    outerWaterCm,
    innerWaterCm,
    closedLong,
  };

  const onSpotClickRef = useRef(onSpotClick);
  onSpotClickRef.current = onSpotClick;

  // Mục tiêu di chuyển của người chơi & camera khi bấm tab địa điểm
  const placementGoalRef = useRef<{
    active: boolean;
    playerPos: [number, number, number];
    playerYaw: number;
    camPos: [number, number, number];
    camTarget: [number, number, number];
    teleportPlayer: boolean;
  }>({
    active: true,
    playerPos: [-6.65, 0.61, 6.95],
    playerYaw: 2.34,
    camPos: [-11.0, 8.6, 16.0],
    camTarget: [-2.2, 1.75, 2.0],
    teleportPlayer: true,
  });

  // Cập nhật tạo hình nhân vật người chơi trực tiếp khi đổi màu/tóc/nón
  useEffect(() => {
    worldRef.current?.setPlayerAppearance(playerAppearance);
  }, [playerAppearance]);

  // Khi bấm đổi điểm nhìn hoặc chuyển chặng: đưa CẢ nhân vật người chơi tới địa điểm & camera bay theo
  useEffect(() => {
    if (!stateRef.current.started && cameraRequestKey === 0) {
      // Màn chào mở đầu: góc trung cảnh rộng sông lấy trọn bến gỗ, Bác Hai, người chơi, cống ngăn mặn, bảng địa lý & 2 nhà vườn
      placementGoalRef.current = {
        active: true,
        playerPos: [-6.65, 0.61, 6.95],
        playerYaw: 2.34,
        camPos: [-11.0, 8.6, 16.0],
        camTarget: [-2.2, 1.75, 2.0],
        teleportPlayer: true,
      };
      return;
    }

    const spot = PLAYER_SPOT_PLACEMENTS[cameraSpot] || PLAYER_SPOT_PLACEMENTS.dock;
    // Với góc "Bến Sông Hậu" và "Cống Ngăn Mặn": dùng tọa độ preset đã căn chỉnh kỹ để mở rộng bề ngang sông & tránh hộp thoại đáy
    if (cameraSpot === 'dock' || cameraSpot === 'sluice') {
      const preset = CAMERA_PRESETS.find((p) => p.id === cameraSpot);
      if (preset) {
        placementGoalRef.current = {
          active: true,
          playerPos: spot.position,
          playerYaw: spot.rotationY,
          camPos: preset.position,
          camTarget: preset.target,
          teleportPlayer: true,
        };
        return;
      }
    }

    const cam = computeThirdPersonCamera(
      spot.position[0],
      spot.position[1],
      spot.position[2],
      spot.rotationY,
      spot.camDistance,
      spot.camHeight,
      spot.targetYOffset,
      spot.sideOffset
    );
    placementGoalRef.current = {
      active: true,
      playerPos: spot.position,
      playerYaw: spot.rotationY,
      camPos: cam.camPos,
      camTarget: cam.camTarget,
      teleportPlayer: true,
    };
  }, [cameraSpot, cameraRequestKey]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      computeResponsiveFov(width / height),
      width / height,
      0.3,
      260
    );
    camera.position.set(-11.0, 8.6, 16.0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Môi trường phản xạ studio chuẩn PBR (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.35; // Giữ góc nhìn cao thoáng, không chìm sát mặt nước (~76.6°)
    controls.minPolarAngle = Math.PI / 4.2;  // Không nhìn thẳng đứng từ đỉnh đầu xuống (~42.9°)
    controls.minDistance = 9.2;              // Tránh dí cận cảnh sát bến gỗ
    controls.maxDistance = 23.5;             // Mở rộng toàn bộ bề rộng sông mà không lộ viền bản đồ
    controls.enablePan = false;              // Khóa pan để luôn xoay mượt quanh dòng sông & trung tâm bản đồ
    controls.target.set(-2.2, 1.75, 2.0);
    controls.update();

    const onControlStart = () => {
      placementGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Xây thế giới 3D Cần Thơ + Bác Hai + Nhân vật người chơi + NPC dân làng
    const world = buildMekongWorld(
      scene,
      renderer.capabilities.getMaxAnisotropy(),
      stateRef.current.playerAppearance
    );
    worldRef.current = world;
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Bộ phím di chuyển độc lập WASD / Phím mũi tên
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    const onBlur = () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Raycasting bấm/di chuột vào điểm mốc 3D
    const raycaster = new THREE.Raycaster();
    let hoveredSpot: CameraSpotId | null = null;
    let lastMoveTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updateMouseNDC = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerDown = (event: PointerEvent) => {
      pointerDownPos = { x: event.clientX, y: event.clientY };
    };

    const handlePointerMove = (event: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTime < 65) return;
      lastMoveTime = now;

      updateMouseNDC(event);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(world.interactiveProxies, false);
      if (hits.length > 0) {
        const { spotId, label } = hits[0].object.userData as {
          spotId: CameraSpotId;
          label: string;
        };
        hoveredSpot = spotId;
        renderer.domElement.style.cursor = 'pointer';
        setHoverTip({ label, x: event.clientX, y: event.clientY });
      } else {
        hoveredSpot = null;
        renderer.domElement.style.cursor = 'grab';
        setHoverTip(null);
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      const dist = Math.hypot(
        event.clientX - pointerDownPos.x,
        event.clientY - pointerDownPos.y
      );
      if (dist > 6) return;

      updateMouseNDC(event);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(world.interactiveProxies, false);
      if (hits.length > 0) {
        const { spotId } = hits[0].object.userData as { spotId: CameraSpotId };
        onSpotClickRef.current(spotId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    const handlePointerLeave = () => setHoverTip(null);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = computeResponsiveFov(camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Vòng lặp render an toàn cho cả GPU thực lẫn Software WebGL
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const playerObj = world.player.root;

      // 1. Xử lý di chuyển độc lập bằng phím WASD / Mũi tên hoặc vòng điều hướng cảm ứng
      let moveFwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
      let moveSide = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
      if (touchMoveRef.current.forward !== 0 || touchMoveRef.current.right !== 0) {
        moveFwd = touchMoveRef.current.forward;
        moveSide = touchMoveRef.current.right;
      }

      const isWalking = Math.abs(moveFwd) > 0.05 || Math.abs(moveSide) > 0.05;

      if (isWalking && stateRef.current.started) {
        // Hủy camera chuyển preset khi người chơi tự bước đi
        placementGoalRef.current.active = false;

        camera.getWorldDirection(_camForward);
        _camForward.y = 0;
        if (_camForward.lengthSq() > 0.0001) _camForward.normalize();
        _camRight.crossVectors(_camForward, _worldUp).normalize();

        _moveDir.set(0, 0, 0);
        _moveDir.addScaledVector(_camForward, moveFwd);
        _moveDir.addScaledVector(_camRight, moveSide);
        if (_moveDir.lengthSq() > 0.0001) {
          _moveDir.normalize();
          const speed = 4.6 * delta;
          const prevX = playerObj.position.x;
          const prevZ = playerObj.position.z;
          const [nx, nz] = clampWalkablePosition(
            prevX + _moveDir.x * speed,
            prevZ + _moveDir.z * speed,
            prevX,
            prevZ
          );
          const dx = nx - prevX;
          const dz = nz - prevZ;
          const ny = getWalkableY(nx, nz);

          playerObj.position.set(
            nx,
            THREE.MathUtils.damp(playerObj.position.y, ny, 14, delta),
            nz
          );

          // Đưa camera & target trượt theo nhân vật để luôn giữ nhân vật trong vùng thấp khung hình
          camera.position.x += dx;
          camera.position.z += dz;
          controls.target.x += dx;
          controls.target.z += dz;
          controls.target.y = THREE.MathUtils.damp(controls.target.y, playerObj.position.y + 0.65, 8, delta);

          // Xoay nhân vật mượt theo hướng đi
          const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
          let diff = targetYaw - playerObj.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerObj.rotation.y += diff * (1 - Math.exp(-10 * delta));
        }
      }

      // 2. Khi bấm tab địa điểm: đưa CẢ nhân vật người chơi tới vị trí & camera bay mượt theo
      if (placementGoalRef.current.active) {
        const g = placementGoalRef.current;
        if (g.teleportPlayer) {
          playerObj.position.set(...g.playerPos);
          playerObj.rotation.y = g.playerYaw;
          g.teleportPlayer = false;
        }
        _desiredPos.set(...g.camPos);
        _desiredTarget.set(...g.camTarget);
        const alpha = 1 - Math.exp(-4.2 * delta);
        camera.position.lerp(_desiredPos, alpha);
        controls.target.lerp(_desiredTarget, alpha);
        if (
          camera.position.distanceTo(_desiredPos) < 0.06 &&
          controls.target.distanceTo(_desiredTarget) < 0.06
        ) {
          g.active = false;
        }
      }

      // Giữ tâm xoay camera luôn nằm gọn trong vùng sông Hậu – cống – bến – làng vườn
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -14, 14);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -18, 8.5);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 1.1, 3.8);
      controls.update();

      const st = stateRef.current;
      world.update(elapsed, delta, {
        riverSalinity: st.riverSalinity,
        canalSalinity: st.canalSalinity,
        cropHealth: st.cropHealth,
        gateClosed: st.gateClosed,
        hasWaterStorage: st.hasWaterStorage,
        bacHaiSpeaking: st.bacHaiSpeaking,
        highlightSpot: hoveredSpot ?? st.cameraSpot,
        activeSpot: st.cameraSpot,
        playerWalking: isWalking && st.started,
        outerWaterCm: st.outerWaterCm,
        innerWaterCm: st.innerWaterCm,
        closedLong: st.closedLong,
      });

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      worldRef.current = null;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      world.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [touchMoveRef]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full" aria-label="Bản đồ 3D Cần Thơ sông Hậu" />

      {/* Nhãn gợi ý nhỏ khi rê chuột vào vật thể tương tác 3D */}
      {hoverTip && (
        <div
          className="pointer-events-none fixed z-30 rounded-md border border-slate-900/15 bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-md"
          style={{ left: hoverTip.x + 14, top: hoverTip.y - 12 }}
        >
          {hoverTip.label}
        </div>
      )}

      {/* Dự phòng nếu WebGL mất ngữ cảnh */}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-sky-100/95 p-6 text-center">
          <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <h2 className="text-base font-bold text-slate-900">Đang khôi phục khung hình 3D</h2>
            <p className="mt-2 text-sm text-slate-600">
              Trình duyệt tạm gián đoạn kết xuất đồ họa. Khung cảnh sông Hậu sẽ tự hiển thị lại ngay.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
