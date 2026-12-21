import * as THREE from 'three';
import { ProceduralTexturePack } from './textures';

export interface SceneNightRefs {
  lampBulbMaterials: THREE.MeshStandardMaterial[];
  windowGlowMaterials: THREE.MeshStandardMaterial[];
  headlightMaterials: THREE.MeshStandardMaterial[];
  poolGlowMaterials: THREE.MeshStandardMaterial[];
  nightPointLights: THREE.PointLight[];
}

function addGroundShadow(group: THREE.Group, tex: THREE.CanvasTexture, sx: number, sz: number, opacity = 0.4) {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  group.add(mesh);
}

/**
 * Grand Entrance Gate Arch matching the foreground structure in the reference image:
 * - Twin wide white stucco piers with recessed vertical wood slats
 * - Charcoal/espresso architectural upper fascia beam wrapping the span
 * - Left security guard booth with dark tinted glass window
 * - Sliding dark metal estate gate (partially open so cars pass freely)
 * - Yellow & black striped speed bump just inside the entrance
 */
export function buildEntranceGate(
  textures: ProceduralTexturePack,
  nightRefs: SceneNightRefs
): THREE.Group {
  const gate = new THREE.Group();
  gate.name = 'EntranceGate';

  const whiteStucco = new THREE.MeshStandardMaterial({
    color: 0xf4f2ec,
    roughness: 0.78,
    metalness: 0.02,
  });
  const darkFascia = new THREE.MeshStandardMaterial({
    color: 0x3b3533,
    roughness: 0.56,
    metalness: 0.14,
  });
  const woodSlatMat = new THREE.MeshStandardMaterial({
    map: textures.woodSlatMap,
    roughness: 0.65,
    metalness: 0.04,
  });
  const darkIron = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.36,
    metalness: 0.78,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x243440,
    roughness: 0.12,
    metalness: 0.55,
    emissive: 0xffd28a,
    emissiveIntensity: 0.08,
  });
  nightRefs.windowGlowMaterials.push(glassMat);

  const signMat = new THREE.MeshStandardMaterial({
    map: textures.gateSignMap,
    roughness: 0.42,
    metalness: 0.25,
    emissive: 0xfce9c2,
    emissiveMap: textures.gateSignMap,
    emissiveIntensity: 0.04,
  });
  nightRefs.windowGlowMaterials.push(signMat);

  // Span: total width 23m (clear driving opening ~15.5m)
  // Left Pier (houses guard booth)
  const leftPier = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.2, 4.4), whiteStucco);
  leftPier.position.set(-9.6, 3.6, 0);
  leftPier.castShadow = true;
  leftPier.receiveShadow = true;
  gate.add(leftPier);

  // Right Pier
  const rightPier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 7.2, 4.4), whiteStucco);
  rightPier.position.set(9.8, 3.6, 0);
  rightPier.castShadow = true;
  rightPier.receiveShadow = true;
  gate.add(rightPier);

  // Vertical wood slat accent panels on both front & side faces
  const slatLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.4, 2.2), woodSlatMat);
  slatLeft.position.set(-11.55, 3.3, 0.3);
  gate.add(slatLeft);

  const slatLeftFront = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.4, 0.18), woodSlatMat);
  slatLeftFront.position.set(-10.4, 3.3, 2.26);
  gate.add(slatLeftFront);

  const slatRight = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.4, 0.18), woodSlatMat);
  slatRight.position.set(10.5, 3.3, 2.26);
  gate.add(slatRight);

  // Guard booth recessed window on inner face of left pier
  const guardWindow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 2.1), glassMat);
  guardWindow.position.set(-7.68, 1.85, 0.35);
  gate.add(guardWindow);

  const guardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.65, 2.3), darkIron);
  guardFrame.position.set(-7.74, 1.85, 0.35);
  gate.add(guardFrame);

  // Security booth front facing window
  const frontBoothWin = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.35, 0.14), glassMat);
  frontBoothWin.position.set(-8.6, 1.85, 2.24);
  gate.add(frontBoothWin);

  // Main upper dark architectural beam / canopy spanning both piers
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(24.0, 2.35, 4.9), darkFascia);
  topBeam.position.set(0.1, 7.65, 0);
  topBeam.castShadow = true;
  topBeam.receiveShadow = true;
  gate.add(topBeam);

  // Crisp inner white soffit / bevel frame under canopy
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.25, 4.2), whiteStucco);
  soffit.position.set(0.1, 6.42, 0);
  gate.add(soffit);

  // Outer charcoal architectural trim columns wrapping the piers
  const leftCap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.9, 5.05), darkFascia);
  leftCap.position.set(-11.7, 4.45, 0);
  leftCap.castShadow = true;
  gate.add(leftCap);

  const rightCap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.9, 5.05), darkFascia);
  rightCap.position.set(11.9, 4.45, 0);
  rightCap.castShadow = true;
  gate.add(rightCap);

  // Illuminated estate signage plaque (front & rear)
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 1.85), signMat);
  frontSign.position.set(0.1, 7.65, 2.48);
  gate.add(frontSign);

  const backSign = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 1.85), signMat);
  backSign.position.set(0.1, 7.65, -2.48);
  backSign.rotation.y = Math.PI;
  gate.add(backSign);

  // Under-canopy recessed warm downlights
  const downlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cf,
    emissive: 0xffd280,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  nightRefs.lampBulbMaterials.push(downlightMat);
  for (let i = -3; i <= 3; i++) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), downlightMat);
    disc.position.set(i * 2.4, 6.28, 0);
    gate.add(disc);
  }

  // Partially open sliding iron gate (leaves clean entrance lane open for white hero car!)
  const gatePanel = new THREE.Group();
  const railBottom = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 0.16), darkIron);
  railBottom.position.set(-4.2, 0.15, 0.9);
  gatePanel.add(railBottom);
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 0.16), darkIron);
  railTop.position.set(-4.2, 1.9, 0.9);
  gatePanel.add(railTop);
  for (let i = 0; i < 16; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 0.08), darkIron);
    bar.position.set(-7.6 + i * 0.45, 1.02, 0.9);
    gatePanel.add(bar);
  }
  gate.add(gatePanel);

  // Boom barrier arm on right exit lane (raised slightly invitingly)
  const barrierPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.32), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.4 }));
  barrierPost.position.set(7.4, 0.525, 1.3);
  gate.add(barrierPost);
  const barrierArm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.08), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
  barrierArm.position.set(5.4, 1.15, 1.3);
  barrierArm.rotation.z = -0.18;
  gate.add(barrierArm);

  // Yellow & black striped speed bump just inside the gate (matches photo!)
  const bumpYellow = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.72 });
  const bumpBlack = new THREE.MeshStandardMaterial({ color: 0x1f2428, roughness: 0.78 });
  for (let i = 0; i < 18; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.24, 0.62, 6),
      i % 2 === 0 ? bumpYellow : bumpBlack
    );
    seg.rotation.z = Math.PI / 2;
    seg.scale.set(1, 1, 0.45);
    seg.position.set(-5.3 + i * 0.62, 0.08, -2.55);
    gate.add(seg);
  }

  // Stainless steel bollards flanking piers
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 });
  for (const bx of [-7.1, 7.6]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.9, 12), bollardMat);
    bollard.position.set(bx, 0.45, 2.5);
    bollard.castShadow = true;
    gate.add(bollard);
  }

  // Warm point light inside gate arch for night preset
  const archLight = new THREE.PointLight(0xffcf87, 0, 26, 1.4);
  archLight.position.set(0.1, 5.8, 0.5);
  gate.add(archLight);
  nightRefs.nightPointLights.push(archLight);

  addGroundShadow(gate, textures.contactShadowMap, 26, 11, 0.28);
  return gate;
}

