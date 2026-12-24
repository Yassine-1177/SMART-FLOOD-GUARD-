import * as THREE from 'three';

/**
 * Generates high-resolution brushed anodized aluminum bump/roughness texture.
 */
export function createBrushedMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal brushed streaks
  for (let i = 0; i < 2400; i++) {
    const y = Math.random() * height;
    const x = Math.random() * width;
    const len = 30 + Math.random() * 140;
    const shade = 112 + Math.floor(Math.random() * 34);
    ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    ctx.lineWidth = 0.6 + Math.random() * 0.9;
    ctx.globalAlpha = 0.25 + Math.random() * 0.35;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  // Linear space for bump/roughness maps
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

/**
 * Generates crisp pearl-white micro-matte grain for the enclosure shell.
 */
export function createPearlShellBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);

  for (let i = 0; i < imgData.data.length; i += 4) {
    const n = 122 + Math.floor(Math.random() * 14);
    imgData.data[i] = n;
    imgData.data[i + 1] = n;
    imgData.data[i + 2] = n;
    imgData.data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

/**
 * Smooth circular radial bokeh sprite texture so PointsMaterials never render as blocky squares.
 */
export function createSoftGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(218, 244, 255, 0.85)');
  grad.addColorStop(0.62, 'rgba(72, 169, 255, 0.25)');
  grad.addColorStop(1, 'rgba(0, 207, 232, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates procedural architectural night-city glass curtain wall facade texture
 * with realistic mullions, recessed office floors, and warm/cool interior lighting.
 */
export function createSkyscraperFacadeTexture(
  variant: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = 256;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep stormy navy architectural glass & concrete curtain wall
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#071526');
  bg.addColorStop(0.55, '#0b1e35');
  bg.addColorStop(1, '#040d18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle vertical structural pilasters
  ctx.fillStyle = 'rgba(16, 43, 70, 0.45)';
  for (let x = 0; x < width; x += 64) {
    ctx.fillRect(x, 0, 5, height);
  }

  // Deterministic pseudo-random helper keyed by variant so buildings look distinct
  let seed = 1337 + variant * 911;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cols = 8;
  const rows = 20;
  const padX = 12;
  const padY = 18;
  const cellW = (width - padX * 2) / cols;
  const cellH = (height - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    // Structural spandrel slab band between floors
    const sy = padY + r * cellH;
    ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
    ctx.fillRect(0, sy - 2, width, 4);

    const floorLitBias = rand() < 0.35 ? 0.52 : 0.16;
    for (let c = 0; c < cols; c++) {
      const wx = padX + c * cellW + 2.5;
      const wy = sy + 3.5;
      const ww = cellW - 5;
      const wh = cellH - 8;

      const litRoll = rand();
      if (litRoll < floorLitBias) {
        const isWarm = rand() < 0.22;
        const intensity = 0.22 + rand() * 0.46;
        if (isWarm) {
          ctx.fillStyle = `rgba(255, 194, 128, ${(intensity * 0.72).toFixed(2)})`;
        } else {
          ctx.fillStyle = `rgba(116, 205, 255, ${(intensity * 0.58).toFixed(2)})`;
        }
        ctx.fillRect(wx, wy, ww, wh);
        // Subtle interior ceiling reflection strip
        ctx.fillStyle = isWarm
          ? `rgba(255, 232, 196, ${(intensity * 0.35).toFixed(2)})`
          : `rgba(234, 245, 255, ${(intensity * 0.28).toFixed(2)})`;
        ctx.fillRect(wx, wy, ww, Math.max(1.5, wh * 0.28));
      } else {
        // Dark reflective wet storm glass pane
        ctx.fillStyle = 'rgba(18, 46, 76, 0.28)';
        ctx.fillRect(wx, wy, ww, wh);
      }
    }
  }

  // Subtle ambient moisture/rain reflection sheen sweeping across upper facade
  const sheen = ctx.createLinearGradient(0, 0, width, height * 0.8);
  sheen.addColorStop(0, 'rgba(72, 169, 255, 0.10)');
  sheen.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  sheen.addColorStop(1, 'rgba(0, 207, 232, 0.08)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  return texture;
}

/**
 * Generates the authentic serpentine/interdigitated water-sensor PCB texture
 * matching Worksheet 1 (Fig 2, part 6) closely while keeping crisp studio clarity.
 */
export function createWaterSensorTexture(
  levelIndex: 0 | 1 | 2,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = 256;
  const height = 384;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Dark satin slate substrate for crisp metallic trace contrast
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#1e293b');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle recessed metallic border
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Top silkscreen header bars (sensor pads)
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  const labels = ['NIVEAU 1', 'NIVEAU 2', 'NIVEAU 3'];
  ctx.fillText(labels[levelIndex], width / 2, 42);

  // 3 tiny top solder pads
  const padX = [width * 0.28, width * 0.5, width * 0.72];
  padX.forEach((px) => {
    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.arc(px, 68, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(px, 68, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Interdigitated comb / wavy traces matching the handwritten drawing of part 6
  const traceTop = 104;
  const traceBottom = height - 28;
  const numTeeth = 9;
  const step = (traceBottom - traceTop) / (numTeeth * 2 - 1);

  // Bright silver/tin metallic comb traces
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;

  // Left bus bar
  ctx.strokeStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(40, traceTop - 8);
  ctx.lineTo(40, traceBottom + 4);
  ctx.stroke();

  // Right bus bar
  ctx.strokeStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(width - 40, traceTop - 8);
  ctx.lineTo(width - 40, traceBottom + 4);
  ctx.stroke();

  // Alternating horizontal fingers (exact interdigitated water sensor look)
  for (let i = 0; i < numTeeth; i++) {
    const yLeft = traceTop + i * step * 2;
    const yRight = yLeft + step;

    ctx.strokeStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(40, yLeft);
    ctx.lineTo(width - 66, yLeft);
    ctx.stroke();

    if (yRight <= traceBottom + 2) {
      ctx.strokeStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(width - 40, yRight);
      ctx.lineTo(66, yRight);
      ctx.stroke();
    }
  }

  // Glossy specular highlight sweep across substrate
  const sheen = ctx.createLinearGradient(0, 0, width, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.08)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  return texture;
}

/**
 * Generates subtle soft contact shadow texture grounded beneath the assembly.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.06,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(2, 10, 22, 0.72)');
  grad.addColorStop(0.45, 'rgba(2, 10, 22, 0.34)');
  grad.addColorStop(1, 'rgba(2, 10, 22, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Deep midnight-ocean architectural studio floor with delicate cyan precision grid.
 */
export function createStudioFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich midnight navy slate substrate matching exhibition palette
  ctx.fillStyle = '#091b2e';
  ctx.fillRect(0, 0, size, size);

  // Delicate architectural grid hairlines for crisp spatial depth
  ctx.strokeStyle = 'rgba(72, 169, 255, 0.14)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let x = 0; x <= size; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  for (let y = 0; y <= size; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  // Tiny precision crosshairs at major intersections
  ctx.strokeStyle = 'rgba(0, 207, 232, 0.28)';
  ctx.lineWidth = 1.2;
  for (let x = 0; x <= size; x += 256) {
    for (let y = 0; y <= size; y += 256) {
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x, y + 6);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(16, 16);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  return texture;
}
