'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';

type ColorKey = 'cyan' | 'emerald' | 'magenta' | 'amber';
type ModelKey = 'cube' | 'solar' | 'crystal';

interface ColorTheme {
  name: string;
  hex: number;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

interface ModelInfo {
  id: ModelKey;
  label: string;
  tagTitle: string;
  tagSub: string;
}

interface AnimatedPart {
  type: 'orbit' | 'spin';
  mesh: THREE.Object3D;
}

const COLOR_THEMES: Record<ColorKey, ColorTheme> = {
  cyan: {
    name: 'Cyan',
    hex: 0x06b6d4,
    bgClass: 'bg-cyan-500',
    borderClass: 'border-cyan-400',
    textClass: 'text-cyan-400',
  },
  emerald: {
    name: 'Emerald',
    hex: 0x10b981,
    bgClass: 'bg-emerald-500',
    borderClass: 'border-emerald-400',
    textClass: 'text-emerald-400',
  },
  magenta: {
    name: 'Magenta',
    hex: 0xec4899,
    bgClass: 'bg-pink-500',
    borderClass: 'border-pink-400',
    textClass: 'text-pink-400',
  },
  amber: {
    name: 'Amber',
    hex: 0xf59e0b,
    bgClass: 'bg-amber-500',
    borderClass: 'border-amber-400',
    textClass: 'text-amber-400',
  },
};

const MODELS_INFO: Record<ModelKey, ModelInfo> = {
  cube: {
    id: 'cube',
    label: 'ลูกบาศก์โฮโลแกรม',
    tagTitle: 'HOLO-CUBE v2.4',
    tagSub: 'สถานะ: ล็อกพิกัดพื้นผิวสำเร็จ',
  },
  solar: {
    id: 'solar',
    label: 'ระบบดาวเคราะห์',
    tagTitle: 'ORBITAL SYSTEM',
    tagSub: 'จำลองวงโคจร 3 แกนเรียลไทม์',
  },
  crystal: {
    id: 'crystal',
    label: 'เพชรคริสตัล',
    tagTitle: 'ENERGY CRYSTAL',
    tagSub: 'ความหนาแน่นพลังงาน: 98.4%',
  },
};

export default function HomePage() {
  const [isLiveCamera, setIsLiveCamera] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [selectedModel, setSelectedModel] = useState<ModelKey>('cube');
  const [selectedColor, setSelectedColor] = useState<ColorKey>('cyan');
  const [scale, setScale] = useState(1.0);
  const [heightOffset, setHeightOffset] = useState(0.0);

  const [autoRotate, setAutoRotate] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showTag, setShowTag] = useState(true);

  const [isDockOpen, setIsDockOpen] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const tagRef = useRef<HTMLDivElement | null>(null);

  const liveSettingsRef = useRef({
    scale,
    heightOffset,
    autoRotate,
    showTag,
  });

  useEffect(() => {
    liveSettingsRef.current = { scale, heightOffset, autoRotate, showTag };
  }, [scale, heightOffset, autoRotate, showTag]);

  const sceneObjectsRef = useRef<{
    scene: THREE.Scene | null;
    modelGroup: THREE.Group | null;
    gridHelper: THREE.GridHelper | null;
    animatedParts: AnimatedPart[];
  }>({
    scene: null,
    modelGroup: null,
    gridHelper: null,
    animatedParts: [],
  });

  const theme = COLOR_THEMES[selectedColor];
  const currentModelInfo = MODELS_INFO[selectedModel];

  const handleToggleCamera = () => {
    setCameraError(null);
    setIsLiveCamera((prev) => !prev);
  };

  const handleCameraError = useCallback((msg: string) => {
    setCameraError(msg);
    setIsLiveCamera(false);
  }, []);