/**
 * Terracotta-roofed Clubhouse Pavilion matching the rear left amenity center in the image
 */
export function buildClubhouse(
  textures: ProceduralTexturePack,
  nightRefs: SceneNightRefs
): THREE.Group {
  const ch = new THREE.Group();
  ch.name = 'Clubhouse';

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xc2bcae, roughness: 0.86, metalness: 0.04 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.78, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x5c3c2a, roughness: 0.62, metalness: 0.08 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTileMap,
    bumpMap: textures.roofTileBump,
    bumpScale: 0.06,
    roughness: 0.72,
    metalness: 0.05,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x2b3f4e,
    roughness: 0.14,
    metalness: 0.52,
    emissive: 0xffd284,
    emissiveIntensity: 0.06,
  });
  nightRefs.windowGlowMaterials.push(winMat);

  // Stone plinth foundation
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.65, 13.8), plinthMat);
  plinth.position.y = 0.325;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  ch.add(plinth);

  // Main front steps
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.18, 0.48), plinthMat);
    step.position.set(0, 0.09 + i * 0.18, 7.35 - i * 0.36);
    step.receiveShadow = true;
    ch.add(step);
  }

  // Main cream stucco core hall
  const core = new THREE.Mesh(new THREE.BoxGeometry(15.2, 4.4, 8.8), wallMat);
  core.position.y = 2.85;
  core.castShadow = true;
  core.receiveShadow = true;
  ch.add(core);

  // Wrap-around veranda columns (front and rear rows)
  const colGeo = new THREE.CylinderGeometry(0.18, 0.22, 4.1, 10);
  const colBaseGeo = new THREE.BoxGeometry(0.55, 0.28, 0.55);
  const xs = [-9.4, -5.6, -2.2, 2.2, 5.6, 9.4];
  for (const cx of xs) {
    for (const cz of [-6.0, 6.0]) {
      const col = new THREE.Mesh(colGeo, wallMat);
      col.position.set(cx, 2.7, cz);
      col.castShadow = true;
      ch.add(col);
      const base = new THREE.Mesh(colBaseGeo, plinthMat);
      base.position.set(cx, 0.78, cz);
      ch.add(base);
    }
  }

  // Wooden fascia beam under main eaves
  const eavesTrim = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.36, 13.6), trimMat);
  eavesTrim.position.y = 4.95;
  ch.add(eavesTrim);

  // Glass doors & wide panoramic windows on front and back
  for (const wz of [-4.45, 4.45]) {
    for (const wx of [-5.0, 0, 5.0]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.35, 0.12), winMat);
      win.position.set(wx, 2.35, wz);
      ch.add(win);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.12, 2.55, 0.08), trimMat);
      frame.position.set(wx, 2.35, wz * 0.99);
      ch.add(frame);
    }
  }

  // Lower hipped terracotta roof (rectangular pyramid/frustum)
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(14.8, 3.8, 4), roofMat);
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.scale.set(1.16, 1, 0.8);
  lowerRoof.position.y = 6.95;
  lowerRoof.castShadow = true;
  lowerRoof.receiveShadow = true;
  ch.add(lowerRoof);

  // Upper clerestory dormer crown for architectural depth
  const upperBand = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.9, 4.2), wallMat);
  upperBand.position.y = 7.6;
  upperBand.castShadow = true;
  ch.add(upperBand);

  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.35, 4), roofMat);
  upperRoof.rotation.y = Math.PI / 4;
  upperRoof.scale.set(1.12, 1, 0.78);
  upperRoof.position.y = 9.05;
  upperRoof.castShadow = true;
  ch.add(upperRoof);

  // Brass roof finial
  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xc8a258, roughness: 0.25, metalness: 0.85 })
  );
  finial.position.y = 10.3;
  ch.add(finial);

  const warmLight = new THREE.PointLight(0xffcb7a, 0, 32, 1.3);
  warmLight.position.set(0, 3.6, 5.2);
  ch.add(warmLight);
  nightRefs.nightPointLights.push(warmLight);

  addGroundShadow(ch, textures.contactShadowMap, 26, 19, 0.32);
  return ch;
}

