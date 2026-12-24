import * as THREE from 'three';

export interface SceneBackdropsRig {
  circuitGroup: THREE.Group;
  arduinoGroup: THREE.Group;
  waterCausticGroup: THREE.Group;
  alertBackdropGroup: THREE.Group;
  update: (
    elapsed: number,
    sceneId: string,
    alertLevel: 'normal' | 'alert' | 'danger',
    arduinoIdx: number
  ) => void;
  dispose: () => void;
}

function createCodeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.font = '14px "JetBrains Mono", monospace';
  const lines = [
    'pinMode(8, INPUT);',
    'pinMode(9, INPUT);',
    'pinMode(10, INPUT);',
    'pinMode(11, OUTPUT);',
    'pinMode(12, OUTPUT);',
    'pinMode(13, OUTPUT);',
    'pinMode(7, OUTPUT);',
    'void loop() {',
    '  digitalWrite(11, 0);',
    '  digitalWrite(12, 0);',
    '  digitalWrite(13, 0);',
    '  digitalWrite(7, 0);',
    '  if (digitalRead(8)==1)',
    '    // condition 1',
    '  else if (8==1 && 9==1)',
    '    // condition 2',
    '  else if (8 && 9 && 10)',
    '    // condition 3',
    '}',
  ];
  for (let i = 0; i < 28; i++) {
    const line = lines[i % lines.length];
    const alpha = 0.14 + (i % 5) * 0.055;
    ctx.fillStyle = `rgba(56, 217, 255, ${alpha.toFixed(2)})`;
    ctx.fillText(line, 18 + ((i * 37) % 140), 22 + i * 18);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createCircuitTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Clean PCB orthogonal traces & cyan solder pads
  ctx.strokeStyle = 'rgba(56, 217, 255, 0.24)';
  ctx.lineWidth = 2;
  const paths: Array<Array<[number, number]>> = [
    [[20, 60], [140, 60], [190, 110], [340, 110], [380, 70], [492, 70]],
    [[30, 190], [120, 190], [160, 230], [270, 230], [310, 270], [490, 270]],
    [[16, 360], [150, 360], [210, 300], [360, 300], [410, 350], [500, 350]],
    [[80, 440], [220, 440], [260, 400], [420, 400], [460, 450]],
    [[90, 20], [90, 150], [140, 200], [140, 390], [110, 420]],
    [[300, 20], [300, 160], [350, 210], [350, 490]],
    [[420, 20], [420, 180], [380, 220], [380, 340], [440, 400]],
  ];
  paths.forEach((pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Terminal luminous nodes
    [pts[0], pts[pts.length - 1]].forEach(([x, y]) => {
      ctx.fillStyle = 'rgba(139, 221, 242, 0.52)';
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 217, 255, 0.36)';
      ctx.beginPath();
      ctx.arc(x, y, 8.5, 0, Math.PI * 2);
      ctx.stroke();
    });
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

/**
 * Procedural 3D environmental backdrops tailored to each thematic scene
 * (Electronics/Explore, Arduino digital code, Flood petroleum caustics, Dark Alerts).
 */
export function createSceneBackdrops(
  maxAnisotropy: number,
  glowTexture?: THREE.Texture
): SceneBackdropsRig {
  const disposables: Array<{ dispose: () => void }> = [];

  // -------------------------------------------------------------------------
  // A. Electronics & Components Backdrop (Scenes 6 Explore & 7 Exploded)
  // Deep night-blue subtle PCB circuit plane + glowing cyan data nodes
  // -------------------------------------------------------------------------
  const circuitGroup = new THREE.Group();
  const circuitTex = createCircuitTexture(maxAnisotropy);
  circuitTex.repeat.set(3, 2);
  disposables.push(circuitTex);

  const circuitWallGeom = new THREE.PlaneGeometry(30, 16);
  const circuitWallMat = new THREE.MeshBasicMaterial({
    map: circuitTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const circuitWall = new THREE.Mesh(circuitWallGeom, circuitWallMat);
  circuitWall.position.set(0, 1.8, -7.8);
  circuitGroup.add(circuitWall);
  disposables.push(circuitWallGeom, circuitWallMat);

  const circuitFloorGeom = new THREE.PlaneGeometry(28, 28);
  circuitFloorGeom.rotateX(-Math.PI / 2);
  const circuitFloorMat = new THREE.MeshBasicMaterial({
    map: circuitTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const circuitFloor = new THREE.Mesh(circuitFloorGeom, circuitFloorMat);
  circuitFloor.position.y = -2.21;
  circuitGroup.add(circuitFloor);
  disposables.push(circuitFloorGeom, circuitFloorMat);

  // Subtle orbiting cyan pulse points (electronic atmosphere)
  const nodeCount = 54;
  const nodePos = new Float32Array(nodeCount * 3);
  for (let i = 0; i < nodeCount; i++) {
    const a = (i / nodeCount) * Math.PI * 2;
    const r = 4.6 + (i % 5) * 1.15;
    nodePos[i * 3] = Math.cos(a) * r;
    nodePos[i * 3 + 1] = -1.6 + ((i * 1.37) % 6.2);
    nodePos[i * 3 + 2] = Math.sin(a) * r - 1.5;
  }
  const nodeGeom = new THREE.BufferGeometry();
  nodeGeom.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
  const nodeMat = new THREE.PointsMaterial({
    color: 0x00cfe8,
    map: glowTexture ?? null,
    size: glowTexture ? 0.28 : 0.11,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const circuitNodes = new THREE.Points(nodeGeom, nodeMat);
  circuitGroup.add(circuitNodes);
  disposables.push(nodeGeom, nodeMat);
  circuitGroup.visible = false;

  // -------------------------------------------------------------------------
  // B. Arduino Digital Programming Backdrop (Scene 8)
  // Layered translucent code panels & luminous horizontal data lines
  // -------------------------------------------------------------------------
  const arduinoGroup = new THREE.Group();
  const codeTex = createCodeTexture(maxAnisotropy);
  codeTex.repeat.set(2, 1.5);
  disposables.push(codeTex);

  const codeBackGeom = new THREE.PlaneGeometry(24, 13);
  const codeBackMat = new THREE.MeshBasicMaterial({
    map: codeTex,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const codeBack = new THREE.Mesh(codeBackGeom, codeBackMat);
  codeBack.position.set(1.5, 1.4, -7.2);
  arduinoGroup.add(codeBack);
  disposables.push(codeBackGeom, codeBackMat);

  const dataLines: THREE.Mesh[] = [];
  const dataLineGeom = new THREE.BoxGeometry(22, 0.018, 0.018);
  disposables.push(dataLineGeom);
  for (let i = 0; i < 6; i++) {
    const lMat = new THREE.MeshBasicMaterial({
      color: 0x38d9ff,
      transparent: true,
      opacity: 0.18 + (i % 2) * 0.12,
      depthWrite: false,
    });
    disposables.push(lMat);
    const bar = new THREE.Mesh(dataLineGeom, lMat);
    bar.position.set(0, -1.2 + i * 1.15, -5.8 - (i % 2) * 0.9);
    arduinoGroup.add(bar);
    dataLines.push(bar);
  }
  arduinoGroup.visible = false;

  // -------------------------------------------------------------------------
  // C. Simulation Flood Petroleum-Blue Caustic Backdrop (Scene 9)
  // Subtle concentric water-light reflection rings & rising mist bubbles
  // -------------------------------------------------------------------------
  const waterCausticGroup = new THREE.Group();
  const causticRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const rGeom = new THREE.TorusGeometry(2.6 + i * 1.45, 0.022, 10, 84);
    rGeom.rotateX(Math.PI / 2);
    const rMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x38d9ff : 0x8bddf2,
      transparent: true,
      opacity: 0.24 - i * 0.04,
      depthWrite: false,
    });
    disposables.push(rGeom, rMat);
    const ring = new THREE.Mesh(rGeom, rMat);
    ring.position.set(0, -2.16, 0);
    waterCausticGroup.add(ring);
    causticRings.push(ring);
  }

  // Rising luminous water-mist bubbles
  const bubbleCount = 65;
  const bubblePos = new Float32Array(bubbleCount * 3);
  for (let i = 0; i < bubbleCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 2.4 + Math.random() * 6.5;
    bubblePos[i * 3] = Math.cos(ang) * rad;
    bubblePos[i * 3 + 1] = -2.0 + Math.random() * 7.0;
    bubblePos[i * 3 + 2] = Math.sin(ang) * rad - 1.5;
  }
  const bubbleGeom = new THREE.BufferGeometry();
  bubbleGeom.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbleMat = new THREE.PointsMaterial({
    color: 0x7dd3fc,
    map: glowTexture ?? null,
    size: glowTexture ? 0.22 : 0.09,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const bubbles = new THREE.Points(bubbleGeom, bubbleMat);
  waterCausticGroup.add(bubbles);
  disposables.push(bubbleGeom, bubbleMat);
  waterCausticGroup.visible = false;

  // -------------------------------------------------------------------------
  // D. Dark Dramatic Alert Backdrop (Scene 4)
  // Double concentric precision halo & luminous floor ring (green / orange / red)
  // -------------------------------------------------------------------------
  const alertBackdropGroup = new THREE.Group();
  const alertHaloGeom = new THREE.TorusGeometry(3.45, 0.048, 16, 96);
  const alertHaloMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const alertHalo = new THREE.Mesh(alertHaloGeom, alertHaloMat);
  alertHalo.position.set(0.15, 0.65, -3.2);
  alertBackdropGroup.add(alertHalo);

  const alertInnerHaloGeom = new THREE.TorusGeometry(2.75, 0.018, 12, 84);
  const alertInnerHaloMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const alertInnerHalo = new THREE.Mesh(alertInnerHaloGeom, alertInnerHaloMat);
  alertInnerHalo.position.set(0.15, 0.65, -3.1);
  alertBackdropGroup.add(alertInnerHalo);

  const alertFloorRingGeom = new THREE.TorusGeometry(2.55, 0.028, 12, 84);
  alertFloorRingGeom.rotateX(Math.PI / 2);
  const alertFloorRingMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const alertFloorRing = new THREE.Mesh(alertFloorRingGeom, alertFloorRingMat);
  alertFloorRing.position.set(0, -2.17, -0.05);
  alertBackdropGroup.add(alertFloorRing);
  disposables.push(
    alertHaloGeom,
    alertHaloMat,
    alertInnerHaloGeom,
    alertInnerHaloMat,
    alertFloorRingGeom,
    alertFloorRingMat
  );
  alertBackdropGroup.visible = false;

  const update = (
    elapsed: number,
    sceneId: string,
    alertLevel: 'normal' | 'alert' | 'danger',
    arduinoIdx: number
  ) => {
    circuitGroup.visible = sceneId === 'explore' || sceneId === 'exploded';
    arduinoGroup.visible = sceneId === 'wiring' || sceneId === 'arduino';
    waterCausticGroup.visible = sceneId === 'simulation' || sceneId === 'conclusion';
    alertBackdropGroup.visible = sceneId === 'alerts';

    if (circuitGroup.visible) {
      circuitTex.offset.y = (elapsed * 0.025) % 1;
      circuitNodes.rotation.y = elapsed * 0.04;
      nodeMat.opacity = 0.42 + 0.22 * Math.sin(elapsed * 1.6);
    }

    if (arduinoGroup.visible) {
      codeTex.offset.y = -(elapsed * 0.04) % 1;
      const accentHex =
        arduinoIdx === 2 ? 0xf04444 : arduinoIdx === 1 ? 0xff9d42 : 0x38d9ff;
      dataLines.forEach((bar, i) => {
        bar.position.x = Math.sin(elapsed * 0.8 + i * 1.1) * 1.8;
        const m = bar.material as THREE.MeshBasicMaterial;
        m.color.setHex(accentHex);
        m.opacity = 0.16 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 - i * 0.7));
      });
    }

    if (waterCausticGroup.visible) {
      causticRings.forEach((ring, i) => {
        const sc = 0.94 + 0.09 * Math.sin(elapsed * 1.15 - i * 0.85);
        ring.scale.set(sc, 1, sc);
        const m = ring.material as THREE.MeshBasicMaterial;
        m.opacity = (sceneId === 'conclusion' ? 0.18 : 0.26) - i * 0.035;
      });
      const bAttr = bubbleGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < bubbleCount; i++) {
        let by = bAttr.getY(i) + 0.008 + (i % 3) * 0.004;
        if (by > 4.6) by = -2.0;
        bAttr.setY(i, by);
      }
      bAttr.needsUpdate = true;
    }

    if (alertBackdropGroup.visible) {
      const hex =
        alertLevel === 'danger'
          ? 0xf04444
          : alertLevel === 'alert'
          ? 0xff9d42
          : 0x22c55e;
      const pulse = alertLevel === 'danger' ? Math.sin(elapsed * 7.5) * 0.28 : Math.sin(elapsed * 2.0) * 0.12;
      alertHaloMat.color.setHex(hex);
      alertHaloMat.opacity = 0.36 + pulse;
      const sc = 1 + (alertLevel === 'danger' ? 0.06 * Math.sin(elapsed * 5.0) : 0.02 * Math.sin(elapsed * 1.8));
      alertHalo.scale.set(sc, sc, 1);
      alertInnerHaloMat.color.setHex(hex);
      alertInnerHaloMat.opacity = 0.18 + pulse * 0.65;
      alertInnerHalo.scale.set(1.04 - (sc - 1) * 0.7, 1.04 - (sc - 1) * 0.7, 1);
      alertFloorRingMat.color.setHex(hex);
      alertFloorRingMat.opacity = 0.52 + pulse * 0.85;
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    circuitGroup,
    arduinoGroup,
    waterCausticGroup,
    alertBackdropGroup,
    update,
    dispose,
  };
}