  // 1. เปิด/ปิดกล้องจริง (WebRTC)
  useEffect(() => {
    let stream: MediaStream | null = null;
    let isCancelled = false;

    async function setupCamera() {
      if (!isLiveCamera) {
        if (videoRef.current) videoRef.current.srcObject = null;
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (!isCancelled && videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        if (!isCancelled) {
          handleCameraError(
            'ไม่สามารถเข้าถึงกล้องได้ (กรุณาอนุญาตสิทธิ์กล้อง หรือเปิดผ่าน HTTPS)'
          );
        }
      }
    }

    setupCamera();

    return () => {
      isCancelled = true;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isLiveCamera, facingMode, handleCameraError]);

  // 2. สร้างฉาก Three.js หลัก
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      55,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 1.2, 4.2);
    camera.lookAt(0, 0.2, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xffffff, 1.5, 20);
    pointLight.position.set(3, 5, 4);
    scene.add(pointLight);

    const gridHelper = new THREE.GridHelper(8, 20, 0x06b6d4, 0x1e293b);
    gridHelper.position.y = -1.1;
    const gridMat = gridHelper.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.45;
    scene.add(gridHelper);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    sceneObjectsRef.current.scene = scene;
    sceneObjectsRef.current.modelGroup = modelGroup;
    sceneObjectsRef.current.gridHelper = gridHelper;

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotX = 0;
    let targetRotY = 0;
    let targetZoom = 4.2;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      targetRotY += dx * 0.008;
      targetRotX = Math.max(-1.2, Math.min(1.2, targetRotX + dy * 0.008));
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoom = Math.max(2.0, Math.min(7.5, targetZoom + e.deltaY * 0.003));
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domElem.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let animId: number;
    const clock = new THREE.Clock();
    const projVector = new THREE.Vector3();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const {
        scale: s,
        heightOffset: h,
        autoRotate: autoRot,
        showTag: tagVis,
      } = liveSettingsRef.current;

      if (autoRot && !isDragging) {
        targetRotY += 0.008;
      }

      modelGroup.rotation.y += (targetRotY - modelGroup.rotation.y) * 0.1;
      modelGroup.rotation.x += (targetRotX - modelGroup.rotation.x) * 0.1;
      modelGroup.scale.lerp(new THREE.Vector3(s, s, s), 0.12);

      const hoverY = h + Math.sin(elapsed * 2) * 0.06;
      modelGroup.position.y += (hoverY - modelGroup.position.y) * 0.12;

      camera.position.z += (targetZoom - camera.position.z) * 0.1;

      sceneObjectsRef.current.animatedParts.forEach((part, idx) => {
        if (part.type === 'orbit') {
          part.mesh.rotation.y = elapsed * (0.8 + idx * 0.4);
        } else if (part.type === 'spin') {
          part.mesh.rotation.z = elapsed * 1.2;
          part.mesh.rotation.x = elapsed * 0.7;
        }
      });

      if (tagVis && tagRef.current) {
        projVector.set(0, 1.05 * s, 0);
        projVector.add(modelGroup.position);
        projVector.project(camera);

        const x = (projVector.x * 0.5 + 0.5) * container.clientWidth;
        const y = (-projVector.y * 0.5 + 0.5) * container.clientHeight;
        tagRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      domElem.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElem.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (container.contains(domElem)) {
        container.removeChild(domElem);
      }
    };
  }, []);

  // 3. สลับโมเดลและสีโฮโลแกรม
  useEffect(() => {
    const { modelGroup } = sceneObjectsRef.current;
    if (!modelGroup) return;

    modelGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
    modelGroup.clear();
    sceneObjectsRef.current.animatedParts = [];

    const colorHex = COLOR_THEMES[selectedColor].hex;

    if (selectedModel === 'cube') {
      const outerGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
      const outerMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        wireframe: true,
      });
      const outerCube = new THREE.Mesh(outerGeo, outerMat);

      const innerGeo = new THREE.OctahedronGeometry(0.55, 0);
      const innerMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.45,
        roughness: 0.2,
      });
      const innerCore = new THREE.Mesh(innerGeo, innerMat);

      modelGroup.add(outerCube, innerCore);
      sceneObjectsRef.current.animatedParts.push({ type: 'spin', mesh: innerCore });
    } else if (selectedModel === 'solar') {
      const sunGeo = new THREE.SphereGeometry(0.45, 32, 32);
      const sunMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.7,
      });
      modelGroup.add(new THREE.Mesh(sunGeo, sunMat));

      [0.85, 1.2, 1.55].forEach((radius, i) => {
        const orbitPivot = new THREE.Group();
        orbitPivot.rotation.x = (i - 1) * 0.25;

        const ringGeo = new THREE.RingGeometry(radius - 0.015, radius + 0.015, 64);
        const ringMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.4,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;

        const planetGeo = new THREE.SphereGeometry(0.11 - i * 0.015, 16, 16);
        const planetMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const planet = new THREE.Mesh(planetGeo, planetMat);
        planet.position.set(radius, 0, 0);

        orbitPivot.add(ring, planet);
        modelGroup.add(orbitPivot);
        sceneObjectsRef.current.animatedParts.push({
          type: 'orbit',
          mesh: orbitPivot,
        });
      });
    } else if (selectedModel === 'crystal') {
      const crystalGeo = new THREE.OctahedronGeometry(0.85, 0);
      const crystalMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.6,
        flatShading: true,
      });
      const crystal = new THREE.Mesh(crystalGeo, crystalMat);

      const torusGeo = new THREE.TorusGeometry(1.15, 0.02, 16, 64);
      const torusMat = new THREE.MeshBasicMaterial({ color: colorHex });
      const torus = new THREE.Mesh(torusGeo, torusMat);
      torus.rotation.x = Math.PI / 2.4;

      modelGroup.add(crystal, torus);
      sceneObjectsRef.current.animatedParts.push({ type: 'spin', mesh: torus });
    }
  }, [selectedModel, selectedColor]);

  // 4. ซ่อน/แสดงกริดพื้นผิว
  useEffect(() => {
    if (sceneObjectsRef.current.gridHelper) {
      sceneObjectsRef.current.gridHelper.visible = showGrid;
    }
  }, [showGrid]);

  return (
    <main className="relative w-screen h-screen bg-slate-950 overflow-hidden font-sans select-none">
      {/* แถบสถานะด้านบน */}
      <header className="absolute top-0 left-0 right-0 z-20 flex flex-wrap items-center justify-between gap-2 p-4 pointer-events-none">
        <div className="flex items-center gap-2.5 bg-slate-900/75 backdrop-blur-md border border-white/15 px-3.5 py-2 rounded-2xl pointer-events-auto shadow-lg">
          <span
            className={`w-2.5 h-2.5 rounded-full animate-pulse ${
              isLiveCamera ? 'bg-red-500' : theme.bgClass
            }`}
          />
          <div>
            <h1 className="text-sm font-bold tracking-wider text-white">
              WEBAR <span className={theme.textClass}>STUDIO</span>
            </h1>
            <p className="text-[11px] text-slate-400">
              {isLiveCamera ? 'โหมดกล้องจริง (Live AR)' : 'โหมดจำลอง (Demo Mode)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={handleToggleCamera}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition border backdrop-blur-md shadow-lg ${
              isLiveCamera
                ? 'bg-red-500/20 border-red-400/50 text-red-200 hover:bg-red-500/30'
                : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/30'
            }`}
          >
            {isLiveCamera ? 'ปิดกล้อง (Demo Mode)' : 'เปิดกล้องจริง (Live AR)'}
          </button>

          {isLiveCamera && (
            <button
              onClick={() =>
                setFacingMode((prev) =>
                  prev === 'environment' ? 'user' : 'environment'
                )
              }
              className="p-2 rounded-xl bg-slate-900/75 border border-white/15 text-slate-200 hover:bg-slate-800 backdrop-blur-md transition text-xs font-medium"
            >
              สลับกล้อง
            </button>
          )}

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900/75 border border-white/15 text-slate-200 hover:bg-slate-800 backdrop-blur-md transition shadow-lg"
          >
            โครงสร้าง Next.js + AR
          </button>
        </div>
      </header>

      {/* แจ้งเตือนหากเปิดกล้องไม่ได้ */}
      {cameraError && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 bg-red-500/90 text-white text-xs px-4 py-2 rounded-xl shadow-lg">
          {cameraError}
        </div>
      )}

      {/* พื้นที่แสดงผลกล้องและ 3D */}
      <div className="relative w-full h-full overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            isLiveCamera ? 'opacity-100' : 'opacity-0 pointer-events-none'
          } ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
        />

        {!isLiveCamera && (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#0f172a_0%,#020617_100%)]" />
        )}

        <div
          ref={containerRef}
          className="absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing"
        />

        {/* ป้ายข้อมูล AR ลอยตามวัตถุ */}
        <div
          ref={tagRef}
          style={{
            opacity: showTag ? 1 : 0,
            pointerEvents: 'none',
            willChange: 'transform',
          }}
          className="absolute top-0 left-0 z-10 transition-opacity duration-200"
        >
          <div className="flex items-center gap-2 -translate-x-1/2 -translate-y-full pb-3">
            <div className="bg-slate-950/80 backdrop-blur-md border border-white/20 px-3 py-2 rounded-xl shadow-xl min-w-[175px]">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] font-bold tracking-wider ${theme.textClass}`}>
                  {currentModelInfo.tagTitle}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
                  {scale.toFixed(1)}x
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {currentModelInfo.tagSub}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* แผงควบคุมด้านล่าง */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-xl">
        <div className="bg-slate-900/80 backdrop-blur-xl border border-white/15 rounded-3xl shadow-2xl overflow-hidden text-white">
          <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
            <span className="text-xs font-semibold tracking-wide text-slate-300">
              แผงควบคุมวัตถุ 3D AR
            </span>
            <button
              onClick={() => setIsDockOpen((prev) => !prev)}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded-lg bg-white/5 transition"
            >
              {isDockOpen ? 'ซ่อนแผงควบคุม ▼' : 'แสดงแผงควบคุม ▲'}
            </button>
          </div>

          {isDockOpen && (
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {Object.values(MODELS_INFO).map((item) => {
                  const active = selectedModel === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedModel(item.id)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-medium border transition ${
                        active
                          ? `bg-white/15 ${theme.borderClass} text-white shadow-inner`
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">สีโฮโลแกรม:</span>
                  {(Object.entries(COLOR_THEMES) as [ColorKey, ColorTheme][]).map(
                    ([key, colorObj]) => (
                      <button
                        key={key}
                        onClick={() => setSelectedColor(key)}
                        aria-label={colorObj.name}
                        className={`w-6 h-6 rounded-full transition transform ${
                          colorObj.bgClass
                        } ${
                          selectedColor === key
                            ? 'ring-2 ring-white scale-110'
                            : 'opacity-60 hover:opacity-100'
                        }`}
                      />
                    )
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setAutoRotate((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                      autoRotate
                        ? 'bg-white/15 border-white/30 text-white'
                        : 'bg-transparent border-white/10 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    หมุนอัตโนมัติ
                  </button>
                  <button
                    onClick={() => setShowGrid((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                      showGrid
                        ? 'bg-white/15 border-white/30 text-white'
                        : 'bg-transparent border-white/10 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    กริดพื้นผิว
                  </button>
                  <button
                    onClick={() => setShowTag((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                      showTag
                        ? 'bg-white/15 border-white/30 text-white'
                        : 'bg-transparent border-white/10 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    ป้าย AR
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-white/5 px-3 py-2 rounded-xl border border-white/10">
                  <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                    <span>ขนาดวัตถุ (Scale)</span>
                    <span className="font-mono">{scale.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={scale}
                    onChange={(e) => setScale(parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>

                <div className="bg-white/5 px-3 py-2 rounded-xl border border-white/10">
                  <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                    <span>ระดับความสูง (Elevation)</span>
                    <span className="font-mono">{heightOffset.toFixed(1)}m</span>
                  </div>
                  <input
                    type="range"
                    min="-0.8"
                    max="1.2"
                    step="0.1"
                    value={heightOffset}
                    onChange={(e) => setHeightOffset(parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* หน้าต่างอธิบายโครงสร้างระบบ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-white/15 rounded-3xl max-w-lg w-full p-6 text-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-base font-bold text-white">
                สถาปัตยกรรม Next.js + WebAR
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white text-sm px-2 py-1 rounded-lg bg-white/5"
              >
                ปิด ✕
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-slate-300">
              <p>
                <strong className="text-cyan-400">1. Client Component ('use client'):</strong>{' '}
                บังคับให้หน้าเว็บทำงานฝั่งเบราว์เซอร์เพื่อเข้าถึงกล้องและ WebGL ได้
              </p>
              <p>
                <strong className="text-cyan-400">2. แยก State ออกจาก Render Loop 60fps:</strong>{' '}
                ใช้ <code>useRef</code> เก็บค่าล่าสุดและอัปเดตตำแหน่งป้าย AR ผ่าน{' '}
                <code>translate3d</code> โดยไม่ทำให้ React re-render 60 ครั้งต่อวินาที
              </p>
             <p>
  <strong className="text-cyan-400">3. การซ้อนภาพ AR:</strong>{' '}
  แสดงภาพกล้องบน <code>{'<video>'}</code> ด้านหลัง แล้ววาง{' '}
  <code>{'WebGLRenderer({ alpha: true })'}</code> ทับด้านหน้า
</p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}