/**
 * Landscaped Park Gazebo / Pergola + benches
 */
export function buildParkGazebo(textures: ProceduralTexturePack): THREE.Group {
  const gz = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xcfc9bc, roughness: 0.88 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x6f4a32, roughness: 0.68 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTileMap,
    roughness: 0.72,
  });

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.38, 8), baseMat);
  deck.position.y = 0.19;
  deck.receiveShadow = true;
  gz.add(deck);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.1, 8), timberMat);
    post.position.set(Math.cos(a) * 3.55, 1.9, Math.sin(a) * 3.55);
    post.castShadow = true;
    gz.add(post);
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.12, 6, 8), timberMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 3.45;
  gz.add(ring);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.85, 2.2, 8), roofMat);
  roof.position.y = 4.55;
  roof.castShadow = true;
  gz.add(roof);

  addGroundShadow(gz, textures.contactShadowMap, 10.5, 10.5, 0.3);
  return gz;
}

/**
 * Swimming Pool Complex with tiled deck, shimmering blue water, night LED rim, ladder, loungers & umbrellas
 */
export function buildPoolComplex(
  textures: ProceduralTexturePack,
  nightRefs: SceneNightRefs
): THREE.Group {
  const pool = new THREE.Group();

  const deckMat = new THREE.MeshStandardMaterial({ color: 0xdfd8cb, roughness: 0.8 });
  const copingMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ed, roughness: 0.55 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    map: textures.poolWaterMap,
    color: 0x45bce6,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const poolGlowMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.08,
    roughness: 0.15,
  });
  nightRefs.poolGlowMaterials.push(poolGlowMat);

  // Paved deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.18, 13.0), deckMat);
  deck.position.y = 0.09;
  deck.receiveShadow = true;
  pool.add(deck);

  // White coping border
  const coping = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.24, 7.6), copingMat);
  coping.position.y = 0.14;
  coping.receiveShadow = true;
  pool.add(coping);

  // Subtle recessed LED pool strip (glows cool cyan at Night!)
  const stripNorth = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.06, 0.14), poolGlowMat);
  stripNorth.position.set(0, 0.28, -3.28);
  pool.add(stripNorth);
  const stripSouth = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.06, 0.14), poolGlowMat);
  stripSouth.position.set(0, 0.28, 3.28);
  pool.add(stripSouth);

  // Shimmering water surface
  const water = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 6.6), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.27;
  pool.add(water);

  // Stainless steel entry ladder rails
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.9 });
  for (const lz of [-0.45, 0.45]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), steelMat);
    rail.position.set(-5.8, 0.56, lz);
    pool.add(rail);
  }

  // Patio umbrellas & loungers
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.7 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.78 });
  const loungerMat = new THREE.MeshStandardMaterial({ color: 0x8b6748, roughness: 0.65 });

  for (const ux of [-4.2, 0, 4.2]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), poleMat);
    pole.position.set(ux, 1.25, 4.85);
    pole.castShadow = true;
    pool.add(pole);

    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.55, 8), canopyMat);
    canopy.position.set(ux, 2.45, 4.85);
    canopy.castShadow = true;
    pool.add(canopy);

    const lounger = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 1.8), loungerMat);
    lounger.position.set(ux + 1.0, 0.3, 4.85);
    lounger.castShadow = true;
    pool.add(lounger);
  }

  return pool;
}

/**
 * Multi-sport court (blue/green marked acrylic surface + low chain-link fence posts)
 */
