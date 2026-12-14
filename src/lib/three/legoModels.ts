import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { LegoSet, Preset3DType } from "../types";

const STUD_UNIT = 0.24;
const PLATE_H = 0.1;

function plasticMat(
  color: string | number,
  options?: { metalness?: number; roughness?: number; emissive?: string | number; emissiveIntensity?: number }
) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: options?.roughness ?? 0.22,
    metalness: options?.metalness ?? 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    emissive: options?.emissive ? new THREE.Color(options.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: options?.emissiveIntensity ?? 0,
  });
}

function addBrick(
  parent: THREE.Group,
  studsX: number,
  platesY: number,
  studsZ: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  withStuds = true
) {
  const w = studsX * STUD_UNIT - 0.008;
  const h = platesY * PLATE_H - 0.005;
  const d = studsZ * STUD_UNIT - 0.008;

  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  if (withStuds) {
    const studGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.042, 14);
    for (let ix = 0; ix < studsX; ix++) {
      for (let iz = 0; iz < studsZ; iz++) {
        const sx = x - ((studsX - 1) * STUD_UNIT) / 2 + ix * STUD_UNIT;
        const sz = z - ((studsZ - 1) * STUD_UNIT) / 2 + iz * STUD_UNIT;
        const stud = new THREE.Mesh(studGeo, material);
        stud.position.set(sx, y + h / 2 + 0.02, sz);
        stud.castShadow = true;
        stud.receiveShadow = true;
        parent.add(stud);
      }
    }
  }
  return mesh;
}

/**
 * Procedural LEGO-brick-built Porsche 911 GT3 R REXY AO Racing (Green T-Rex #42224)
 */
