"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ArrowUpRight, Compass, Layers, Sparkles } from "lucide-react";
import type { LegoSet } from "@/lib/types";
import { loadSet3DModel } from "@/lib/three/legoModels";

interface Showroom3DProps {
  sets: LegoSet[];
  currency: string;
  onInspectSet: (set: LegoSet) => void;
}

interface PedestalRecord {
  set: LegoSet;
  position: THREE.Vector3;
  modelHolder: THREE.Group;
  hitMesh: THREE.Mesh;
}

export function Showroom3D({ sets, currency, onInspectSet }: Showroom3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<number | null>(sets[0]?.id ?? null);
  const [loadingCount, setLoadingCount] = useState(sets.length);

  const targetCameraPos = useRef(new THREE.Vector3(0, 3.8, 7.6));
  const targetLookAt = useRef(new THREE.Vector3(0, 1.05, 0));
  const isAnimatingCamera = useRef(false);
  const pedestalsRef = useRef<PedestalRecord[]>([]);

  const selectedSet = sets.find((s) => s.id === selectedId) ?? null;

  const focusOnSet = (id: number | null) => {
    setSelectedId(id);
    if (id === null) {
      targetCameraPos.current.set(0, 4.2, Math.max(7.2, sets.length * 2.2));
      targetLookAt.current.set(0, 1.0, 0);
      isAnimatingCamera.current = true;
      return;
    }
    const found = pedestalsRef.current.find((p) => p.set.id === id);
    if (found) {
      targetCameraPos.current.set(
        found.position.x + 1.85,
        2.35,
        found.position.z + 3.05
      );
      targetLookAt.current.set(found.position.x, 1.35, found.position.z);
      isAnimatingCamera.current = true;
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    setLoadingCount(sets.length);
    pedestalsRef.current = [];

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 640;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f6f6f4");
    scene.fog = new THREE.Fog("#f6f6f4", 16, 36);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 4.0, Math.max(7.2, sets.length * 2.1));

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Bright architectural museum lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xeaeae6, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffffff, 1.35);
    sun.position.set(6, 12, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    sun.shadow.bias = -0.0004;
    scene.add(sun);

    // Bright minimalist gallery floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({
        color: "#f4f4f1",
        roughness: 0.78,
        metalness: 0.02,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle architectural floor grid lines
    const grid = new THREE.GridHelper(36, 36, 0xe5e5e0, 0xededeb);
    grid.position.y = 0.002;
    scene.add(grid);

    // Back gallery wall
    const wallWidth = Math.max(16, sets.length * 4.5 + 8);
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallWidth, 6.2, 0.3),
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.85,
      })
    );
    backWall.position.set(0, 3.1, -3.6);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Subtle recessed architectural trim strip on back wall
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(wallWidth - 1, 0.06, 0.34),
      new THREE.MeshStandardMaterial({ color: "#e4e4e0", roughness: 0.6 })
    );
    trim.position.set(0, 5.2, -3.58);
    scene.add(trim);

    // Build pedestals in a curated exhibition row/gentle arc
    const spacing = 3.5;
    const totalWidth = (sets.length - 1) * spacing;
    const hitMeshes: THREE.Mesh[] = [];

    const plinthMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.42,
      metalness: 0.02,
    });
    const plinthCapMat = new THREE.MeshStandardMaterial({
      color: "#fafaf9",
      roughness: 0.3,
    });

    sets.forEach((set, index) => {
      const x = -totalWidth / 2 + index * spacing;
      const z = sets.length > 2 ? Math.abs(x) * 0.12 : 0;
      const pos = new THREE.Vector3(x, 0, z);

      // Minimalist white gallery plinth
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.92, 2.1),
        plinthMat
      );
      plinth.position.set(x, 0.46, z);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      scene.add(plinth);

      // Sleek top bevel plate
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(2.18, 0.05, 2.18),
        plinthCapMat
      );
      cap.position.set(x, 0.945, z);
      cap.receiveShadow = true;
      scene.add(cap);

      // Subtle color accent bar on front of pedestal
      const accentStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.04, 0.03),
        new THREE.MeshStandardMaterial({
          color: set.accent_color || "#111111",
          roughness: 0.35,
        })
      );
      accentStrip.position.set(x, 0.78, z + 1.055);
      scene.add(accentStrip);

      // Invisible hit target covering pedestal + model area
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 3.0, 2.3),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.set(x, 1.5, z);
      hitMesh.userData = { setId: set.id };
      scene.add(hitMesh);
      hitMeshes.push(hitMesh);

      const modelHolder = new THREE.Group();
      modelHolder.position.set(x, 0.97, z);
      scene.add(modelHolder);

      pedestalsRef.current.push({
        set,
        position: pos,
        modelHolder,
        hitMesh,
      });

      loadSet3DModel(set, 1.85).then((model) => {
        if (cancelled) return;
        modelHolder.add(model);
        setLoadingCount((c) => Math.max(0, c - 1));
      });
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 2.2;
    controls.maxDistance = 18;
    controls.target.set(0, 1.05, 0);
    controls.update();

    const stopAnimOnUserDrag = () => {
      isAnimatingCamera.current = false;
    };
    controls.addEventListener("start", stopAnimOnUserDrag);

    // Raycaster for clicking pedestals
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (dist > 6) return; // Ignore drags

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.setId as number;
        focusOnSet(hitId);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = clock.getDelta();

      // Gentle exhibition turntable rotation
      for (const p of pedestalsRef.current) {
        p.modelHolder.rotation.y += dt * 0.28;
      }

      if (isAnimatingCamera.current) {
        camera.position.lerp(targetCameraPos.current, 0.065);
        controls.target.lerp(targetLookAt.current, 0.065);
        if (
          camera.position.distanceTo(targetCameraPos.current) < 0.04 &&
          controls.target.distanceTo(targetLookAt.current) < 0.04
        ) {
          isAnimatingCamera.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", stopAnimOnUserDrag);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sets]);

  return (
    <div className="relative h-[calc(100vh-140px)] min-h-[560px] w-full overflow-hidden rounded-3xl border border-neutral-200 bg-[#f6f6f4]">
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {loadingCount > 0 && (
        <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full border border-neutral-200 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-neutral-600 shadow-xs backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 animate-pulse" />
          正在布置 3D 展厅模型...
        </div>
      )}

      {/* Top-left showroom hint */}
      <div className="pointer-events-none absolute top-4 left-4 hidden sm:flex items-center gap-2 rounded-full border border-neutral-200/90 bg-white/90 px-3.5 py-1.5 text-xs text-neutral-600 backdrop-blur-md">
        <Compass className="h-3.5 w-3.5 text-neutral-900" />
        拖拽漫游展厅 · 滚轮缩放 · 点击展台聚焦藏品
      </div>

      {/* Top-right Overview button */}
      <div className="absolute top-4 right-4">
        <button
          type="button"
          onClick={() => focusOnSet(null)}
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-neutral-800 shadow-xs backdrop-blur-md transition hover:bg-neutral-900 hover:text-white"
        >
          <Layers className="h-3.5 w-3.5" />
          全景俯瞰
        </button>
      </div>

      {/* Floating minimalist gallery placard for focused set */}
      {selectedSet && (
        <div className="absolute right-4 bottom-20 w-[300px] max-w-[calc(100%-2rem)] rounded-2xl border border-neutral-200/90 bg-white/92 p-4 shadow-lg backdrop-blur-md">
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-neutral-400">
            <span>NO. {selectedSet.set_number}</span>
            <span>{selectedSet.theme}</span>
          </div>
          <h3 className="mt-1.5 text-base font-semibold tracking-tight text-neutral-900">
            {selectedSet.name}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-500">
            {selectedSet.notes || "暂无藏品笔记"}
          </p>

          <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-neutral-100 pt-3">
            <div>
              <div className="text-[10px] text-neutral-400">颗粒数</div>
              <div className="font-mono text-xs font-semibold text-neutral-900">
                {selectedSet.pieces.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-neutral-400">入手价</div>
              <div className="font-mono text-xs font-semibold text-neutral-700">
                {currency}
                {selectedSet.purchase_price.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-neutral-400">当前估值</div>
              <div className="font-mono text-xs font-semibold text-neutral-900">
                {currency}
                {selectedSet.current_value.toLocaleString()}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onInspectSet(selectedSet)}
            className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-neutral-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-neutral-800"
          >
            查看实拍与详情
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Floating bottom exhibit switcher dock */}
      <div className="absolute right-4 bottom-4 left-4 flex justify-center">
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-neutral-200/90 bg-white/92 p-1.5 shadow-sm backdrop-blur-md">
          {sets.map((set) => {
            const active = set.id === selectedId;
            return (
              <button
                key={set.id}
                type="button"
                onClick={() => focusOnSet(set.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: set.accent_color || "#111111" }}
                />
                <span className="font-mono text-[11px] opacity-75">
                  #{set.set_number}
                </span>
                <span className="max-w-[140px] truncate">{set.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