export function buildSportsCourt(textures: ProceduralTexturePack): THREE.Group {
  const court = new THREE.Group();
  const surfMat = new THREE.MeshStandardMaterial({
    map: textures.courtMap,
    roughness: 0.72,
    metalness: 0.04,
  });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.14, 18.0), surfMat);
  pad.position.y = 0.07;
  pad.receiveShadow = true;
  court.add(pad);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.75 });
  for (const px of [-5.2, 5.2]) {
    for (const pz of [-8.8, -4.4, 0, 4.4, 8.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), postMat);
      post.position.set(px, 1.2, pz);
      court.add(post);
    }
  }
  // Net posts & thin net bar
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  net.position.set(0, 1.05, 0);
  court.add(net);

  return court;
}

/**
 * Composite park bench
 */
export function buildBench(): THREE.Group {
  const bench = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x7c5032, roughness: 0.68 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.38, metalness: 0.8 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.5), wood);
  seat.position.y = 0.48;
  seat.castShadow = true;
  bench.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.07), wood);
  back.position.set(0, 0.76, -0.22);
  back.rotation.x = -0.15;
  bench.add(back);
  for (const lx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.46), iron);
    leg.position.set(lx, 0.24, 0);
    bench.add(leg);
  }
  return bench;
}

/**
 * Curved-arm modern street lamp
 */
export function buildStreetLamp(nightRefs: SceneNightRefs): THREE.Group {
  const lamp = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x8d99a6, roughness: 0.34, metalness: 0.78 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.4, metalness: 0.7 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef9e7,
    emissive: 0xffd584,
    emissiveIntensity: 0.05,
    roughness: 0.2,
  });
  nightRefs.lampBulbMaterials.push(bulbMat);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.45, 8), poleMat);
  plinth.position.y = 0.225;
  lamp.add(plinth);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 6.2, 8), poleMat);
  pole.position.y = 3.32;
  pole.castShadow = true;
  lamp.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.08), poleMat);
  arm.position.set(0.75, 6.42, 0);
  arm.rotation.z = 0.12;
  lamp.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.26), headMat);
  head.position.set(1.42, 6.46, 0);
  lamp.add(head);

  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.18), bulbMat);
  bulb.position.set(1.42, 6.39, 0);
  lamp.add(bulb);

  return lamp;
}

/**
 * Composite stylized-realistic passenger vehicle (6+ distinct sub-parts + grounded contact shadow)
 */
export function buildVehicle(
  colorHex: number,
  nightRefs: SceneNightRefs,
  contactShadowMap: THREE.CanvasTexture
): THREE.Group {
  const car = new THREE.Group();

  // Grounded soft radial contact shadow (stays crisp even when static shadow map is cached!)
  const cShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.4),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );
  cShadow.rotation.x = -Math.PI / 2;
  cShadow.position.y = 0.04;
  car.add(cShadow);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.26,
    metalness: 0.42,
    clearcoat: 0.9,
    clearcoatRoughness: 0.18,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1b2632,
    roughness: 0.1,
    metalness: 0.65,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.88, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff0c4,
    emissiveIntensity: 0.3,
    roughness: 0.15,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  nightRefs.headlightMaterials.push(headMat);

  // Lower body chassis
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.62, 4.28), paintMat);
  body.position.y = 0.62;
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Sculpted upper cabin greenhouse
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.56, 2.25), paintMat);
  cabin.position.set(0, 1.18, -0.2);
  cabin.castShadow = true;
  car.add(cabin);

  // Windshield & rear/side windows band
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.61, 0.42, 2.02), glassMat);
  glass.position.set(0, 1.16, -0.2);
  car.add(glass);

  // Front hood slope trim
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 1.15), paintMat);
  hood.position.set(0, 0.94, 1.38);
  hood.rotation.x = 0.12;
  car.add(hood);

  // 4 Wheels + alloy rims
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10);
  const wheelCoords: Array<[number, number]> = [
    [-0.92, 1.34],
    [0.92, 1.34],
    [-0.92, -1.32],
    [0.92, -1.32],
  ];
  for (const [wx, wz] of wheelCoords) {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.34, wz);
    car.add(tire);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.34, wz);
    car.add(rim);
  }

  // Headlights (front +Z) & Taillights (rear -Z)
  for (const lx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), headMat);
    hl.position.set(lx, 0.72, 2.13);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), tailMat);
    tl.position.set(lx, 0.74, -2.13);
    car.add(tl);
  }

  return car;
}

/**
 * Composite stylized pedestrian (head, torso, legs)
 */
export function buildPedestrian(shirtColor: number): THREE.Group {
  const person = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xc99672, roughness: 0.75 });
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x26323e, roughness: 0.85 });

  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.78, 6), pants);
  leftLeg.position.set(-0.1, 0.39, 0);
  person.add(leftLeg);
  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.78, 6), pants);
  rightLeg.position.set(0.1, 0.39, 0);
  person.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.62, 8), shirt);
  torso.position.y = 1.09;
  torso.castShadow = true;
  person.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), skin);
  head.position.y = 1.56;
  head.castShadow = true;
  person.add(head);

  return person;
}

/**
 * Generates shared multi-part Palm Tree template geometries & transforms
 * (used cleanly for instanced palm fronds + trunks).
 */