export function buildPorscheRexyModel(): THREE.Group {
  const root = new THREE.Group();

  const rexyGreen = plasticMat("#22c55e", { roughness: 0.18 });
  const darkGreen = plasticMat("#15803d", { roughness: 0.25 });
  const carbonBlack = plasticMat("#18181b", { roughness: 0.35, metalness: 0.12 });
  const glassDark = plasticMat("#1e293b", { roughness: 0.08, metalness: 0.25 });
  const whiteBrick = plasticMat("#ffffff", { roughness: 0.18 });
  const goldRim = plasticMat("#eab308", { metalness: 0.72, roughness: 0.24 });
  const headlightMat = plasticMat("#fef08a", {
    emissive: "#fde047",
    emissiveIntensity: 0.55,
    roughness: 0.1,
  });
  const taillightMat = plasticMat("#ef4444", {
    emissive: "#dc2626",
    emissiveIntensity: 0.65,
    roughness: 0.15,
  });

  // Lower chassis plate
  addBrick(root, 10, 1, 5, 0, 0.28, 0, carbonBlack, false);

  // Main bright green lower race body
  addBrick(root, 10, 2, 5, 0, 0.43, 0, rexyGreen, false);
  // Front hood slope section
  addBrick(root, 3, 1.5, 4, 0.84, 0.58, 0, rexyGreen, true);
  // Rear engine deck
  addBrick(root, 3, 2, 4, -0.84, 0.62, 0, rexyGreen, true);

  // Cabin greenhouse (windshield & roof)
  addBrick(root, 4, 2.2, 4, -0.05, 0.74, 0, glassDark, false);
  // Green roof cap
  addBrick(root, 3, 1, 4, -0.1, 0.9, 0, rexyGreen, true);

  // Iconic T-Rex dorsal spine ridges along the roof & rear deck
  for (let i = 0; i < 4; i++) {
    const spine = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.14, 4),
      darkGreen
    );
    spine.position.set(-0.55 + i * 0.25, 1.0, 0);
    spine.rotation.y = Math.PI / 4;
    spine.castShadow = true;
    root.add(spine);
  }

  // Iconic white T-Rex teeth bricks along left & right front fenders
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const tooth = new THREE.Mesh(
        new THREE.ConeGeometry(0.042, 0.095, 4),
        whiteBrick
      );
      tooth.position.set(0.56 + i * 0.15, 0.42, side * 0.61);
      tooth.rotation.x = Math.PI;
      tooth.rotation.y = Math.PI / 4;
      tooth.castShadow = true;
      root.add(tooth);
    }
    // White AO Racing #77 door plate
    addBrick(root, 2, 1.4, 0.2, -0.08, 0.45, side * 0.61, whiteBrick, false);
  }

  // Front black splitter
  addBrick(root, 1, 0.5, 5, 1.24, 0.23, 0, carbonBlack, false);

  // Headlights
  for (const side of [-1, 1]) {
    const light = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.09, 0.22),
      headlightMat
    );
    light.position.set(1.18, 0.52, side * 0.4);
    root.add(light);
  }

  // Signature Porsche 911 full-width red taillight bar
  const tailBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.07, 1.05),
    taillightMat
  );
  tailBar.position.set(-1.21, 0.54, 0);
  root.add(tailBar);

  // Big GT3 Rear Wing Spoiler
  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.34, 0.05),
      carbonBlack
    );
    strut.position.set(-1.12, 0.84, side * 0.32);
    strut.castShadow = true;
    root.add(strut);

    const endplate = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.2, 0.04),
      rexyGreen
    );
    endplate.position.set(-1.18, 1.02, side * 0.64);
    endplate.castShadow = true;
    root.add(endplate);
  }
  const wingBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.045, 1.28),
    carbonBlack
  );
  wingBlade.position.set(-1.18, 1.03, 0);
  wingBlade.rotation.z = 0.14;
  wingBlade.castShadow = true;
  root.add(wingBlade);

  // Four Technic Racing Wheels (Black tire + metallic gold rim)
  const wheelPositions: Array<[number, number]> = [
    [0.72, 0.63],
    [0.72, -0.63],
    [-0.72, 0.63],
    [-0.72, -0.63],
  ];
  const tireGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.18, 24);
  const rimGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.19, 16);
  const hubGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.205, 12);

  for (const [wx, wz] of wheelPositions) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, 0.27, wz);

    const tire = new THREE.Mesh(tireGeo, carbonBlack);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(rimGeo, goldRim);
    rim.rotation.x = Math.PI / 2;
    wheelGroup.add(rim);

    const hub = new THREE.Mesh(hubGeo, carbonBlack);
    hub.rotation.x = Math.PI / 2;
    wheelGroup.add(hub);

    root.add(wheelGroup);
  }

  return normalizeModel(root, 2.3);
}

/**
 * Procedural LEGO-brick-built Iron Man Figure (#76206)
 */
