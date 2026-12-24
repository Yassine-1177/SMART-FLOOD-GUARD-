import * as THREE from 'three';
import { PartId } from '../data/projectData';
import {
  createBrushedMetalTexture,
  createPearlShellBumpTexture,
  createWaterSensorTexture,
} from './proceduralTextures';

export interface AnimatedPartEntry {
  object: THREE.Object3D;
  partId: PartId;
  basePosition: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  materials: THREE.MeshStandardMaterial[];
  baseOpacities: number[];
  baseEmissive: THREE.Color[];
  baseEmissiveIntensity: number[];
}

export interface LedAssembly {
  lensMat: THREE.MeshPhysicalMaterial;
  coreMat: THREE.MeshStandardMaterial;
  activeColor: number;
  idleColor: number;
}

export interface SmartFloodGuardRig {
  root: THREE.Group;
  entries: AnimatedPartEntry[];
  interactables: THREE.Object3D[];
  markerAnchors: Record<PartId, THREE.Object3D>;
  explodeLines: THREE.LineSegments;
  explodeLinesMat: THREE.LineBasicMaterial;
  leds: {
    green: LedAssembly;
    orange: LedAssembly;
    red: LedAssembly;
  };
  buzzerWaveRings: THREE.Mesh[];
  buzzerCoreMat: THREE.MeshStandardMaterial;
  sensorGlowMats: THREE.MeshStandardMaterial[];
  updateExplosion: (progress: number) => void;
  updateVisualHighlight: (
    selectedPart: PartId | null,
    hoveredPart: PartId | null
  ) => void;
  setEdition: (edition: 'original' | 'enhanced') => void;
  dispose: () => void;
}

/** Helper to create a rounded rectangle Shape centered at (0, 0) */
function createRoundedRectShape(
  width: number,
  height: number,
  radius: number
): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2 - 0.005, height / 2 - 0.005);

  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Helper to build a centered extruded rounded box */
function createBeveledBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevelSize = 0.03
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(width - bevelSize * 2, height - bevelSize * 2, radius);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - bevelSize * 2),
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geom.center();
  return geom;
}

/** Helper to build a rectangular gasket / O-ring frame (Detail A, part 7) */
function createGasketGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(outerW, outerH, 0.055);
  const hole = new THREE.Path();
  const hw = innerW / 2;
  const hh = innerH / 2;
  const hr = 0.03;

  hole.moveTo(-hw + hr, -hh);
  hole.lineTo(hw - hr, -hh);
  hole.quadraticCurveTo(hw, -hh, hw, -hh + hr);
  hole.lineTo(hw, hh - hr);
  hole.quadraticCurveTo(hw, hh, hw - hr, hh);
  hole.lineTo(-hw + hr, hh);
  hole.quadraticCurveTo(-hw, hh, -hw, hh - hr);
  hole.lineTo(-hw, -hh + hr);
  hole.quadraticCurveTo(-hw, -hh, -hw + hr, -hh);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geom.center();
  return geom;
}

function collectMeshMaterials(obj: THREE.Object3D): THREE.MeshStandardMaterial[] {
  const set = new Set<THREE.MeshStandardMaterial>();
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          set.add(m);
        }
      });
    }
  });
  return Array.from(set);
}

function tagInteractive(obj: THREE.Object3D, partId: PartId, list: THREE.Object3D[]) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh && !child.userData.nonInteractive) {
      child.userData.partId = partId;
      child.castShadow = true;
      child.receiveShadow = true;
      list.push(child);
    }
  });
}

/**
 * Builds the faithful 3D Smart Flood Guard assembly based strictly on Worksheet 1 (Fig 2)
 * and Worksheet 2 (rear view & exact 10-entry nomenclature, 21 physical pieces).
 */
