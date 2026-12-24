import * as THREE from 'three';

export interface CinematicRibbonRig {
  group: THREE.Group;
  update: (elapsed: number, visibility: number, mode: 'intro' | 'conclusion') => void;
  dispose: () => void;
}

/**
 * Builds a sculptural volumetric 3D undulating light-blue ribbon matching the reference
 * video opening (00:00-00:04) and closing (00:19-00:20):
 * a broad, smooth, sweeping diagonal sky-blue silk band with deep underside shading,
 * a secondary counter-wave ribbon, and delicate drifting micro-motes.
 */
export function createCinematicRibbon(sparkTexture?: THREE.Texture): CinematicRibbonRig {
  const group = new THREE.Group();
  group.name = 'CinematicWavyRibbon';

  const disposables: Array<{ dispose: () => void }> = [];

  const createBandGeometry = (
    uSegs: number,
    vSegs: number,
    width: number,
    curvePts: THREE.Vector3[],
    twistTurns: number,
    phaseOffset: number,
    archDepth: number
  ) => {
    const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.55);
    const vertCount = (uSegs + 1) * (vSegs + 1);
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];

    // Official exhibition palette: deep ocean shadow -> ice blue -> electric cyan -> luminous crest
    const cShadow = new THREE.Color(0x071525);
    const cMid = new THREE.Color(0x102b46);
    const cSky = new THREE.Color(0x00cfe8);
    const cCrest = new THREE.Color(0x48a9ff);
    const cHighlight = new THREE.Color(0xeaf5ff);
    const cTmp = new THREE.Color();

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        const idx = i * (vSegs + 1) + j;
        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = v;

        // Smooth sculptural lighting band across width matching the thick folded video ribbon
        if (v < 0.24) {
          cTmp.copy(cShadow).lerp(cMid, v / 0.24);
        } else if (v < 0.58) {
          cTmp.copy(cMid).lerp(cSky, (v - 0.24) / 0.34);
        } else if (v < 0.84) {
          cTmp.copy(cSky).lerp(cCrest, (v - 0.58) / 0.26);
        } else {
          cTmp.copy(cCrest).lerp(cHighlight, (v - 0.84) / 0.16);
        }
        const centerGlow = Math.sin(u * Math.PI) * 0.1;
        cTmp.offsetHSL(0, 0, centerGlow * 0.25);

        colors[idx * 3] = cTmp.r;
        colors[idx * 3 + 1] = cTmp.g;
        colors[idx * 3 + 2] = cTmp.b;
      }
    }

    for (let i = 0; i < uSegs; i++) {
      for (let j = 0; j < vSegs; j++) {
        const a = i * (vSegs + 1) + j;
        const b = (i + 1) * (vSegs + 1) + j;
        const c = (i + 1) * (vSegs + 1) + (j + 1);
        const d = i * (vSegs + 1) + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    disposables.push(geom);

    const pScratch = new THREE.Vector3();
    const tScratch = new THREE.Vector3();
    const nScratch = new THREE.Vector3();
    const bScratch = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    const baseHalfW = new Float32Array(uSegs + 1);
    const sampledPts: THREE.Vector3[] = [];
    const sampledTans: THREE.Vector3[] = [];
    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const taper = Math.sin(u * Math.PI);
      // Broader architectural silk band framing smoothly around the hero product
      baseHalfW[i] = (width * (0.48 + 0.52 * Math.pow(taper, 0.6))) / 2;
      sampledPts.push(curve.getPoint(u));
      sampledTans.push(curve.getTangent(u).normalize());
    }

    const deform = (time: number, sweepShift: number) => {
      const posAttr = geom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= uSegs; i++) {
        const u = i / uSegs;
        pScratch.copy(sampledPts[i]);
        tScratch.copy(sampledTans[i]);

        // Smooth rolling S-wave motion (weighty & calm like reference video)
        const wave1 = Math.sin(u * Math.PI * 2.1 - time * 0.78 + phaseOffset);
        const wave2 = Math.cos(u * Math.PI * 1.45 + time * 0.58 + phaseOffset * 0.5);
        pScratch.y += wave1 * 0.42 + Math.sin(u * Math.PI * 1.05 - time * 0.3) * 0.18;
        // Keep central sweep strictly behind z=-2.2 so ribbon never clips hero faceplate
        pScratch.z += wave2 * 0.42;
        pScratch.x += sweepShift;

        nScratch.crossVectors(tScratch, up);
        if (nScratch.lengthSq() < 0.001) nScratch.set(0, 0, 1);
        nScratch.normalize();
        bScratch.crossVectors(nScratch, tScratch).normalize();

        const twistAngle =
          u * Math.PI * 1.65 * twistTurns + Math.sin(time * 0.45 + u * 3.1 + phaseOffset) * 0.3;
        const cosT = Math.cos(twistAngle);
        const sinT = Math.sin(twistAngle);
        const halfW = baseHalfW[i];

        for (let j = 0; j <= vSegs; j++) {
          const s = (j / vSegs - 0.5) * 2;
          const ridge = (1 - s * s) * archDepth;
          const offA = s * halfW;
          const vx =
            pScratch.x +
            (nScratch.x * cosT + bScratch.x * sinT) * offA +
            (-nScratch.x * sinT + bScratch.x * cosT) * ridge;
          const vy =
            pScratch.y +
            (nScratch.y * cosT + bScratch.y * sinT) * offA +
            (-nScratch.y * sinT + bScratch.y * cosT) * ridge;
          const vz =
            pScratch.z +
            (nScratch.z * cosT + bScratch.z * sinT) * offA +
            (-nScratch.z * sinT + bScratch.z * cosT) * ridge;

          posAttr.setXYZ(i * (vSegs + 1) + j, vx, vy, vz);
        }
      }
      posAttr.needsUpdate = true;
      geom.computeVertexNormals();
    };

    return { geom, deform };
  };

  // Hero sculptural wave ribbon sweeps gracefully BEHIND the Smart Flood Guard device
  const mainCurvePts = [
    new THREE.Vector3(-15.2, -1.6, -1.4),
    new THREE.Vector3(-8.4, 0.2, -3.1),
    new THREE.Vector3(-1.8, 1.45, -4.4),
    new THREE.Vector3(4.2, -0.35, -3.6),
    new THREE.Vector3(9.8, 1.8, -2.5),
    new THREE.Vector3(15.6, 0.85, -1.2),
  ];

  // Secondary counter-sweeping ribbon strand behind hero depth layer
  const echoCurvePts = [
    new THREE.Vector3(-14.0, 2.15, -4.8),
    new THREE.Vector3(-6.8, -0.4, -3.9),
    new THREE.Vector3(0.2, 0.9, -5.2),
    new THREE.Vector3(7.0, 2.25, -4.2),
    new THREE.Vector3(14.2, -0.35, -2.8),
  ];

  const mainBand = createBandGeometry(96, 14, 2.1, mainCurvePts, 0.42, 0.0, 0.36);
  const echoBand = createBandGeometry(76, 10, 0.98, echoCurvePts, -0.38, 1.9, 0.22);

  const mainMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.22,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    emissive: new THREE.Color(0x0088b8),
    emissiveIntensity: 0.26,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });

  const echoMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.2,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
    emissive: new THREE.Color(0x00cfe8),
    emissiveIntensity: 0.28,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  disposables.push(mainMat, echoMat);

  const mainMesh = new THREE.Mesh(mainBand.geom, mainMat);
  mainMesh.renderOrder = 1;
  const echoMesh = new THREE.Mesh(echoBand.geom, echoMat);
  echoMesh.renderOrder = 0;

  group.add(echoMesh);
  group.add(mainMesh);

  // Soft circular luminous bokeh micro-motes traveling behind along the wave
  const sparkCount = 96;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkBase = new Float32Array(sparkCount * 3);
  const sparkPhase = new Float32Array(sparkCount);
  const mainCurveForSparks = new THREE.CatmullRomCurve3(mainCurvePts);
  const tmpPt = new THREE.Vector3();
  for (let i = 0; i < sparkCount; i++) {
    const t = i / sparkCount;
    mainCurveForSparks.getPoint(t, tmpPt);
    sparkBase[i * 3] = tmpPt.x + (Math.random() - 0.5) * 2.6;
    sparkBase[i * 3 + 1] = tmpPt.y + (Math.random() - 0.5) * 2.2;
    sparkBase[i * 3 + 2] = tmpPt.z + (Math.random() - 0.5) * 1.8;
    sparkPhase[i] = Math.random() * Math.PI * 2;
    sparkPos[i * 3] = sparkBase[i * 3];
    sparkPos[i * 3 + 1] = sparkBase[i * 3 + 1];
    sparkPos[i * 3 + 2] = sparkBase[i * 3 + 2];
  }
  const sparkGeom = new THREE.BufferGeometry();
  sparkGeom.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: 0x9de8ff,
    map: sparkTexture ?? null,
    size: sparkTexture ? 0.24 : 0.08,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(sparkGeom, sparkMat);
  group.add(sparks);
  disposables.push(sparkGeom, sparkMat);

  mainBand.deform(0, 0);
  echoBand.deform(0, 0);

  let lastUpdateTime = -1;

  const update = (
    elapsed: number,
    visibility: number,
    mode: 'intro' | 'conclusion'
  ) => {
    const vis = Math.max(0, Math.min(1, visibility));
    group.visible = vis > 0.015;
    if (!group.visible) return;

    // Gentle mirrored sweep between opening and closing arcs
    const direction = mode === 'conclusion' ? -1 : 1;
    const shiftMain = Math.sin(elapsed * 0.2) * 1.15 * direction;
    const shiftEcho = Math.cos(elapsed * 0.17) * 1.3 * direction;

    if (Math.abs(elapsed - lastUpdateTime) > 0.012) {
      lastUpdateTime = elapsed;
      mainBand.deform(elapsed * direction, shiftMain);
      echoBand.deform(elapsed * 0.85 * direction, shiftEcho);

      const sAttr = sparkGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) {
        const ph = sparkPhase[i];
        sAttr.setXYZ(
          i,
          sparkBase[i * 3] + Math.sin(elapsed * 0.55 + ph) * 0.35 + shiftMain * 0.45,
          sparkBase[i * 3 + 1] + Math.cos(elapsed * 0.82 + ph) * 0.28,
          sparkBase[i * 3 + 2] + Math.sin(elapsed * 0.68 + ph * 1.25) * 0.38
        );
      }
      sAttr.needsUpdate = true;
    }

    // Diagonal sweep angle echoing the video's iconic tilted composition
    group.rotation.y = mode === 'conclusion' ? 0.15 : -0.07;
    group.rotation.z = mode === 'conclusion' ? -0.14 : 0.11;
    group.position.y = mode === 'conclusion' ? 0.5 : -0.15;

    mainMat.opacity = 0.88 * vis;
    echoMat.opacity = 0.52 * vis;
    sparkMat.opacity = 0.64 * vis;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, dispose };
}
