import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltAlbedo: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  concreteAlbedo: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Asphalt Albedo (sRGB) + Roughness (Linear)
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 512;
  asphaltCanvas.height = 512;
  const actx = asphaltCanvas.getContext('2d')!;
  actx.fillStyle = '#2d3138';
  actx.fillRect(0, 0, 512, 512);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#d8d8d8';
  rctx.fillRect(0, 0, 512, 512);

  // Deterministic pseudo-random aggregate speckle for crisp road grain
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 6500; i++) {
    const x = Math.floor(rand() * 512);
    const y = Math.floor(rand() * 512);
    const size = rand() > 0.85 ? 2 : 1;
    const tone = Math.floor(34 + rand() * 34);
    actx.fillStyle = `rgb(${tone}, ${tone + 2}, ${tone + 6})`;
    actx.fillRect(x, y, size, size);

    const rTone = Math.floor(175 + rand() * 70);
    rctx.fillStyle = `rgb(${rTone}, ${rTone}, ${rTone})`;
    rctx.fillRect(x, y, size, size);
  }

  // Painted white dashed Indian lane markings
  actx.fillStyle = 'rgba(241, 245, 249, 0.86)';
  actx.fillRect(248, 28, 16, 170);
  actx.fillRect(248, 290, 16, 170);

  const asphaltAlbedo = new THREE.CanvasTexture(asphaltCanvas);
  asphaltAlbedo.colorSpace = THREE.SRGBColorSpace;
  asphaltAlbedo.wrapS = THREE.RepeatWrapping;
  asphaltAlbedo.wrapT = THREE.RepeatWrapping;
  asphaltAlbedo.repeat.set(3, 3);
  asphaltAlbedo.anisotropy = maxAnisotropy;

  const asphaltRoughness = new THREE.CanvasTexture(roughCanvas);
  asphaltRoughness.colorSpace = THREE.NoColorSpace;
  asphaltRoughness.wrapS = THREE.RepeatWrapping;
  asphaltRoughness.wrapT = THREE.RepeatWrapping;
  asphaltRoughness.repeat.set(3, 3);
  asphaltRoughness.anisotropy = maxAnisotropy;

  // 2. Concrete Footpath Tiles (sRGB)
  const concCanvas = document.createElement('canvas');
  concCanvas.width = 512;
  concCanvas.height = 512;
  const cctx = concCanvas.getContext('2d')!;
  cctx.fillStyle = '#9ca3af';
  cctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 3200; i++) {
    const x = Math.floor(rand() * 512);
    const y = Math.floor(rand() * 512);
    const v = Math.floor(135 + rand() * 38);
    cctx.fillStyle = `rgb(${v}, ${v}, ${v - 2})`;
    cctx.fillRect(x, y, 2, 2);
  }
  cctx.strokeStyle = 'rgba(55, 65, 81, 0.45)';
  cctx.lineWidth = 4;
  for (let g = 0; g <= 512; g += 128) {
    cctx.beginPath();
    cctx.moveTo(g, 0);
    cctx.lineTo(g, 512);
    cctx.stroke();
    cctx.beginPath();
    cctx.moveTo(0, g);
    cctx.lineTo(512, g);
    cctx.stroke();
  }

  const concreteAlbedo = new THREE.CanvasTexture(concCanvas);
  concreteAlbedo.colorSpace = THREE.SRGBColorSpace;
  concreteAlbedo.wrapS = THREE.RepeatWrapping;
  concreteAlbedo.wrapT = THREE.RepeatWrapping;
  concreteAlbedo.repeat.set(2, 4);
  concreteAlbedo.anisotropy = maxAnisotropy;

  // 3. Yellow/Black Indian Civic Kerb & Hazard Warning Stripe (sRGB)
  const stripeCanvas = document.createElement('canvas');
  stripeCanvas.width = 256;
  stripeCanvas.height = 256;
  const sctx = stripeCanvas.getContext('2d')!;
  sctx.fillStyle = '#eab308';
  sctx.fillRect(0, 0, 256, 256);
  sctx.fillStyle = '#18181b';
  for (let i = -256; i < 512; i += 64) {
    sctx.beginPath();
    sctx.moveTo(i, 0);
    sctx.lineTo(i + 32, 0);
    sctx.lineTo(i - 96, 256);
    sctx.lineTo(i - 128, 256);
    sctx.closePath();
    sctx.fill();
  }

  const hazardStripe = new THREE.CanvasTexture(stripeCanvas);
  hazardStripe.colorSpace = THREE.SRGBColorSpace;
  hazardStripe.wrapS = THREE.RepeatWrapping;
  hazardStripe.wrapT = THREE.RepeatWrapping;
  hazardStripe.repeat.set(4, 1);
  hazardStripe.anisotropy = maxAnisotropy;

  // 4. Soft Radial Contact Shadow Plane
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shctx = shadowCanvas.getContext('2d')!;
  const grad = shctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.28)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shctx.fillStyle = grad;
  shctx.fillRect(0, 0, 256, 256);

  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  return {
    asphaltAlbedo,
    asphaltRoughness,
    concreteAlbedo,
    hazardStripe,
    contactShadow,
    dispose: () => {
      asphaltAlbedo.dispose();
      asphaltRoughness.dispose();
      concreteAlbedo.dispose();
      hazardStripe.dispose();
      contactShadow.dispose();
    },
  };
}