export function buildPalmFrondGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.45, 0.35, 1.3, 0.3);
  shape.quadraticCurveTo(2.4, 0.18, 3.25, -0.02);
  shape.quadraticCurveTo(2.4, -0.22, 1.3, -0.3);
  shape.quadraticCurveTo(0.45, -0.35, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 6);
  // bend frond downward gracefully along X
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const droop = -0.145 * x * x + 0.18 * x;
    const vFold = -Math.abs(y) * 0.28;
    pos.setZ(i, droop + vFold);
  }
  geo.rotateX(-Math.PI / 2); // lay frond horizontal with droop going down (-Y)
  geo.computeVertexNormals();
  return geo;
}

/**
 * Simple realistic curved palm trunk geometry (bottom pivoted at Y=0)
 */
export function buildPalmTrunkGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.28, 2.8, 0.08),
    new THREE.Vector3(0.45, 5.8, -0.04),
    new THREE.Vector3(0.32, 8.6, 0.05),
  ]);
  return new THREE.TubeGeometry(curve, 8, 0.24, 6, false);
}

/**
 * Tiered Park Fountain with stone basin & subtle illuminated water ring
 */
export function buildParkFountain(
  textures: ProceduralTexturePack,
  nightRefs: SceneNightRefs
): THREE.Group {
  const f = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.78 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    map: textures.poolWaterMap,
    color: 0x4cc9f0,
    roughness: 0.1,
    clearcoat: 0.9,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.12,
    roughness: 0.15,
  });
  nightRefs.poolGlowMaterials.push(glowMat);

  const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.25, 0.52, 16), stoneMat);
  outerRim.position.y = 0.26;
  outerRim.castShadow = true;
  outerRim.receiveShadow = true;
  f.add(outerRim);

  const water = new THREE.Mesh(new THREE.CircleGeometry(2.75, 16), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.53;
  f.add(water);

  const midPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.55, 1.35, 10), stoneMat);
  midPedestal.position.y = 0.95;
  f.add(midPedestal);

  const midBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.55, 0.34, 12), stoneMat);
  midBowl.position.y = 1.65;
  midBowl.castShadow = true;
  f.add(midBowl);

  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.9, 8), glowMat);
  jet.position.y = 2.15;
  f.add(jet);

  return f;
}

/**
 * Exact endpoint-to-endpoint cylindrical strut helper so every swing leg, chain,
 * handrail, and climbing rung connects cleanly with zero floating gaps.
 */
function addStrut(
  parent: THREE.Group,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
  radialSegments = 8
) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, radialSegments), mat);
  mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
}

/**
 * Modern Architectural Kids Playground:
 * - Dual-tone EPDM safety rubber surfacing framed with clean white concrete edging
 * - Contemporary timber & charcoal-steel play tower with stairs, guardrails, slide rails & shade canopy
 * - Mathematically aligned A-frame swing set with steel brackets, chains & rubber seats
 * - Centered dual-color seesaw with rubber bumpers & grab handles
 * - Connected twin-arch steel ladder climber
 */
