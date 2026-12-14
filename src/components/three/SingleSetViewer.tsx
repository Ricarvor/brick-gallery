"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RotateCcw, Pause, Play, Sparkles } from "lucide-react";
import type { LegoSet } from "@/lib/types";
import { loadSet3DModel } from "@/lib/three/legoModels";

type BackdropTheme = "white" | "warm" | "stone";

const BACKDROPS: Record<BackdropTheme, { bg: string; label: string }> = {
  white: { bg: "#ffffff", label: "纯白画廊" },
  warm: { bg: "#faf8f5", label: "暖白展厅" },
  stone: { bg: "#f1f2f0", label: "浅灰石材" },
};

export function SingleSetViewer({ set }: { set: LegoSet }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [backdrop, setBackdrop] = useState<BackdropTheme>("warm");
  const [loading, setLoading] = useState(true);

  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(BACKDROPS[backdrop].bg);
    }
  }, [backdrop]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    setLoading(true);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BACKDROPS[backdrop].bg);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(2.8, 1.9, 3.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(4, 7, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf8fafc, 0.6);
    fillLight.position.set(-4, 3, -3);
    scene.add(fillLight);

    // Subtle gallery pedestal disc + shadow catcher
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.6, 0.1, 48),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.55,
        metalness: 0.02,
      })
    );
    pedestal.position.y = -0.05;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.ShadowMaterial({ opacity: 0.12 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.101;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.6;
    controls.minDistance = 1.5;
    controls.maxDistance = 8;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(0, 0.72, 0);
    controls.update();
    controlsRef.current = controls;

    let loadedGroup: THREE.Group | null = null;
    loadSet3DModel(set, 2.2).then((group) => {
      if (cancelled) return;
      loadedGroup = group;
      scene.add(group);
      setLoading(false);
    });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 600;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      if (loadedGroup) scene.remove(loadedGroup);
      envTex.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set.id, set.model_3d_url, set.preset_3d, set.accent_color]);

  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(2.8, 1.9, 3.2);
      controlsRef.current.target.set(0, 0.72, 0);
      controlsRef.current.update();
    }
  };

  return (
    <div className="relative h-full w-full min-h-[380px] overflow-hidden rounded-2xl border border-neutral-200/80 bg-[#faf8f5]">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {loading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-xs">
          <div className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-600 shadow-xs">
            <Sparkles className="h-3.5 w-3.5 animate-pulse" />
            正在加载 3D 乐高数模...
          </div>
        </div>
      )}

      {/* Top-left model type badge */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-full border border-neutral-200/90 bg-white/90 px-3 py-1 text-[11px] font-medium text-neutral-600 backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        {set.model_3d_url ? "自定义 3D 模型 (.glb)" : "内置积木 3D 预览"}
      </div>

      {/* Bottom studio controls */}
      <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-full border border-neutral-200/90 bg-white/90 p-1 backdrop-blur-md">
          {(Object.keys(BACKDROPS) as BackdropTheme[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setBackdrop(key)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                backdrop === key
                  ? "bg-neutral-900 text-white"
                  : "text-neutral-600 hover:text-neutral-900"
              }`}
            >
              {BACKDROPS[key].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-neutral-200/90 bg-white/90 px-3 py-1.5 text-xs font-medium text-neutral-700 backdrop-blur-md transition hover:bg-white"
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoRotate ? "暂停" : "旋转"}
          </button>
          <button
            type="button"
            onClick={handleResetCamera}
            className="inline-flex items-center gap-1 rounded-full border border-neutral-200/90 bg-white/90 px-3 py-1.5 text-xs font-medium text-neutral-700 backdrop-blur-md transition hover:bg-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置视角
          </button>
        </div>
      </div>
    </div>
  );
}