export function buildSmartFloodGuardModel(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): SmartFloodGuardRig {
  const root = new THREE.Group();
  root.name = 'SmartFloodGuard';

  const entries: AnimatedPartEntry[] = [];
  const interactables: THREE.Object3D[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const brushedTex = createBrushedMetalTexture(maxAnisotropy);
  const pearlBump = createPearlShellBumpTexture(maxAnisotropy);
  disposables.push(brushedTex, pearlBump);

  // Calibrated PBR Material Palette (pearl white, brushed silver, cool slate, sky accent)
  const makeShellMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xf6f8fb,
      roughness: 0.38,
      metalness: 0.08,
      bumpMap: pearlBump,
      bumpScale: 0.004,
      transparent: true,
      opacity: 1,
    });
    disposables.push(m);
    return m;
  };

  const makeTrimMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xc8d2de,
      roughness: 0.28,
      metalness: 0.72,
      bumpMap: brushedTex,
      bumpScale: 0.006,
      transparent: true,
      opacity: 1,
    });
    disposables.push(m);
    return m;
  };

  const makeDarkMetalMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.65,
      transparent: true,
      opacity: 1,
    });
    disposables.push(m);
    return m;
  };

  const makeRubberMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.86,
      metalness: 0.04,
      transparent: true,
      opacity: 1,
    });
    disposables.push(m);
    return m;
  };

  const makeChromeMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      roughness: 0.16,
      metalness: 0.92,
      bumpMap: brushedTex,
      bumpScale: 0.004,
      transparent: true,
      opacity: 1,
    });
    disposables.push(m);
    return m;
  };

  const registerPart = (
    partId: PartId,
    object: THREE.Object3D,
    explodeOffset: [number, number, number]
  ) => {
    tagInteractive(object, partId, interactables);
    const mats = collectMeshMaterials(object);
    entries.push({
      object,
      partId,
      basePosition: object.position.clone(),
      explodeOffset: new THREE.Vector3(...explodeOffset),
      materials: mats,
      baseOpacities: mats.map((m) => m.opacity),
      baseEmissive: mats.map((m) => m.emissive.clone()),
      baseEmissiveIntensity: mats.map((m) => m.emissiveIntensity),
    });
    root.add(object);
  };

  // =========================================================================
  // 3. BOÎTIER DE COMMANDE (qty 1)
  // Top enclosure box: width 1.66, height 1.56, depth 0.68, centered y=2.02, z=0.06
  // =========================================================================
  const boxGroup = new THREE.Group();
  boxGroup.name = 'BoitierDeCommande_3';
  boxGroup.position.set(0, 2.02, 0.06);

  const boxShellMat = makeShellMat();
  const boxMainGeom = createBeveledBoxGeometry(1.66, 1.56, 0.66, 0.11, 0.045);
  disposables.push(boxMainGeom);
  const boxMain = new THREE.Mesh(boxMainGeom, boxShellMat);
  boxGroup.add(boxMain);

  // Subtle recessed front perimeter bezel frame (faithful to Fig 2 double-outline)
  const bezelGeom = createGasketGeometry(1.5, 1.4, 1.38, 1.28, 0.032);
  disposables.push(bezelGeom);
  const bezelMat = makeTrimMat();
  const frontBezel = new THREE.Mesh(bezelGeom, bezelMat);
  frontBezel.position.set(0, 0, 0.335);
  boxGroup.add(frontBezel);

  // Smooth matte front faceplate inset
  const faceMat = makeShellMat();
  faceMat.color.setHex(0xffffff);
  faceMat.roughness = 0.28;
  const faceGeom = createBeveledBoxGeometry(1.38, 1.28, 0.04, 0.07, 0.01);
  disposables.push(faceGeom);
  const frontFace = new THREE.Mesh(faceGeom, faceMat);
  frontFace.position.set(0, 0, 0.322);
  boxGroup.add(frontFace);

  // Subtle mid-case anodized aluminum seam line (like precision product hardware)
  const seamGeom = createBeveledBoxGeometry(1.685, 1.585, 0.025, 0.11, 0.008);
  disposables.push(seamGeom);
  const seam = new THREE.Mesh(seamGeom, makeTrimMat());
  seam.position.set(0, 0, -0.02);
  boxGroup.add(seam);

  // Rear subtle recessed mounting bay for column support (9)
  const rearPlateGeom = createBeveledBoxGeometry(1.16, 0.98, 0.03, 0.05, 0.008);
  disposables.push(rearPlateGeom);
  const rearBayMat = makeTrimMat();
  rearBayMat.color.setHex(0xd8e0ea);
  const rearBay = new THREE.Mesh(rearPlateGeom, rearBayMat);
  rearBay.position.set(0, -0.14, -0.325);
  boxGroup.add(rearBay);

  registerPart('controlBox', boxGroup, [0, 0.14, 0]);

  // =========================================================================
  // 1. BUZZER (qty 1)
  // Upper-right front corner of the control box (Fig 2 part 1)
  // =========================================================================
  const buzzerGroup = new THREE.Group();
  buzzerGroup.name = 'Buzzer_1';
  buzzerGroup.position.set(0.39, 2.34, 0.415);

  const buzzerRingGeom = new THREE.TorusGeometry(0.205, 0.026, 20, 48);
  disposables.push(buzzerRingGeom);
  const buzzerRing = new THREE.Mesh(buzzerRingGeom, makeChromeMat());
  buzzerGroup.add(buzzerRing);

  const buzzerBodyGeom = new THREE.CylinderGeometry(0.2, 0.2, 0.075, 40);
  buzzerBodyGeom.rotateX(Math.PI / 2);
  disposables.push(buzzerBodyGeom);
  const buzzerBody = new THREE.Mesh(buzzerBodyGeom, makeDarkMetalMat());
  buzzerBody.position.z = -0.022;
  buzzerGroup.add(buzzerBody);

  // Inner metallic piezo disc (visible through acoustic slots)
  const piezoGeom = new THREE.CylinderGeometry(0.14, 0.14, 0.015, 32);
  piezoGeom.rotateX(Math.PI / 2);
  disposables.push(piezoGeom);
  const buzzerCoreMat = new THREE.MeshStandardMaterial({
    color: 0xd9b36c,
    roughness: 0.25,
    metalness: 0.85,
    emissive: 0xdc2626,
    emissiveIntensity: 0,
    transparent: true,
    opacity: 1,
  });
  disposables.push(buzzerCoreMat);
  const piezoDisc = new THREE.Mesh(piezoGeom, buzzerCoreMat);
  piezoDisc.position.z = 0.004;
  buzzerGroup.add(piezoDisc);

  // 7 horizontal acoustic grille bars (exact visual match to Fig 2 part 1!)
  const grillMat = makeChromeMat();
  grillMat.color.setHex(0xe2e8f0);
  for (let i = -3; i <= 3; i++) {
    const yOff = i * 0.048;
    const halfChord = Math.sqrt(Math.max(0, 0.185 * 0.185 - yOff * yOff));
    if (halfChord > 0.04) {
      const barGeom = new THREE.BoxGeometry(halfChord * 1.9, 0.018, 0.014);
      disposables.push(barGeom);
      const bar = new THREE.Mesh(barGeom, grillMat);
      bar.position.set(0, yOff, 0.02);
      buzzerGroup.add(bar);
    }
  }

  // Animated acoustic wave rings emitted when buzzer is active (danger state)
  const buzzerWaveRings: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const wGeom = new THREE.TorusGeometry(0.24, 0.012, 12, 48);
    disposables.push(wGeom);
    const wMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    disposables.push(wMat);
    const wave = new THREE.Mesh(wGeom, wMat);
    wave.position.z = 0.045;
    wave.userData.nonInteractive = true;
    buzzerGroup.add(wave);
    buzzerWaveRings.push(wave);
  }

  registerPart('buzzer', buzzerGroup, [0.58, 0.28, 1.45]);

  // =========================================================================
  // 2. LED (qty 3)
  // Three aligned horizontally along the bottom front face of the control box:
  // Left = VERT (normal), Center = ORANGE (pré-alerte), Right = ROUGE (danger)
  // =========================================================================
  const buildLed = (
    name: string,
    xPos: number,
    activeColor: number,
    idleColor: number,
    explodeX: number
  ): LedAssembly => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(xPos, 1.58, 0.415);

    const collarGeom = new THREE.TorusGeometry(0.095, 0.018, 16, 32);
    disposables.push(collarGeom);
    const collar = new THREE.Mesh(collarGeom, makeChromeMat());
    g.add(collar);

    const socketGeom = new THREE.CylinderGeometry(0.09, 0.098, 0.055, 28);
    socketGeom.rotateX(Math.PI / 2);
    disposables.push(socketGeom);
    const socket = new THREE.Mesh(socketGeom, makeDarkMetalMat());
    socket.position.z = -0.018;
    g.add(socket);

    const coreGeom = new THREE.SphereGeometry(0.046, 20, 16);
    disposables.push(coreGeom);
    const coreMat = new THREE.MeshStandardMaterial({
      color: idleColor,
      emissive: activeColor,
      emissiveIntensity: 0,
      roughness: 0.25,
      metalness: 0.1,
      transparent: true,
      opacity: 1,
    });
    disposables.push(coreMat);
    const core = new THREE.Mesh(coreGeom, coreMat);
    core.position.z = 0.018;
    g.add(core);

    const domeGeom = new THREE.SphereGeometry(0.078, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
    domeGeom.rotateX(Math.PI / 2);
    disposables.push(domeGeom);
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: idleColor,
      emissive: activeColor,
      emissiveIntensity: 0,
      roughness: 0.08,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.35,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    disposables.push(lensMat);
    const dome = new THREE.Mesh(domeGeom, lensMat);
    dome.position.z = 0.005;
    dome.renderOrder = 2;
    g.add(dome);

    registerPart('leds', g, [explodeX, -0.02, 1.45]);
    return { lensMat, coreMat, activeColor, idleColor };
  };

  const ledGreen = buildLed('LED_Verte_2', -0.44, 0x22c55e, 0x166534, -0.32);
  const ledOrange = buildLed('LED_Orange_2', 0, 0xf97316, 0x9a3412, 0);
  const ledRed = buildLed('LED_Rouge_2', 0.44, 0xef4444, 0x991b1b, 0.32);

  // =========================================================================
  // 4. COLONNE (qty 1)
  // Vertical rectangular column beneath control box, grounded at y = -2.20
  // =========================================================================
  const colGroup = new THREE.Group();
  colGroup.name = 'Colonne_4';
  colGroup.position.set(0, -0.48, -0.02);

  const colMat = makeShellMat();
  colMat.color.setHex(0xeaf0f6);
  colMat.roughness = 0.34;
  colMat.metalness = 0.28;

  // Main column body: height 3.44 (-2.20 to 1.24), center y = -0.48
  const colBodyGeom = createBeveledBoxGeometry(0.48, 3.44, 0.3, 0.04, 0.018);
  disposables.push(colBodyGeom);
  const colBody = new THREE.Mesh(colBodyGeom, colMat);
  colGroup.add(colBody);

  // Top transition collar/neck right below the control box (matching Fig 2)
  const colNeckGeom = createBeveledBoxGeometry(0.56, 0.12, 0.36, 0.04, 0.014);
  disposables.push(colNeckGeom);
  const colNeck = new THREE.Mesh(colNeckGeom, makeTrimMat());
  colNeck.position.set(0, 1.66, 0);
  colGroup.add(colNeck);

  // Bottom grounded foot cap sitting flush at y = -2.20 (local -1.72)
  const colFootGeom = createBeveledBoxGeometry(0.56, 0.08, 0.38, 0.04, 0.01);
  disposables.push(colFootGeom);
  const colFoot = new THREE.Mesh(colFootGeom, makeDarkMetalMat());
  colFoot.position.set(0, -1.68, 0);
  colGroup.add(colFoot);

  // 3 recessed sensor bays on the front face of the column
  const sensorWorldYs = [0.46, -0.39, -1.24];
  const bayMat = makeDarkMetalMat();
  sensorWorldYs.forEach((wy) => {
    const bayGeom = createBeveledBoxGeometry(0.36, 0.62, 0.04, 0.03, 0.008);
    disposables.push(bayGeom);
    const bay = new THREE.Mesh(bayGeom, bayMat);
    bay.position.set(0, wy - -0.48, 0.135);
    colGroup.add(bay);
  });

  // Discrete horizontal standoff ribs on the back linking toward the main support (8)
  const ribGeom = new THREE.BoxGeometry(0.34, 0.1, 0.24);
  disposables.push(ribGeom);
  [-1.2, 0.25].forEach((ry) => {
    const rib = new THREE.Mesh(ribGeom, makeTrimMat());
    rib.position.set(0, ry, -0.27);
    colGroup.add(rib);
  });

  registerPart('column', colGroup, [0, -0.35, 0]);

  // =========================================================================
  // 5. SUPPORTS DE CAPTEUR (qty 3)
  // 6. CAPTEURS D'EAU (qty 3)
  // 7. JOINTS TORIQUES (qty 3) — Detail A gasket framing each sensor recess
  // =========================================================================
  const sensorGlowMats: THREE.MeshStandardMaterial[] = [];
  const sensorTexOrder: Array<0 | 1 | 2> = [2, 1, 0]; // Top = Niveau 3, Mid = Niveau 2, Bot = Niveau 1
  const explodeSpreadY = [0.14, 0, -0.14];

  sensorWorldYs.forEach((wy, idx) => {
    const yDelta = explodeSpreadY[idx];

    // 5. Support de capteur (housing block + clamping rails)
    const supGroup = new THREE.Group();
    supGroup.name = `SupportDeCapteur_5_${idx + 1}`;
    supGroup.position.set(0, wy, 0.15);

    const supFrameGeom = createGasketGeometry(0.38, 0.56, 0.29, 0.44, 0.048);
    disposables.push(supFrameGeom);
    const supFrame = new THREE.Mesh(supFrameGeom, makeTrimMat());
    supGroup.add(supFrame);

    // Top square mounting block matching Fig 2's square block (5) directly above (6)
    const topBlockGeom = createBeveledBoxGeometry(0.32, 0.11, 0.085, 0.025, 0.01);
    disposables.push(topBlockGeom);
    const topBlock = new THREE.Mesh(topBlockGeom, makeTrimMat());
    topBlock.position.set(0, 0.265, 0.015);
    supGroup.add(topBlock);

    registerPart('sensorSupports', supGroup, [0, -0.35 + yDelta, 0.88]);

    // 7. Joint torique (dark rubber sealing gasket per Detail A)
    const ringGroup = new THREE.Group();
    ringGroup.name = `JointTorique_7_${idx + 1}`;
    ringGroup.position.set(0, wy - 0.03, 0.172);

    const gasketGeom = createGasketGeometry(0.34, 0.44, 0.26, 0.36, 0.032);
    disposables.push(gasketGeom);
    const gasket = new THREE.Mesh(gasketGeom, makeRubberMat());
    ringGroup.add(gasket);

    registerPart('oRings', ringGroup, [0, -0.35 + yDelta, 1.5]);

    // 6. Capteur d'eau (PCB module with interdigitated comb traces)
    const senGroup = new THREE.Group();
    senGroup.name = `CapteurEau_6_${idx + 1}`;
    senGroup.position.set(0, wy - 0.03, 0.184);

    const tex = createWaterSensorTexture(sensorTexOrder[idx], maxAnisotropy);
    disposables.push(tex);

    const pcbSideMat = makeDarkMetalMat();
    pcbSideMat.color.setHex(0x1e293b);
    const pcbFrontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      roughness: 0.3,
      metalness: 0.48,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0,
      transparent: true,
      opacity: 1,
    });
    disposables.push(pcbFrontMat);
    sensorGlowMats.push(pcbFrontMat);

    const pcbGeom = new THREE.BoxGeometry(0.25, 0.35, 0.026);
    disposables.push(pcbGeom);
    const pcb = new THREE.Mesh(pcbGeom, [
      pcbSideMat,
      pcbSideMat,
      pcbSideMat,
      pcbSideMat,
      pcbFrontMat,
      pcbSideMat,
    ]);
    senGroup.add(pcb);

    registerPart('waterSensors', senGroup, [0, -0.35 + yDelta, 2.15]);
  });

  // =========================================================================
  // 8. SUPPORT PRINCIPAL (qty 1)
  // Full-height rear vertical support bar matching Fig 2 Side/Profile view
  // =========================================================================
  const mainSupGroup = new THREE.Group();
  mainSupGroup.name = 'SupportPrincipal_8';
  mainSupGroup.position.set(0, 0.24, -0.52);

  const mainBarGeom = createBeveledBoxGeometry(0.56, 4.86, 0.15, 0.05, 0.02);
  disposables.push(mainBarGeom);
  const mainBarMat = makeTrimMat();
  mainBarMat.color.setHex(0xbcc7d4);
  mainBarMat.roughness = 0.32;
  const mainBar = new THREE.Mesh(mainBarGeom, mainBarMat);
  mainSupGroup.add(mainBar);

  // Subtle recessed architectural channel groove along back face
  const grooveGeom = new THREE.BoxGeometry(0.24, 4.46, 0.03);
  disposables.push(grooveGeom);
  const groove = new THREE.Mesh(grooveGeom, makeDarkMetalMat());
  groove.position.set(0, 0, -0.072);
  mainSupGroup.add(groove);

  // Subtle grounded base plate flange at bottom of main support (y = -2.20)
  const footBarGeom = createBeveledBoxGeometry(0.76, 0.06, 0.36, 0.04, 0.01);
  disposables.push(footBarGeom);
  const footBar = new THREE.Mesh(footBarGeom, makeDarkMetalMat());
  footBar.position.set(0, -2.41, 0.04);
  mainSupGroup.add(footBar);

  registerPart('mainSupport', mainSupGroup, [0, -0.05, -2.25]);

  // =========================================================================
  // 9. SUPPORT DE COLONNE (qty 1)
  // Rear flange bracket with cylindrical collar & U-fork (Worksheet 2 view)
  // =========================================================================
  const colSupGroup = new THREE.Group();
  colSupGroup.name = 'SupportDeColonne_9';
  colSupGroup.position.set(0, 1.88, -0.325);

  const flangeMat = makeTrimMat();
  flangeMat.color.setHex(0xd4dce6);
  flangeMat.roughness = 0.26;
  flangeMat.metalness = 0.78;

  // Square mounting flange plate with 4 corner holes implied by screws (10)
  const flangeGeom = createBeveledBoxGeometry(1.04, 0.88, 0.075, 0.055, 0.014);
  disposables.push(flangeGeom);
  const flange = new THREE.Mesh(flangeGeom, flangeMat);
  colSupGroup.add(flange);

  // Central cylindrical collar embracing column neck (matches rear drawing!)
  const collarCylGeom = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 32);
  collarCylGeom.rotateX(Math.PI / 2);
  disposables.push(collarCylGeom);
  const rearCollar = new THREE.Mesh(collarCylGeom, flangeMat);
  rearCollar.position.set(0, -0.06, -0.065);
  colSupGroup.add(rearCollar);

  // Dark inner bore cap inside cylindrical collar
  const boreGeom = new THREE.CylinderGeometry(0.15, 0.15, 0.18, 28);
  boreGeom.rotateX(Math.PI / 2);
  disposables.push(boreGeom);
  const bore = new THREE.Mesh(boreGeom, makeDarkMetalMat());
  bore.position.set(0, -0.06, -0.065);
  colSupGroup.add(bore);

  // Small top locking tab notch matching Worksheet 2 rear view
  const tabGeom = createBeveledBoxGeometry(0.16, 0.09, 0.14, 0.02, 0.008);
  disposables.push(tabGeom);
  const tab = new THREE.Mesh(tabGeom, makeDarkMetalMat());
  tab.position.set(0, 0.2, -0.055);
  colSupGroup.add(tab);

  // U-shaped lower channel fork descending below the flange (Worksheet 2)
  const forkLegGeom = createBeveledBoxGeometry(0.085, 0.54, 0.14, 0.02, 0.008);
  disposables.push(forkLegGeom);
  const leftLeg = new THREE.Mesh(forkLegGeom, flangeMat);
  leftLeg.position.set(-0.22, -0.56, -0.05);
  colSupGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(forkLegGeom, flangeMat);
  rightLeg.position.set(0.22, -0.56, -0.05);
  colSupGroup.add(rightLeg);

  const forkBridgeGeom = createBeveledBoxGeometry(0.52, 0.11, 0.14, 0.02, 0.008);
  disposables.push(forkBridgeGeom);
  const forkBridge = new THREE.Mesh(forkBridgeGeom, flangeMat);
  forkBridge.position.set(0, -0.34, -0.05);
  colSupGroup.add(forkBridge);

  registerPart('columnSupport', colSupGroup, [0, 0.14, -0.95]);

  // =========================================================================
  // 10. VIS CYLINDRIQUES À TÊTE FENDUE (qty 4)
  // Positioned at the 4 corners of the column support flange (Worksheet 2)
  // =========================================================================
  const screwCoords: Array<[number, number]> = [
    [-0.36, 0.28],
    [0.36, 0.28],
    [-0.36, -0.28],
    [0.36, -0.28],
  ];

  // Shared LatheGeometry for rounded cylindrical screw head
  const headPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.068, 0),
    new THREE.Vector2(0.068, 0.036),
    new THREE.Vector2(0.058, 0.055),
    new THREE.Vector2(0.03, 0.064),
    new THREE.Vector2(0, 0.066),
  ];
  const screwHeadGeom = new THREE.LatheGeometry(headPts, 24);
  screwHeadGeom.rotateX(-Math.PI / 2); // Dome faces -Z (outward rear)
  const screwShaftGeom = new THREE.CylinderGeometry(0.034, 0.034, 0.22, 16);
  screwShaftGeom.rotateX(Math.PI / 2);
  const slotGeom = new THREE.BoxGeometry(0.115, 0.018, 0.022);
  disposables.push(screwHeadGeom, screwShaftGeom, slotGeom);

  screwCoords.forEach(([sx, sy], idx) => {
    const scGroup = new THREE.Group();
    scGroup.name = `VisFendue_10_${idx + 1}`;
    scGroup.position.set(sx, 1.88 + sy, -0.365);

    const head = new THREE.Mesh(screwHeadGeom, makeChromeMat());
    scGroup.add(head);

    const shaft = new THREE.Mesh(screwShaftGeom, makeChromeMat());
    shaft.position.z = 0.11;
    scGroup.add(shaft);

    // Distinct slotted recess bar ("fendue")
    const slot = new THREE.Mesh(slotGeom, makeDarkMetalMat());
    slot.position.z = -0.056;
    scGroup.add(slot);

    registerPart('screws', scGroup, [sx * 0.45, 0.14 + sy * 0.45, -1.65]);
  });

  // =========================================================================
  // Exploded-View Alignment Lines (sky blue crisp engineering axes)
  // =========================================================================
  const linePairs: Array<[THREE.Vector3, THREE.Vector3]> = [
    // Front axis: box -> buzzer, leds (starting directly on exploded box face)
    [new THREE.Vector3(0.39, 2.48, 0.415), new THREE.Vector3(0.39 + 0.58, 2.62, 0.415 + 1.45)],
    [new THREE.Vector3(-0.44, 1.72, 0.415), new THREE.Vector3(-0.44 - 0.32, 1.56, 0.415 + 1.45)],
    [new THREE.Vector3(0, 1.72, 0.415), new THREE.Vector3(0, 1.56, 0.415 + 1.45)],
    [new THREE.Vector3(0.44, 1.72, 0.415), new THREE.Vector3(0.44 + 0.32, 1.56, 0.415 + 1.45)],
    // Vertical axis: exploded box bottom -> exploded column top
    [new THREE.Vector3(0, 1.38, 0.0), new THREE.Vector3(0, 0.89, 0.0)],
    // Front sensor stack axes aligned with exploded column
    [new THREE.Vector3(0, 0.46 - 0.35 + 0.14, 0.14), new THREE.Vector3(0, 0.46 - 0.35 + 0.14, 2.33)],
    [new THREE.Vector3(0, -0.39 - 0.35, 0.14), new THREE.Vector3(0, -0.39 - 0.35, 2.33)],
    [new THREE.Vector3(0, -1.24 - 0.35 - 0.14, 0.14), new THREE.Vector3(0, -1.24 - 0.35 - 0.14, 2.33)],
    // Rear axis: exploded box rear -> columnSupport -> mainSupport
    [new THREE.Vector3(0, 2.02, -0.27), new THREE.Vector3(0, 2.02, -2.75)],
    [new THREE.Vector3(-0.36, 2.3, -0.365), new THREE.Vector3(-0.36 - 0.36 * 0.45, 2.3 + 0.14 * 0.45, -2.01)],
    [new THREE.Vector3(0.36, 2.3, -0.365), new THREE.Vector3(0.36 + 0.36 * 0.45, 2.3 + 0.14 * 0.45, -2.01)],
    [new THREE.Vector3(-0.36, 1.74, -0.365), new THREE.Vector3(-0.36 - 0.36 * 0.45, 1.74 + 0.14 * 0.45, -2.01)],
    [new THREE.Vector3(0.36, 1.74, -0.365), new THREE.Vector3(0.36 + 0.36 * 0.45, 1.74 + 0.14 * 0.45, -2.01)],
  ];

  const linePositions = new Float32Array(linePairs.length * 6);
  linePairs.forEach(([a, b], i) => {
    linePositions[i * 6 + 0] = a.x;
    linePositions[i * 6 + 1] = a.y;
    linePositions[i * 6 + 2] = a.z;
    linePositions[i * 6 + 3] = b.x;
    linePositions[i * 6 + 4] = b.y;
    linePositions[i * 6 + 5] = b.z;
  });

  const lineGeom = new THREE.BufferGeometry();
  lineGeom.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  disposables.push(lineGeom);

  const explodeLinesMat = new THREE.LineBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(explodeLinesMat);
  const explodeLines = new THREE.LineSegments(lineGeom, explodeLinesMat);
  explodeLines.renderOrder = 3;
  root.add(explodeLines);

  // =========================================================================
  // Anchor points for 2D projected numbered markers (1..10) in Exploded View
  // =========================================================================
  const attachAnchor = (
    parent: THREE.Object3D,
    localPos: [number, number, number]
  ): THREE.Object3D => {
    const a = new THREE.Object3D();
    a.position.set(...localPos);
    parent.add(a);
    return a;
  };

  const midSensorSupport = entries.filter((e) => e.partId === 'sensorSupports')[1].object;
  const topORing = entries.filter((e) => e.partId === 'oRings')[0].object;
  const botSensor = entries.filter((e) => e.partId === 'waterSensors')[2].object;
  const firstScrew = entries.filter((e) => e.partId === 'screws')[1].object;

  const markerAnchors: Record<PartId, THREE.Object3D> = {
    buzzer: attachAnchor(buzzerGroup, [0.22, 0.2, 0.08]),
    leds: attachAnchor(entries.filter((e) => e.partId === 'leds')[1].object, [0, -0.22, 0.1]),
    controlBox: attachAnchor(boxGroup, [-0.92, 0.55, 0.1]),
    column: attachAnchor(colGroup, [-0.34, -0.25, 0.0]),
    sensorSupports: attachAnchor(midSensorSupport, [0.34, 0.26, 0.05]),
    waterSensors: attachAnchor(botSensor, [0.3, -0.05, 0.08]),
    oRings: attachAnchor(topORing, [-0.34, 0.0, 0.05]),
    mainSupport: attachAnchor(mainSupGroup, [0.42, 0.5, -0.08]),
    columnSupport: attachAnchor(colSupGroup, [-0.62, 0.12, -0.08]),
    screws: attachAnchor(firstScrew, [0.16, 0.12, -0.08]),
  };

  // =========================================================================
  // Update methods
  // =========================================================================
  const smoothRange = (value: number, start: number, end: number): number => {
    const t = Math.max(0, Math.min(1, (value - start) / Math.max(0.0001, end - start)));
    return t * t * (3 - 2 * t);
  };

  // True mechanical disassembly order (reverse plays automatically on reconstruction)
  const getStageRange = (partId: PartId): [number, number] => {
    switch (partId) {
      case 'screws':
      case 'waterSensors':
        return [0.0, 0.34];
      case 'oRings':
      case 'buzzer':
      case 'leds':
        return [0.16, 0.54];
      case 'sensorSupports':
      case 'columnSupport':
        return [0.34, 0.74];
      case 'column':
      case 'controlBox':
      case 'mainSupport':
        return [0.54, 1.0];
    }
  };

  const updateExplosion = (progress: number) => {
    const p = Math.max(0, Math.min(1, progress));
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const [start, end] = getStageRange(e.partId);
      const localP = smoothRange(p, start, end);
      e.object.position.copy(e.basePosition).addScaledVector(e.explodeOffset, localP);
    }
    explodeLinesMat.opacity = Math.max(0, (p - 0.18) * 0.72);
    explodeLines.visible = p > 0.08;
  };

  const highlightColor = new THREE.Color(0x00cfe8);
  const hoverColor = new THREE.Color(0x48a9ff);

  const updateVisualHighlight = (
    selectedPart: PartId | null,
    hoveredPart: PartId | null
  ) => {
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const isSelected = selectedPart === e.partId;
      const isHovered = !isSelected && hoveredPart === e.partId;
      const dim = selectedPart !== null && !isSelected;

      for (let mIdx = 0; mIdx < e.materials.length; mIdx++) {
        const mat = e.materials[mIdx];
        const baseOp = e.baseOpacities[mIdx];
        mat.opacity = dim ? Math.max(0.16, baseOp * 0.2) : baseOp;
        mat.depthWrite = !dim;

        // Do not override active LED or sensor glow color when highlighting
        if (e.partId === 'leds' || e.partId === 'waterSensors') {
          if (isSelected) {
            mat.emissiveIntensity = Math.max(e.baseEmissiveIntensity[mIdx], 0.72);
          } else if (isHovered) {
            mat.emissiveIntensity = Math.max(e.baseEmissiveIntensity[mIdx], 0.38);
          }
          continue;
        }

        if (isSelected) {
          mat.emissive.copy(highlightColor);
          mat.emissiveIntensity = 0.48;
        } else if (isHovered) {
          mat.emissive.copy(hoverColor);
          mat.emissiveIntensity = 0.26;
        } else {
          mat.emissive.copy(e.baseEmissive[mIdx]);
          mat.emissiveIntensity = e.baseEmissiveIntensity[mIdx];
        }
      }
    }
  };

  // Snapshot original material parameters so setEdition('original') restores v1 exactly
  const allUniqueMats = new Set<THREE.MeshStandardMaterial>();
  entries.forEach((e) => e.materials.forEach((m) => allUniqueMats.add(m)));
  const materialSnapshots = Array.from(allUniqueMats).map((mat) => ({
    mat,
    origRoughness: mat.roughness,
    origMetalness: mat.metalness,
    origBumpScale: mat.bumpScale,
    origColorHex: mat.color.getHex(),
  }));

  const setEdition = (edition: 'original' | 'enhanced') => {
    const isEnhanced = edition === 'enhanced';
    for (let i = 0; i < materialSnapshots.length; i++) {
      const snap = materialSnapshots[i];
      const { mat, origRoughness, origMetalness, origBumpScale, origColorHex } = snap;
      if (!isEnhanced) {
        mat.roughness = origRoughness;
        mat.metalness = origMetalness;
        mat.bumpScale = origBumpScale;
        mat.color.setHex(origColorHex);
        continue;
      }
      // Skip LED glass dome / active emissive sensor face maps to keep exact signal hues
      if (mat instanceof THREE.MeshPhysicalMaterial || mat.map) {
        mat.roughness = Math.max(0.05, origRoughness * 0.78);
        continue;
      }
      if (origMetalness >= 0.8) {
        // Anodized chrome hardware & screws: sharper specular glints
        mat.roughness = Math.max(0.1, origRoughness * 0.65);
        mat.metalness = Math.min(0.96, origMetalness + 0.05);
      } else if (origMetalness >= 0.6) {
        // Brushed aluminum trims, rear flange, column support & main support
        mat.roughness = Math.max(0.18, origRoughness * 0.72);
        mat.metalness = Math.min(0.88, origMetalness + 0.12);
        mat.bumpScale = origBumpScale * 1.3;
      } else if (origColorHex === 0xf6f8fb || origColorHex === 0xffffff || origColorHex === 0xeaf0f6) {
        // Pearl enclosure shell & vertical column: crisp satin industrial polymer finish
        mat.roughness = Math.max(0.18, origRoughness * 0.65);
        mat.metalness = Math.min(0.22, origMetalness + 0.08);
      } else {
        // Rubber gaskets & dark metal sockets stay authentically matte/satin
        mat.roughness = origRoughness;
        mat.metalness = origMetalness;
      }
    }
    explodeLinesMat.color.setHex(isEnhanced ? 0x00cfe8 : 0x0284c7);
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    entries,
    interactables,
    markerAnchors,
    explodeLines,
    explodeLinesMat,
    leds: {
      green: ledGreen,
      orange: ledOrange,
      red: ledRed,
    },
    buzzerWaveRings,
    buzzerCoreMat,
    sensorGlowMats,
    updateExplosion,
    updateVisualHighlight,
    setEdition,
    dispose,
  };
}