export function buildPlaygroundSet(): THREE.Group {
  const pg = new THREE.Group();

  const curbMat = new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.78 });
  const sandRubberMat = new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.94 });
  const tealRubberMat = new THREE.MeshStandardMaterial({ color: 0x5aa39d, roughness: 0.92 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x9b6b42, roughness: 0.68 });
  const slateSteelMat = new THREE.MeshStandardMaterial({ color: 0x2c353d, roughness: 0.34, metalness: 0.76 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8e0e8, roughness: 0.22, metalness: 0.88 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf0b429, roughness: 0.34, metalness: 0.08 });
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xe05d4e, roughness: 0.4, metalness: 0.06 });
  const seatRubberMat = new THREE.MeshStandardMaterial({ color: 0x23292f, roughness: 0.82 });

  const padY = 0.14;

  // Dual-tone EPDM poured-in-place rubber safety pad with raised concrete edging
  const outerCurb = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.18, 7.6), curbMat);
  outerCurb.position.y = 0.09;
  outerCurb.receiveShadow = true;
  pg.add(outerCurb);

  const mainMat = new THREE.Mesh(new THREE.BoxGeometry(13.3, 0.12, 7.1), sandRubberMat);
  mainMat.position.y = 0.1;
  mainMat.receiveShadow = true;
  pg.add(mainMat);

  // Soft teal EPDM inner safety zone accents beneath swing & tower
  const zoneLeft = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.03, 5.8), tealRubberMat);
  zoneLeft.position.set(-3.3, 0.155, 0.15);
  zoneLeft.receiveShadow = true;
  pg.add(zoneLeft);

  const zoneRight = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.03, 3.8), tealRubberMat);
  zoneRight.position.set(2.8, 0.155, -1.0);
  zoneRight.receiveShadow = true;
  pg.add(zoneRight);

  // ---- 1. Modern Timber & Slate-Steel Play Tower (left zone) ----
  const tx = -3.0;
  const tz = -0.85;
  const deckY = 1.48;
  const postH = 2.95;

  for (const [ox, oz] of [[-1.0, -1.0], [1.0, -1.0], [-1.0, 1.0], [1.0, 1.0]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, postH, 0.16), slateSteelMat);
    post.position.set(tx + ox, padY + postH / 2, tz + oz);
    post.castShadow = true;
    pg.add(post);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), curbMat);
    foot.position.set(tx + ox, padY + 0.03, tz + oz);
    pg.add(foot);
  }

  // Elevated slatted platform deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.16, 2.16), timberMat);
  deck.position.set(tx, deckY, tz);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pg.add(deck);

  // Contemporary flat architectural canopy roof with timber slat overhang
  const roofFrame = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.16, 2.75), slateSteelMat);
  roofFrame.position.set(tx, padY + postH + 0.06, tz);
  roofFrame.rotation.z = -0.06;
  roofFrame.castShadow = true;
  pg.add(roofFrame);
  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 2.6), coralMat);
  roofTop.position.set(tx, padY + postH + 0.16, tz);
  roofTop.rotation.z = -0.06;
  pg.add(roofTop);

  // Slatted safety guardrails on back (-Z) and right (+X) sides
  for (let i = -3; i <= 3; i++) {
    const bBal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.06), timberMat);
    bBal.position.set(tx + i * 0.26, deckY + 0.44, tz - 1.0);
    pg.add(bBal);
    const rBal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.08), timberMat);
    rBal.position.set(tx + 1.0, deckY + 0.44, tz + i * 0.26);
    pg.add(rBal);
  }
  const bTopRail = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 0.1), slateSteelMat);
  bTopRail.position.set(tx, deckY + 0.84, tz - 1.0);
  pg.add(bTopRail);
  const rTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 2.08), slateSteelMat);
  rTopRail.position.set(tx + 1.0, deckY + 0.84, tz);
  pg.add(rTopRail);

  // Staircase with handrails on the left (-X) side going cleanly down to rubber mat
  for (let s = 0; s < 5; s++) {
    const t = (s + 1) / 6;
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 1.05), timberMat);
    step.position.set(tx - 1.0 - (5 - s) * 0.28, padY + t * (deckY - padY), tz);
    step.castShadow = true;
    pg.add(step);
  }
  for (const sz of [-0.52, 0.52]) {
    addStrut(
      pg,
      new THREE.Vector3(tx - 2.55, padY + 0.1, tz + sz),
      new THREE.Vector3(tx - 1.02, deckY, tz + sz),
      0.045,
      slateSteelMat
    );
    addStrut(
      pg,
      new THREE.Vector3(tx - 2.55, padY + 0.72, tz + sz),
      new THREE.Vector3(tx - 1.02, deckY + 0.76, tz + sz),
      0.035,
      yellowMat
    );
  }

  // Modern yellow chute slide extending cleanly forward (+Z) inside safety zone
  const slideLen = 2.65;
  const slideAngle = 0.5;
  const slideBed = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, slideLen), yellowMat);
  slideBed.position.set(tx, (deckY + padY + 0.08) / 2, tz + 2.05);
  slideBed.rotation.x = slideAngle;
  slideBed.castShadow = true;
  pg.add(slideBed);
  for (const side of [-0.42, 0.42]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, slideLen + 0.06), coralMat);
    rail.position.set(tx + side, (deckY + padY + 0.26) / 2, tz + 2.05);
    rail.rotation.x = slideAngle;
    rail.castShadow = true;
    pg.add(rail);
  }
  const slideExit = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.36), yellowMat);
  slideExit.position.set(tx, padY + 0.06, tz + 3.22);
  pg.add(slideExit);

  // ---- 2. Engineered A-Frame Dual Swing Set (zero floating parts, real steel chains!) ----
  const barY = 2.62;
  const swZ = -1.0;
  const leftApex = new THREE.Vector3(0.7, barY, swZ);
  const rightApex = new THREE.Vector3(4.9, barY, swZ);
  addStrut(pg, leftApex, rightApex, 0.065, slateSteelMat, 10);

  // Exact endpoint-to-endpoint A-frame legs touching ground footings & top brackets
  const legSpreadZ = 1.18;
  const legSplayX = 0.36;
  const footCoords: Array<[THREE.Vector3, THREE.Vector3]> = [
    [leftApex, new THREE.Vector3(leftApex.x - legSplayX, padY, swZ - legSpreadZ)],
    [leftApex, new THREE.Vector3(leftApex.x - legSplayX, padY, swZ + legSpreadZ)],
    [rightApex, new THREE.Vector3(rightApex.x + legSplayX, padY, swZ - legSpreadZ)],
    [rightApex, new THREE.Vector3(rightApex.x + legSplayX, padY, swZ + legSpreadZ)],
  ];
  for (const [top, bot] of footCoords) {
    addStrut(pg, top, bot, 0.055, slateSteelMat, 8);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 8), curbMat);
    pad.position.set(bot.x, padY + 0.03, bot.z);
    pg.add(pad);
  }
  // Collar brackets at apex joints
  for (const apex of [leftApex, rightApex]) {
    const collar = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), coralMat);
    collar.position.copy(apex);
    pg.add(collar);
  }

  // Two swing seats connected by vertical chrome suspension chains straight up to crossbar
  for (const seatX of [2.05, 3.55]) {
    const seatY = 0.68;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.28), seatRubberMat);
    seat.position.set(seatX, seatY, swZ);
    seat.castShadow = true;
    pg.add(seat);
    for (const cx of [-0.25, 0.25]) {
      addStrut(
        pg,
        new THREE.Vector3(seatX + cx, barY, swZ),
        new THREE.Vector3(seatX + cx, seatY + 0.02, swZ),
        0.014,
        chromeMat,
        6
      );
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 10), chromeMat);
      clamp.rotation.y = Math.PI / 2;
      clamp.position.set(seatX + cx, barY, swZ);
      pg.add(clamp);
    }
  }

  // ---- 3. Grounded Modern Seesaw (strictly inside safety pad) ----
  const ssX = 1.6;
  const ssZ = 1.95;
  const ssBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.08, 12), slateSteelMat);
  ssBase.position.set(ssX, padY + 0.04, ssZ);
  pg.add(ssBase);
  const ssPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.56, 8), slateSteelMat);
  ssPivot.position.set(ssX, padY + 0.32, ssZ);
  pg.add(ssPivot);
  const ssBeam = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.1, 0.28), yellowMat);
  ssBeam.position.set(ssX, padY + 0.58, ssZ);
  ssBeam.rotation.z = 0.14;
  ssBeam.castShadow = true;
  pg.add(ssBeam);
  for (const sSide of [-1, 1]) {
    const dx = sSide * 1.1;
    const dy = dx * Math.sin(0.14);
    const padSeat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.32), coralMat);
    padSeat.position.set(ssX + dx, padY + 0.64 + dy, ssZ);
    pg.add(padSeat);
    const hPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6), chromeMat);
    hPost.position.set(ssX + sSide * 0.78, padY + 0.74 + sSide * 0.78 * Math.sin(0.14), ssZ);
    pg.add(hPost);
    // Grounded rubber bumper cushion below each end
    const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.14, 10), seatRubberMat);
    bumper.position.set(ssX + dx, padY + 0.07, ssZ);
    pg.add(bumper);
  }

  // ---- 4. Connected Multi-Rung Steel Climbing Arch (right front inside pad) ----
  const clX = 4.95;
  const clZ = 1.95;
  const archR = 0.92;
  const archW = 0.85;
  for (const oz of [-archW / 2, archW / 2]) {
    const archTube = new THREE.Mesh(
      new THREE.TorusGeometry(archR, 0.05, 8, 18, Math.PI),
      coralMat
    );
    archTube.position.set(clX, padY, clZ + oz);
    archTube.castShadow = true;
    pg.add(archTube);
  }
  for (let i = 1; i <= 7; i++) {
    const a = (i / 8) * Math.PI;
    const rx = clX + Math.cos(a) * archR;
    const ry = padY + Math.sin(a) * archR;
    addStrut(
      pg,
      new THREE.Vector3(rx, ry, clZ - archW / 2),
      new THREE.Vector3(rx, ry, clZ + archW / 2),
      0.032,
      chromeMat,
      6
    );
  }

  return pg;
}

