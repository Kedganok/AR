'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  COLOR_THEMES,
  MODELS_INFO,
  ColorKey,
  ColorTheme,
  ModelKey,
} from '../constants/arConfig';
import ArFloatingTag from './ArFloatingTag';

interface ArViewportProps {
  isLiveCamera: boolean;
  facingMode: 'user' | 'environment';
  onCameraError: (msg: string) => void;
  selectedModel: ModelKey;
  selectedColor: ColorKey;
  scale: number;
  heightOffset: number;
  autoRotate: boolean;
  showGrid: boolean;
  showTag: boolean;
  theme: ColorTheme;
}

interface AnimatedPart {
  type: 'orbit' | 'spin';
  mesh: THREE.Object3D;
}

export default function ArViewport({
  isLiveCamera,
  facingMode,
  onCameraError,
  selectedModel,
  selectedColor,
  scale,
  heightOffset,
  autoRotate,
  showGrid,
  showTag,
  theme,
}: ArViewportProps) {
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

  // ควบคุมการเปิด/ปิดกล้อง WebRTC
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
          onCameraError(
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
  }, [isLiveCamera, facingMode, onCameraError]);

  // สร้างฉาก Three.js หลัก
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

  // อัปเดตโมเดลและสีโฮโลแกรม
  useEffect(() => {
    const { modelGroup } = sceneObjectsRef.current;
    if (!modelGroup) return;

    while (modelGroup.children.length > 0) {
      const child = modelGroup.children[0] as THREE.Mesh;
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
      modelGroup.remove(child);
    }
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

  // ซ่อน/แสดงกริดพื้นผิว
  useEffect(() => {
    if (sceneObjectsRef.current.gridHelper) {
      sceneObjectsRef.current.gridHelper.visible = showGrid;
    }
  }, [showGrid]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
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

      <ArFloatingTag
        tagRef={tagRef}
        visible={showTag}
        modelInfo={MODELS_INFO[selectedModel]}
        scale={scale}
        theme={theme}
      />
    </div>
  );
}