export function buildIronManModel(): THREE.Group {
  const root = new THREE.Group();

  const crimson = plasticMat("#c81e1e", { roughness: 0.18, metalness: 0.18 });
  const darkRed = plasticMat("#991b1b", { roughness: 0.22, metalness: 0.18 });
  const gold = plasticMat("#eab308", { roughness: 0.2, metalness: 0.68 });
  const gunmetal = plasticMat("#27272a", { roughness: 0.35, metalness: 0.4 });
  const arcGlow = plasticMat("#38bdf8", {
    emissive: "#0ea5e9",
    emissiveIntensity: 1.4,
    roughness: 0.08,
  });

  // Minimalist LEGO display plate base
  addBrick(root, 6, 1, 4, 0, 0.05, 0, gunmetal, true);

  // Feet & Legs
  for (const side of [-1, 1]) {
    addBrick(root, 1.5, 1.2, 2.2, side * 0.26, 0.17, 0.06, darkRed, false);
    addBrick(root, 1.3, 4.2, 1.5, side * 0.26, 0.44, 0, crimson, false);
    // Gold thigh plates
    addBrick(root, 1.1, 1.8, 1.6, side * 0.26, 0.72, 0.02, gold, false);
  }

  // Pelvis / Waist
  addBrick(root, 3.2, 1.5, 1.7, 0, 0.9, 0, darkRed, false);
  addBrick(root, 2.8, 0.8, 1.75, 0, 0.96, 0.02, gold, false);

  // Armored Torso
  addBrick(root, 3.8, 4.6, 2.1, 0, 1.26, 0, crimson, true);
  // Gold rib accent
  addBrick(root, 2.6, 1.0, 2.15, 0, 1.08, 0.02, gold, false);

  // Glowing Arc Reactor in chest
  const reactorRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.08, 20),
    gunmetal
  );
  reactorRing.rotation.x = Math.PI / 2;
  reactorRing.position.set(0, 1.32, 0.25);
  root.add(reactorRing);

  const reactorCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.1, 20),
    arcGlow
  );
  reactorCore.rotation.x = Math.PI / 2;
  reactorCore.position.set(0, 1.32, 0.26);
  root.add(reactorCore);

  // Arms & Gold Shoulder Pauldrons
  for (const side of [-1, 1]) {
    addBrick(root, 1.3, 1.6, 1.5, side * 0.62, 1.42, 0, gold, true);
    addBrick(root, 1.1, 3.8, 1.2, side * 0.64, 1.12, 0.04, crimson, false);
    // Repulsor hand glow
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 14), arcGlow);
    palm.position.set(side * 0.64, 0.9, 0.1);
    root.add(palm);
  }

  // Helmet Head
  addBrick(root, 2.2, 3.0, 2.2, 0, 1.68, 0, crimson, true);
  // Gold Faceplate
  addBrick(root, 1.7, 2.4, 0.35, 0, 1.67, 0.26, gold, false);
  // Red Forehead Notch
  addBrick(root, 0.65, 0.6, 0.4, 0, 1.78, 0.27, crimson, false);
  // Glowing Cyan Eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.06), arcGlow);
    eye.position.set(side * 0.11, 1.69, 0.3);
    root.add(eye);
  }

  return normalizeModel(root, 2.1);
}

/**
 * Minimalist sculptural LEGO brick stack fallback for custom sets without uploaded .glb
 */
export function buildClassicBrickModel(accentColor = "#2563eb"): THREE.Group {
  const root = new THREE.Group();
  const primary = plasticMat(accentColor, { roughness: 0.18 });
  const offWhite = plasticMat("#f4f4f5", { roughness: 0.2 });
  const charcoal = plasticMat("#27272a", { roughness: 0.28 });

  addBrick(root, 4, 3, 2, 0, 0.15, 0, charcoal, true);
  addBrick(root, 4, 3, 2, 0.12, 0.45, 0.12, offWhite, true);
  addBrick(root, 2, 3, 2, -0.14, 0.75, -0.02, primary, true);
  addBrick(root, 2, 2, 2, 0.16, 1.0, 0.08, primary, true);

  return normalizeModel(root, 1.65);
}

export function buildPresetModel(
  preset: Preset3DType,
  accentColor: string
): THREE.Group {
  switch (preset) {
    case "porsche-rexy":
      return buildPorscheRexyModel();
    case "iron-man":
      return buildIronManModel();
    default:
      return buildClassicBrickModel(accentColor);
  }
}

/**
 * Centers a Three.js object horizontally on X/Z, sits its bottom on y=0,
 * and scales it uniformly to fit maxExtent.
 */
export function normalizeModel(obj: THREE.Object3D, maxExtent = 2.0): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.add(obj);

  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = maxExtent / maxDim;

  obj.scale.setScalar(scale);
  obj.position.set(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale
  );

  wrapper.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return wrapper;
}

export async function loadSet3DModel(set: LegoSet, maxExtent = 2.1): Promise<THREE.Group> {
  if (set.model_3d_url && /\.(glb|gltf)$/i.test(set.model_3d_url)) {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(set.model_3d_url);
      return normalizeModel(gltf.scene, maxExtent);
    } catch (err) {
      console.warn("Failed to load uploaded GLB, falling back to preset:", err);
    }
  }
  const preset = buildPresetModel(set.preset_3d, set.accent_color);
  return normalizeModel(preset, maxExtent);
}