/**
 * Dedicated Central Neighborhood Park & Kids Playground (NO plot numbers here!)
 * Carefully spaced so NO bench or curb ever overlaps the playground safety pad.
 */
export function buildCentralNeighborhoodPark(
  textures: ProceduralTexturePack,
  width: number,
  depth: number
): THREE.Group {
  const park = new THREE.Group();
  park.name = 'CentralNeighborhoodPark';

  // Lush emerald park turf pad
  const lawn = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.1, 0.14, depth - 0.1),
    new THREE.MeshStandardMaterial({
      color: 0x447826,
      bumpMap: textures.plotGrassBump,
      bumpScale: 0.02,
      roughness: 0.94,
    })
  );
  lawn.position.y = 0.07;
  lawn.receiveShadow = true;
  park.add(lawn);

  // Low crisp architectural stone curbing border (front entry facing Road 2 at -Z)
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.78 });
  const curbBack = new THREE.Mesh(new THREE.BoxGeometry(width, 0.28, 0.34), curbMat);
  curbBack.position.set(0, 0.14, depth / 2 - 0.17);
  park.add(curbBack);
  const curbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, depth), curbMat);
  curbLeft.position.set(-width / 2 + 0.17, 0.14, 0);
  park.add(curbLeft);
  const curbRight = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, depth), curbMat);
  curbRight.position.set(width / 2 - 0.17, 0.14, 0);
  park.add(curbRight);
  const sideLen = (width - 4.8) / 2;
  const curbFL = new THREE.Mesh(new THREE.BoxGeometry(sideLen, 0.28, 0.34), curbMat);
  curbFL.position.set(-width / 2 + sideLen / 2, 0.14, -depth / 2 + 0.17);
  park.add(curbFL);
  const curbFR = new THREE.Mesh(new THREE.BoxGeometry(sideLen, 0.28, 0.34), curbMat);
  curbFR.position.set(width / 2 - sideLen / 2, 0.14, -depth / 2 + 0.17);
  park.add(curbFR);

  // Warm paved stone walking entry apron
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xdad2c4, roughness: 0.85 });
  const entryWalk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, depth - 1.0), pathMat);
  entryWalk.position.set(0, 0.085, -0.3);
  entryWalk.receiveShadow = true;
  park.add(entryWalk);

  // Modern Kids Playground centered cleanly on the left lawn (scaled comfortably inside pad!)
  const pg = buildPlaygroundSet();
  pg.position.set(-8.9, 0.1, 0.3);
  pg.scale.set(0.92, 0.92, 0.92);
  park.add(pg);

  // Modern timber shade pergola on the right lawn (with 2 benches safely centered UNDER pergola!)
  const pergola = new THREE.Group();
  const timber = new THREE.MeshStandardMaterial({ color: 0x6f4a32, roughness: 0.68 });
  const pPad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 4.8), pathMat);
  pPad.position.y = 0.09;
  pPad.receiveShadow = true;
  pergola.add(pPad);
  for (const [px, pz] of [[-3.1, -1.9], [3.1, -1.9], [-3.1, 1.9], [3.1, 1.9]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.85, 0.22), timber);
    post.position.set(px, 1.5, pz);
    post.castShadow = true;
    pergola.add(post);
  }
  for (let i = -3; i <= 3; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 5.1), timber);
    beam.position.set(i * 1.02, 2.98, 0);
    beam.castShadow = true;
    pergola.add(beam);
  }
  const railF = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.22, 0.18), timber);
  railF.position.set(0, 2.82, -1.9);
  pergola.add(railF);
  const railB = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.22, 0.18), timber);
  railB.position.set(0, 2.82, 1.9);
  pergola.add(railB);
  // Seating cleanly placed inside pergola facing the playground
  const pBench1 = buildBench();
  pBench1.position.set(-1.3, 0.14, 0.8);
  pBench1.rotation.y = Math.PI;
  pergola.add(pBench1);
  const pBench2 = buildBench();
  pBench2.position.set(1.3, 0.14, 0.8);
  pBench2.rotation.y = Math.PI;
  pergola.add(pBench2);

  pergola.position.set(8.6, 0.08, 0.6);
  park.add(pergola);

  // Flower beds flanking the front stone entrance pillars
  const fbL = buildFlowerBed(textures, 4.6, 1.15);
  fbL.position.set(-5.6, 0.05, -depth / 2 + 0.9);
  park.add(fbL);
  const fbR = buildFlowerBed(textures, 4.6, 1.15);
  fbR.position.set(5.6, 0.05, -depth / 2 + 0.9);
  park.add(fbR);

  // Manicured green hedge boxes neatly along rear edge
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3b6e28, roughness: 0.9 });
  for (const hx of [-12.5, 12.5]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.88, 0.8), hedgeMat);
    h.position.set(hx, 0.54, depth / 2 - 0.72);
    h.castShadow = true;
    h.receiveShadow = true;
    park.add(h);
  }

  // Park entrance welcome stone pillars
  for (const sx of [-2.8, 2.8]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, 0.65), curbMat);
    p.position.set(sx, 0.675, -depth / 2 + 0.2);
    p.castShadow = true;
    park.add(p);
  }

  return park;
}

