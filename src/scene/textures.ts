import * as THREE from 'three';

export interface ProceduralTexturePack {
  plotGrassMap: THREE.CanvasTexture;
  plotGrassBump: THREE.CanvasTexture;
  reservedGrassMap: THREE.CanvasTexture;
  soldGrassMap: THREE.CanvasTexture;
  meadowGroundMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  paverMap: THREE.CanvasTexture;
  paverBump: THREE.CanvasTexture;
  stuccoMap: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  roofTileBump: THREE.CanvasTexture;
  woodSlatMap: THREE.CanvasTexture;
  poolWaterMap: THREE.CanvasTexture;
  courtMap: THREE.CanvasTexture;
  gateSignMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  lightPoolMap: THREE.CanvasTexture;
  flowerBedMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const all: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    all.push(t);
    return t;
  };

  // 1. Vibrant manicured lime-green plot grass (matching reference image)
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 512;
  grassCanvas.height = 512;
  const gCtx = grassCanvas.getContext('2d')!;
  const randG = seededRand(101);
  gCtx.fillStyle = '#5f942c';
  gCtx.fillRect(0, 0, 512, 512);
  // subtle lawn mowing bands
  for (let i = 0; i < 8; i++) {
    gCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,210,0.04)' : 'rgba(18,48,8,0.055)';
    gCtx.fillRect(0, i * 64, 512, 64);
  }
  // organic turf blades & grain
  for (let i = 0; i < 9000; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    const w = 1 + randG() * 2.5;
    const h = 1 + randG() * 2.5;
    const shade = randG();
    if (shade < 0.35) gCtx.fillStyle = 'rgba(76, 128, 30, 0.42)';
    else if (shade < 0.7) gCtx.fillStyle = 'rgba(124, 178, 56, 0.28)';
    else gCtx.fillStyle = 'rgba(62, 102, 22, 0.3)';
    gCtx.fillRect(x, y, w, h);
  }
  const plotGrassMap = track(configureTex(grassCanvas, true, maxAnisotropy, 1, 1));

  // Grass bump
  const grassBumpCanvas = document.createElement('canvas');
  grassBumpCanvas.width = 256;
  grassBumpCanvas.height = 256;
  const gbCtx = grassBumpCanvas.getContext('2d')!;
  const randGB = seededRand(102);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const v = 90 + Math.floor(randGB() * 90);
    gbCtx.fillStyle = `rgb(${v},${v},${v})`;
    gbCtx.fillRect(randGB() * 256, randGB() * 256, 2, 2);
  }
  const plotGrassBump = track(configureTex(grassBumpCanvas, false, maxAnisotropy, 2, 2));

  // 2. Reserved / amenity lavender plot tint (matching plots 89, 69 in photo)
  const resCanvas = document.createElement('canvas');
  resCanvas.width = 256;
  resCanvas.height = 256;
  const rCtx = resCanvas.getContext('2d')!;
  const randR = seededRand(109);
  rCtx.fillStyle = '#8b84c8';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    rCtx.fillStyle = randR() > 0.5 ? 'rgba(175,168,232,0.22)' : 'rgba(92,86,154,0.26)';
    rCtx.fillRect(randR() * 256, randR() * 256, 2, 2);
  }
  const reservedGrassMap = track(configureTex(resCanvas, true, maxAnisotropy, 1, 1));

  // 2b. Sold plot crimson-red turf tint (rich architectural red, clearly marked as sold)
  const soldCanvas = document.createElement('canvas');
  soldCanvas.width = 256;
  soldCanvas.height = 256;
  const sdCtx = soldCanvas.getContext('2d')!;
  const randSD = seededRand(114);
  sdCtx.fillStyle = '#b22d26';
  sdCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    sdCtx.fillStyle = i % 2 === 0 ? 'rgba(255,190,180,0.05)' : 'rgba(72,10,8,0.08)';
    sdCtx.fillRect(0, i * 32, 256, 32);
  }
  for (let i = 0; i < 3600; i++) {
    const t = randSD();
    sdCtx.fillStyle = t < 0.45 ? 'rgba(202,68,60,0.32)' : 'rgba(124,22,18,0.36)';
    sdCtx.fillRect(randSD() * 256, randSD() * 256, 2, 2);
  }
  const soldGrassMap = track(configureTex(soldCanvas, true, maxAnisotropy, 1, 1));

  // 3. Outer lush meadow terrain (richer natural olive/forest green with soft variation)
  const meadowCanvas = document.createElement('canvas');
  meadowCanvas.width = 512;
  meadowCanvas.height = 512;
  const mCtx = meadowCanvas.getContext('2d')!;
  const randM = seededRand(202);
  mCtx.fillStyle = '#416326';
  mCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 180; i++) {
    const x = randM() * 512;
    const y = randM() * 512;
    const r = 18 + randM() * 48;
    const grad = mCtx.createRadialGradient(x, y, 2, x, y, r);
    const warm = randM() > 0.45;
    grad.addColorStop(0, warm ? 'rgba(92, 122, 50, 0.28)' : 'rgba(38, 66, 24, 0.3)');
    grad.addColorStop(1, 'rgba(65, 99, 38, 0)');
    mCtx.fillStyle = grad;
    mCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5500; i++) {
    const c = randM();
    mCtx.fillStyle = c < 0.5 ? 'rgba(50, 82, 28, 0.34)' : 'rgba(102, 132, 54, 0.24)';
    mCtx.fillRect(randM() * 512, randM() * 512, 2, 2);
  }
  const meadowGroundMap = track(configureTex(meadowCanvas, true, maxAnisotropy, 14, 14));

  // 4. Dark slate asphalt road with aggregate grain
  const aspCanvas = document.createElement('canvas');
  aspCanvas.width = 512;
  aspCanvas.height = 512;
  const aCtx = aspCanvas.getContext('2d')!;
  const randA = seededRand(303);
  aCtx.fillStyle = '#2a3038';
  aCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const v = 30 + Math.floor(randA() * 38);
    aCtx.fillStyle = `rgba(${v},${v + 2},${v + 7},0.48)`;
    aCtx.fillRect(randA() * 512, randA() * 512, 1.8, 1.8);
  }
  // subtle tire track sheen
  aCtx.fillStyle = 'rgba(12,16,20,0.16)';
  aCtx.fillRect(92, 0, 68, 512);
  aCtx.fillRect(352, 0, 68, 512);
  const asphaltMap = track(configureTex(aspCanvas, true, maxAnisotropy, 1, 6));

  const aspBumpCanvas = document.createElement('canvas');
  aspBumpCanvas.width = 256;
  aspBumpCanvas.height = 256;
  const abCtx = aspBumpCanvas.getContext('2d')!;
  const randAB = seededRand(304);
  abCtx.fillStyle = '#808080';
  abCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8000; i++) {
    const v = 80 + Math.floor(randAB() * 96);
    abCtx.fillStyle = `rgb(${v},${v},${v})`;
    abCtx.fillRect(randAB() * 256, randAB() * 256, 1.5, 1.5);
  }
  const asphaltBump = track(configureTex(aspBumpCanvas, false, maxAnisotropy, 2, 12));

  // 5. Terracotta red-brown interlocking sidewalk pavers (prominent in photo!)
  const pavCanvas = document.createElement('canvas');
  pavCanvas.width = 256;
  pavCanvas.height = 256;
  const pCtx = pavCanvas.getContext('2d')!;
  const randP = seededRand(404);
  pCtx.fillStyle = '#75483b';
  pCtx.fillRect(0, 0, 256, 256);
  const bw = 32;
  const bh = 16;
  for (let row = 0; row < 16; row++) {
    const offset = row % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col < 9; col++) {
      const r = 138 + Math.floor((randP() - 0.5) * 26);
      const g = 78 + Math.floor((randP() - 0.5) * 16);
      const b = 62 + Math.floor((randP() - 0.5) * 14);
      pCtx.fillStyle = `rgb(${r},${g},${b})`;
      pCtx.fillRect(col * bw + offset + 1, row * bh + 1, bw - 2, bh - 2);
    }
  }
  const paverMap = track(configureTex(pavCanvas, true, maxAnisotropy, 1, 1));

  const pavBumpCanvas = document.createElement('canvas');
  pavBumpCanvas.width = 256;
  pavBumpCanvas.height = 256;
  const pbCtx = pavBumpCanvas.getContext('2d')!;
  pbCtx.fillStyle = '#404040';
  pbCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    const offset = row % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col < 9; col++) {
      pbCtx.fillStyle = '#c8c8c8';
      pbCtx.fillRect(col * bw + offset + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  const paverBump = track(configureTex(pavBumpCanvas, false, maxAnisotropy, 1, 1));

  // 6. Clean white architectural stucco wall texture with expansion joints
  const stCanvas = document.createElement('canvas');
  stCanvas.width = 512;
  stCanvas.height = 128;
  const sCtx = stCanvas.getContext('2d')!;
  const randS = seededRand(505);
  sCtx.fillStyle = '#f2f1ec';
  sCtx.fillRect(0, 0, 512, 128);
  // subtle vertical weathering near base
  const wGrad = sCtx.createLinearGradient(0, 0, 0, 128);
  wGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  wGrad.addColorStop(0.82, 'rgba(220,218,208,0.0)');
  wGrad.addColorStop(1, 'rgba(130,136,118,0.22)');
  sCtx.fillStyle = wGrad;
  sCtx.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 3000; i++) {
    const v = 225 + Math.floor(randS() * 26);
    sCtx.fillStyle = `rgba(${v},${v},${v - 4},0.25)`;
    sCtx.fillRect(randS() * 512, randS() * 128, 2, 2);
  }
  // crisp expansion seam lines
  sCtx.fillStyle = 'rgba(155,155,148,0.35)';
  for (let x = 0; x < 512; x += 64) {
    sCtx.fillRect(x, 0, 2, 128);
  }
  const stuccoMap = track(configureTex(stCanvas, true, maxAnisotropy, 6, 1));

  // 7. Clubhouse terracotta hipped roof tile texture
  const rfCanvas = document.createElement('canvas');
  rfCanvas.width = 256;
  rfCanvas.height = 256;
  const rfCtx = rfCanvas.getContext('2d')!;
  const randRF = seededRand(606);
  rfCtx.fillStyle = '#8a3c2a';
  rfCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      const r = 138 + Math.floor((randRF() - 0.5) * 28);
      const g = 60 + Math.floor((randRF() - 0.5) * 16);
      const b = 42 + Math.floor((randRF() - 0.5) * 14);
      rfCtx.fillStyle = `rgb(${r},${g},${b})`;
      rfCtx.fillRect(x, y, 14, 15);
      rfCtx.fillStyle = 'rgba(48,14,8,0.34)';
      rfCtx.fillRect(x, y + 13, 16, 3);
      rfCtx.fillStyle = 'rgba(255,210,175,0.16)';
      rfCtx.fillRect(x + 2, y + 2, 4, 10);
    }
  }
  const roofTileMap = track(configureTex(rfCanvas, true, maxAnisotropy, 4, 3));

  const rfBumpCanvas = document.createElement('canvas');
  rfBumpCanvas.width = 256;
  rfBumpCanvas.height = 256;
  const rfbCtx = rfBumpCanvas.getContext('2d')!;
  rfbCtx.fillStyle = '#505050';
  rfbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      rfbCtx.fillStyle = '#d8d8d8';
      rfbCtx.fillRect(x + 2, y + 1, 12, 12);
    }
  }
  const roofTileBump = track(configureTex(rfBumpCanvas, false, maxAnisotropy, 4, 3));

  // 8. Vertical wood slat texture for entrance gate pillar accents
  const wdCanvas = document.createElement('canvas');
  wdCanvas.width = 256;
  wdCanvas.height = 256;
  const wdCtx = wdCanvas.getContext('2d')!;
  const randW = seededRand(707);
  wdCtx.fillStyle = '#402618';
  wdCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const shade = 128 + Math.floor((randW() - 0.5) * 28);
    wdCtx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.56)}, ${Math.floor(shade * 0.32)})`;
    wdCtx.fillRect(x + 2, 0, 12, 256);
    wdCtx.fillStyle = 'rgba(255,220,180,0.12)';
    wdCtx.fillRect(x + 3, 0, 2, 256);
  }
  const woodSlatMap = track(configureTex(wdCanvas, true, maxAnisotropy, 1, 1));

  // 9. Swimming pool mosaic water texture
  const plCanvas = document.createElement('canvas');
  plCanvas.width = 256;
  plCanvas.height = 256;
  const plCtx = plCanvas.getContext('2d')!;
  const randPL = seededRand(808);
  plCtx.fillStyle = '#2da8d8';
  plCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      const bright = randPL() > 0.6;
      plCtx.fillStyle = bright ? '#56c4ea' : '#2597c7';
      plCtx.fillRect(x + 1, y + 1, 14, 14);
    }
  }
  // subtle caustic shimmer rings
  for (let i = 0; i < 24; i++) {
    plCtx.strokeStyle = 'rgba(255,255,255,0.22)';
    plCtx.lineWidth = 2;
    plCtx.beginPath();
    plCtx.arc(randPL() * 256, randPL() * 256, 8 + randPL() * 18, 0, Math.PI * 2);
    plCtx.stroke();
  }
  const poolWaterMap = track(configureTex(plCanvas, true, maxAnisotropy, 2, 1));

  // 10. Outdoor multi-sport court markings
  const ctCanvas = document.createElement('canvas');
  ctCanvas.width = 256;
  ctCanvas.height = 512;
  const ctCtx = ctCanvas.getContext('2d')!;
  ctCtx.fillStyle = '#3f6d82';
  ctCtx.fillRect(0, 0, 256, 512);
  ctCtx.fillStyle = '#4c806a';
  ctCtx.fillRect(22, 26, 212, 460);
  ctCtx.strokeStyle = '#f8fafc';
  ctCtx.lineWidth = 5;
  ctCtx.strokeRect(22, 26, 212, 460);
  ctCtx.beginPath();
  ctCtx.moveTo(22, 256);
  ctCtx.lineTo(234, 256);
  ctCtx.stroke();
  ctCtx.strokeRect(66, 26, 124, 145);
  ctCtx.strokeRect(66, 341, 124, 145);
  ctCtx.beginPath();
  ctCtx.arc(128, 256, 36, 0, Math.PI * 2);
  ctCtx.stroke();
  const courtMap = track(configureTex(ctCanvas, true, maxAnisotropy, 1, 1));
  courtMap.wrapS = THREE.ClampToEdgeWrapping;
  courtMap.wrapT = THREE.ClampToEdgeWrapping;

  // 11. Entrance Gate fascia nameplate
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 192;
  const sgCtx = signCanvas.getContext('2d')!;
  sgCtx.fillStyle = '#363231';
  sgCtx.fillRect(0, 0, 1024, 192);
  sgCtx.strokeStyle = '#c8a96e';
  sgCtx.lineWidth = 4;
  sgCtx.strokeRect(22, 22, 980, 148);
  sgCtx.fillStyle = '#f6f2e8';
  sgCtx.font = '600 62px "Plus Jakarta Sans", system-ui, sans-serif';
  sgCtx.textAlign = 'center';
  sgCtx.textBaseline = 'middle';
  sgCtx.fillText('VERDANT ENCLAVE', 512, 96);
  const gateSignMap = track(configureTex(signCanvas, true, maxAnisotropy, 1, 1));
  gateSignMap.wrapS = THREE.ClampToEdgeWrapping;
  gateSignMap.wrapT = THREE.ClampToEdgeWrapping;

  // 12. Soft radial contact shadow decal
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d')!;
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(18, 28, 16, 0.52)');
  shGrad.addColorStop(0.55, 'rgba(18, 28, 16, 0.22)');
  shGrad.addColorStop(1, 'rgba(18, 28, 16, 0.0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = track(configureTex(shCanvas, true, maxAnisotropy, 1, 1));
  contactShadowMap.wrapS = THREE.ClampToEdgeWrapping;
  contactShadowMap.wrapT = THREE.ClampToEdgeWrapping;

  // 13. Warm night lamp radial ground light pool (zero extra point light cost!)
  const lpCanvas = document.createElement('canvas');
  lpCanvas.width = 128;
  lpCanvas.height = 128;
  const lpCtx = lpCanvas.getContext('2d')!;
  const lpGrad = lpCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  lpGrad.addColorStop(0, 'rgba(255, 224, 155, 0.92)');
  lpGrad.addColorStop(0.28, 'rgba(255, 204, 120, 0.56)');
  lpGrad.addColorStop(0.62, 'rgba(255, 178, 88, 0.18)');
  lpGrad.addColorStop(1, 'rgba(255, 160, 70, 0.0)');
  lpCtx.fillStyle = lpGrad;
  lpCtx.fillRect(0, 0, 128, 128);
  const lightPoolMap = track(configureTex(lpCanvas, true, maxAnisotropy, 1, 1));
  lightPoolMap.wrapS = THREE.ClampToEdgeWrapping;
  lightPoolMap.wrapT = THREE.ClampToEdgeWrapping;

  // 14. Landscaped flower bed mulch + colorful bloom clusters
  const flCanvas = document.createElement('canvas');
  flCanvas.width = 256;
  flCanvas.height = 256;
  const flCtx = flCanvas.getContext('2d')!;
  const randFL = seededRand(909);
  flCtx.fillStyle = '#3f5a28';
  flCtx.fillRect(0, 0, 256, 256);
  const petals = ['#f59e0b', '#fb7185', '#fef3c7', '#f97316', '#f43f5e', '#65a30d', '#4d7c0f'];
  for (let i = 0; i < 620; i++) {
    flCtx.fillStyle = petals[Math.floor(randFL() * petals.length)];
    flCtx.beginPath();
    flCtx.arc(randFL() * 256, randFL() * 256, 2 + randFL() * 4.5, 0, Math.PI * 2);
    flCtx.fill();
  }
  const flowerBedMap = track(configureTex(flCanvas, true, maxAnisotropy, 2, 1));

  return {
    plotGrassMap,
    plotGrassBump,
    reservedGrassMap,
    soldGrassMap,
    meadowGroundMap,
    asphaltMap,
    asphaltBump,
    paverMap,
    paverBump,
    stuccoMap,
    roofTileMap,
    roofTileBump,
    woodSlatMap,
    poolWaterMap,
    courtMap,
    gateSignMap,
    contactShadowMap,
    lightPoolMap,
    flowerBedMap,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}

/**
 * Generates a crisp painted white plot number decal texture (transparent background)
 * so numbers appear painted right onto the grass turf like in the reference image.
 */
export function createPlotLabelTexture(
  label: string,
  maxAnisotropy: number,
  isReserved = false,
  isSold = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 192);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (isSold) {
    ctx.font = `700 ${label.length > 2 ? 72 : 90}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(72, 12, 10, 0.55)';
    ctx.fillText(label, 130, 82);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 128, 78);

    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(72, 12, 10, 0.52)';
    ctx.fillText('SOLD', 130, 144);
    ctx.fillStyle = '#ffe4e1';
    ctx.fillText('SOLD', 128, 142);
  } else {
    ctx.font = `700 ${label.length > 2 ? 78 : 98}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = isReserved ? 'rgba(38, 32, 76, 0.58)' : 'rgba(24, 46, 10, 0.6)';
    ctx.fillText(label, 130, 100);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 128, 96);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}