/**
 * Raised stone flower planter bed
 */
export function buildFlowerBed(
  textures: ProceduralTexturePack,
  width: number,
  depth: number
): THREE.Group {
  const fb = new THREE.Group();
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.34, depth),
    new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.78 })
  );
  curb.position.y = 0.17;
  curb.receiveShadow = true;
  curb.castShadow = true;
  fb.add(curb);

  const soil = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.32, 0.12, depth - 0.32),
    new THREE.MeshStandardMaterial({ map: textures.flowerBedMap, roughness: 0.92 })
  );
  soil.position.y = 0.32;
  fb.add(soil);
  return fb;
}

/**
 * Street name directional signpost at main intersections
 */
export function buildStreetSign(): THREE.Group {
  const s = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.35, metalness: 0.8 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e4d34, roughness: 0.45 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.65, 8), poleMat);
  pole.position.y = 1.325;
  pole.castShadow = true;
  s.add(pole);

  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.04), bladeMat);
  b1.position.set(0.45, 2.48, 0);
  s.add(b1);

  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.04), bladeMat);
  b2.position.set(0, 2.26, 0.45);
  b2.rotation.y = Math.PI / 2;
  s.add(b2);

  return s;
}

/**
 * Clean architectural overhead water tower / estate utility tank in north-east rear corner
 */
export function buildUtilityTower(): THREE.Group {
  const t = new THREE.Group();
  const conc = new THREE.MeshStandardMaterial({ color: 0xeae7df, roughness: 0.82 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x455a64, roughness: 0.5, metalness: 0.35 });

  for (const [lx, lz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 7.2, 0.42), conc);
    leg.position.set(lx, 3.6, lz);
    leg.castShadow = true;
    t.add(leg);
  }
  const brace = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.25, 3.5), conc);
  brace.position.y = 3.8;
  t.add(brace);

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 3.2, 16), conc);
  tank.position.y = 8.8;
  tank.castShadow = true;
  t.add(tank);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.38, 16), accent);
  band.position.y = 10.35;
  t.add(band);

  const dome = new THREE.Mesh(new THREE.ConeGeometry(2.5, 0.75, 16), conc);
  dome.position.y = 10.88;
  t.add(dome);

  return t;
}
