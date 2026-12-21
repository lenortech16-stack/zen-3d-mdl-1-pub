import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  CENTRAL_PARK_BOUNDS,
  CLUBHOUSE_POS,
  COURT_POS,
  ESTATE_BOUNDS,
  EW_ROADS_Z,
  EW_ROAD_WIDTH,
  GAZEBO_POS,
  MAIN_ROAD_WIDTH,
  MAIN_ROAD_X,
  POOL_POS,
  PlotDef,
  buildBollardLampSpots,
  buildColliders,
  buildCrosswalks,
  buildFootpathSeatSpots,
  buildLampSpots,
  buildPedestrianPaths,
  buildPlots,
  buildRoads,
  buildSidewalks,
  buildStreetSignSpots,
  buildTrashBinSpots,
  buildTreeSpots,
  buildVehiclePaths,
} from './layoutData';
import {
  SceneNightRefs,
  buildCentralNeighborhoodPark,
  buildClubhouse,
  buildEntranceGate,
  buildFlowerBed,
  buildPalmFrondGeometry,
  buildPalmTrunkGeometry,
  buildParkFountain,
  buildParkGazebo,
  buildPedestrian,
  buildPlaygroundSet,
  buildPoolComplex,
  buildSportsCourt,
  buildStreetSign,
  buildUtilityTower,
  buildVehicle,
} from './models';
import { createPlotLabelTexture, createProceduralTextures } from './textures';

export type NavMode = 'orbit' | 'walk';
export type LightingPreset = 'morning' | 'midday' | 'golden' | 'night';

export interface SceneSettings {
  navMode: NavMode;
  lightingPreset: LightingPreset;
  sunAzimuth: number;
  sunElevation: number;
  shadowStrength: number;
  showLabels: boolean;
  showTraffic: boolean;
}

export interface LayoutSceneAPI {
  setNavMode: (mode: NavMode) => void;
  goToPreset: (presetId: string) => void;
  walkToPlot: (plot: PlotDef) => void;
  setLighting: (preset: LightingPreset) => void;
  setSunAngles: (azimuthDeg: number, elevationDeg: number) => void;
  setShadowStrength: (strength: number) => void;
  setShowLabels: (show: boolean) => void;
  setShowTraffic: (show: boolean) => void;
  selectPlotById: (id: string | null) => void;
  getPlots: () => PlotDef[];
  setWalkInput: (dx: number, dz: number) => void;
  dispose: () => void;
}

interface PresetLightingConfig {
  skyTop: number;
  skyHorizon: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  exposure: number;
  nightFactor: number;
  azimuth: number;
  elevation: number;
}

const LIGHTING_CONFIGS: Record<LightingPreset, PresetLightingConfig> = {
  morning: {
    skyTop: 0x528fd1,
    skyHorizon: 0xd4e4f0,
    fogColor: 0xd0e0ec,
    fogNear: 280,
    fogFar: 720,
    sunColor: 0xffe8c2,
    sunIntensity: 1.95,
    hemiSky: 0x86b5e2,
    hemiGround: 0x3f4e2b,
    hemiIntensity: 0.48,
    exposure: 0.92,
    nightFactor: 0.05,
    azimuth: 112,
    elevation: 28,
  },
  midday: {
    skyTop: 0x4c90d6,
    skyHorizon: 0xd6e6f2,
    fogColor: 0xd2e2ee,
    fogNear: 310,
    fogFar: 760,
    sunColor: 0xfff3dc,
    sunIntensity: 2.05,
    hemiSky: 0x8ab8e6,
    hemiGround: 0x3b4d29,
    hemiIntensity: 0.46,
    exposure: 0.9,
    nightFactor: 0,
    azimuth: 138,
    elevation: 48,
  },
  golden: {
    skyTop: 0x3e5b8c,
    skyHorizon: 0xe8a872,
    fogColor: 0xdba880,
    fogNear: 220,
    fogFar: 580,
    sunColor: 0xffa85a,
    sunIntensity: 2.1,
    hemiSky: 0x7b92ba,
    hemiGround: 0x4d3a26,
    hemiIntensity: 0.42,
    exposure: 0.94,
    nightFactor: 0.45,
    azimuth: 242,
    elevation: 15,
  },
  night: {
    skyTop: 0x0a1222,
    skyHorizon: 0x19263e,
    fogColor: 0x142034,
    fogNear: 120,
    fogFar: 390,
    sunColor: 0x8ab0e6,
    sunIntensity: 0.65,
    hemiSky: 0x24385c,
    hemiGround: 0x141d16,
    hemiIntensity: 0.44,
    exposure: 0.96,
    nightFactor: 1.0,
    azimuth: 210,
    elevation: 36,
  },
};

// Module-scope reusable scratch objects (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _mat4 = new THREE.Matrix4();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

export function createLayoutScene(
  container: HTMLElement,
  callbacks: {
    onSelectPlot: (plot: PlotDef | null) => void;
    onNavModeChange: (mode: NavMode) => void;
    onLightingPresetSync: (azimuth: number, elevation: number) => void;
    onContextLost?: () => void;
    onReady?: () => void;
  }
): LayoutSceneAPI {
  // Detect software WebGL strictly for rendering cost tuning (same scene content)
  const isSoftwareGl = (() => {
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  })();

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = LIGHTING_CONFIGS.midday.exposure;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Optimization: cache static sun shadow map and only re-bake when lighting/sun changes!
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const textures = createProceduralTextures(maxAnisotropy);
  const labelTextures: THREE.CanvasTexture[] = [];

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(LIGHTING_CONFIGS.midday.skyHorizon);
  scene.fog = new THREE.Fog(
    LIGHTING_CONFIGS.midday.fogColor,
    LIGHTING_CONFIGS.midday.fogNear,
    LIGHTING_CONFIGS.midday.fogFar
  );

  // Zero-dependency procedural studio environment map for realistic PBR reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.22;
  pmrem.dispose();

  // Higher near plane dramatically boosts depth-buffer precision & stops flickering!
  const camera = new THREE.PerspectiveCamera(46, width / height, 0.55, 1100);
  camera.position.set(...CAMERA_PRESETS[0].position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 6;
  controls.maxDistance = 280;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.target.set(...CAMERA_PRESETS[0].target);
  controls.update();

  // ---- Sky Dome Shader ----
  const skyUniforms = {
    topColor: { value: new THREE.Color(LIGHTING_CONFIGS.midday.skyTop) },
    bottomColor: { value: new THREE.Color(LIGHTING_CONFIGS.midday.skyHorizon) },
    sunDir: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() },
    sunColor: { value: new THREE.Color(0xfff4d8) },
    sunGlowStrength: { value: 0.45 },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(620, 28, 16),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        uniform float sunGlowStrength;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = pow(clamp(dir.y, 0.0, 1.0), 0.55);
          vec3 col = mix(bottomColor, topColor, h);
          float sunAmt = max(dot(dir, normalize(sunDir)), 0.0);
          col += sunColor * pow(sunAmt, 14.0) * sunGlowStrength * 0.45;
          col += sunColor * pow(sunAmt, 240.0) * sunGlowStrength * 1.1;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  scene.add(skyDome);

  // ---- Lighting Rig ----
  const hemiLight = new THREE.HemisphereLight(
    LIGHTING_CONFIGS.midday.hemiSky,
    LIGHTING_CONFIGS.midday.hemiGround,
    LIGHTING_CONFIGS.midday.hemiIntensity
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(
    LIGHTING_CONFIGS.midday.sunColor,
    LIGHTING_CONFIGS.midday.sunIntensity
  );
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(2048, 2048);
  const d = 148;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 420;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.04;
  sunLight.shadow.radius = 2.2;
  scene.add(sunLight);
  scene.add(sunLight.target);
  sunLight.target.position.set(-8, 0, -6);

  const fillLight = new THREE.DirectionalLight(0x8db8e6, 0.18);
  fillLight.position.set(-90, 48, -80);
  scene.add(fillLight);

  const nightRefs: SceneNightRefs = {
    lampBulbMaterials: [],
    windowGlowMaterials: [],
    headlightMaterials: [],
    poolGlowMaterials: [],
    nightPointLights: [],
  };

  // Warm additive ground light pool material (subtle soft feathered warmth, safely lifted!)
  const nightLightPoolMat = new THREE.MeshBasicMaterial({
    map: textures.lightPoolMap,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  // Subtle soft warm halo sphere directly around each glowing bulb lens
  const lampHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd284,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  let curAzimuth = LIGHTING_CONFIGS.midday.azimuth;
  let curElevation = LIGHTING_CONFIGS.midday.elevation;
  let curShadowStrength = 1.0;
  let curLightingPreset: LightingPreset = 'midday';
  let curNightFactor = 0;

  let nightPoolsGroup: THREE.Group | null = null;

  const applySunAndLighting = () => {
    const cfg = LIGHTING_CONFIGS[curLightingPreset];
    const az = THREE.MathUtils.degToRad(curAzimuth);
    const el = THREE.MathUtils.degToRad(curElevation);
    const dist = 210;
    const sx = Math.cos(el) * Math.sin(az) * dist;
    const sy = Math.sin(el) * dist;
    const sz = Math.cos(el) * Math.cos(az) * dist;
    sunLight.position.set(sx - 8, sy, sz - 6);
    skyUniforms.sunDir.value.set(sx, sy, sz).normalize();

    sunLight.color.setHex(cfg.sunColor);
    sunLight.intensity = cfg.sunIntensity * (0.35 + 0.65 * curShadowStrength);
    hemiLight.color.setHex(cfg.hemiSky);
    hemiLight.groundColor.setHex(cfg.hemiGround);
    hemiLight.intensity = cfg.hemiIntensity + (1 - curShadowStrength) * 0.45;
    sunLight.shadow.radius = 1.8 + (1 - curShadowStrength) * 3.5;

    skyUniforms.topColor.value.setHex(cfg.skyTop);
    skyUniforms.bottomColor.value.setHex(cfg.skyHorizon);
    skyUniforms.sunColor.value.setHex(cfg.sunColor);
    skyUniforms.sunGlowStrength.value =
      curLightingPreset === 'night' ? 0.14 : curLightingPreset === 'golden' ? 0.95 : 0.45;

    scene.background = new THREE.Color(cfg.skyHorizon);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.setHex(cfg.fogColor);
      scene.fog.near = cfg.fogNear;
      scene.fog.far = cfg.fogFar;
    }
    renderer.toneMappingExposure = cfg.exposure;
    scene.environmentIntensity =
      curLightingPreset === 'night' ? 0.1 : curLightingPreset === 'golden' ? 0.2 : 0.22;
    fillLight.intensity =
      curLightingPreset === 'night' ? 0.12 : curLightingPreset === 'golden' ? 0.14 : 0.18;

    curNightFactor = cfg.nightFactor;
    for (const m of nightRefs.lampBulbMaterials) {
      m.emissiveIntensity = curNightFactor > 0.18 ? 0.75 + curNightFactor * 2.4 : 0.06;
    }
    for (const m of nightRefs.windowGlowMaterials) {
      m.emissiveIntensity = curNightFactor > 0.18 ? 0.42 + curNightFactor * 1.15 : 0.05;
    }
    for (const m of nightRefs.headlightMaterials) {
      m.emissiveIntensity = curNightFactor > 0.18 ? 1.4 + curNightFactor * 1.8 : 0.3;
    }
    for (const m of nightRefs.poolGlowMaterials) {
      m.emissiveIntensity = curNightFactor > 0.18 ? 0.65 + curNightFactor * 1.75 : 0.08;
    }
    for (const pl of nightRefs.nightPointLights) {
      pl.intensity = curNightFactor > 0.25 ? curNightFactor * 34 : 0;
    }
    // Fade in soft bulb halos & warm ground light spill smoothly at Golden Hour & Night (NO white cones!)
    const isLit = curNightFactor > 0.14;
    const poolOpacity = isLit ? Math.min(0.46, curNightFactor * 0.46) : 0;
    nightLightPoolMat.opacity = poolOpacity;
    lampHaloMat.opacity = isLit ? curNightFactor * 0.28 : 0;
    if (nightPoolsGroup) nightPoolsGroup.visible = isLit;

    // Trigger single shadow map re-bake
    if (!isSoftwareGl) renderer.shadowMap.needsUpdate = true;
  };

  // ---- Outer Infinite Lush Meadow Ground ----
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1100, 1100),
    new THREE.MeshStandardMaterial({
      map: textures.meadowGroundMap,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const innerW = ESTATE_BOUNDS.maxX - ESTATE_BOUNDS.minX;
  const innerD = ESTATE_BOUNDS.maxZ - ESTATE_BOUNDS.minZ;
  const innerPad = new THREE.Mesh(
    new THREE.PlaneGeometry(innerW, innerD),
    new THREE.MeshStandardMaterial({ color: 0x4f7f2b, roughness: 0.94 })
  );
  innerPad.rotation.x = -Math.PI / 2;
  innerPad.position.set(
    (ESTATE_BOUNDS.minX + ESTATE_BOUNDS.maxX) / 2,
    0.015,
    (ESTATE_BOUNDS.minZ + ESTATE_BOUNDS.maxZ) / 2
  );
  innerPad.receiveShadow = true;
  scene.add(innerPad);

  // ---- White Perimeter Compound Wall (Instanced Pilasters for Low Draw Calls!) ----
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.stuccoMap,
    color: 0xe6e3da,
    roughness: 0.84,
    metalness: 0.02,
  });
  const copingMat = new THREE.MeshStandardMaterial({
    color: 0xd8d5cc,
    roughness: 0.72,
    metalness: 0.05,
  });
  const wh = ESTATE_BOUNDS.wallHeight;
  const wt = ESTATE_BOUNDS.wallThickness;

  const pilasterCoords: Array<[number, number]> = [];
  const addWallSpan = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(wt, wh, len), wallMat);
    seg.position.set((x1 + x2) / 2, wh / 2, (z1 + z2) / 2);
    seg.rotation.y = angle;
    seg.castShadow = true;
    seg.receiveShadow = true;
    scene.add(seg);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(wt + 0.16, 0.14, len + 0.12), copingMat);
    cap.position.set((x1 + x2) / 2, wh + 0.07, (z1 + z2) / 2);
    cap.rotation.y = angle;
    scene.add(cap);

    const count = Math.max(2, Math.floor(len / 14));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      pilasterCoords.push([THREE.MathUtils.lerp(x1, x2, t), THREE.MathUtils.lerp(z1, z2, t)]);
    }
  };
  addWallSpan(ESTATE_BOUNDS.minX, ESTATE_BOUNDS.minZ, ESTATE_BOUNDS.maxX, ESTATE_BOUNDS.minZ);
  addWallSpan(ESTATE_BOUNDS.minX, ESTATE_BOUNDS.minZ, ESTATE_BOUNDS.minX, ESTATE_BOUNDS.maxZ);
  addWallSpan(ESTATE_BOUNDS.maxX, ESTATE_BOUNDS.minZ, ESTATE_BOUNDS.maxX, ESTATE_BOUNDS.maxZ);
  addWallSpan(ESTATE_BOUNDS.minX, ESTATE_BOUNDS.maxZ, ESTATE_BOUNDS.gateCenterX - 11.4, ESTATE_BOUNDS.maxZ);
  addWallSpan(ESTATE_BOUNDS.gateCenterX + 11.4, ESTATE_BOUNDS.maxZ, ESTATE_BOUNDS.maxX, ESTATE_BOUNDS.maxZ);

  const pilasterMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(wt + 0.24, wh + 0.22, wt + 0.24),
    wallMat,
    pilasterCoords.length
  );
  pilasterMesh.castShadow = !isSoftwareGl;
  _quat.identity();
  _scale.set(1, 1, 1);
  pilasterCoords.forEach(([px, pz], idx) => {
    _v1.set(px, (wh + 0.22) / 2, pz);
    _mat4.compose(_v1, _quat, _scale);
    pilasterMesh.setMatrixAt(idx, _mat4);
  });
  pilasterMesh.instanceMatrix.needsUpdate = true;
  pilasterMesh.computeBoundingSphere();
  scene.add(pilasterMesh);

  // ---- Roads + SINGLE InstancedMesh for ALL Dashes, Edge Lines & Zebra Crosswalks ----
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltMap,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.025,
    roughness: 0.84,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const stripeTransforms: Array<{ x: number; y: number; z: number; sx: number; sz: number }> = [];
  const roads = buildRoads();
  for (const r of roads) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r.width, r.depth), roadMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(r.x, r.isMain ? 0.052 : 0.046, r.z);
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (r.depth > 15 && r.axis === 'z') {
      const dashLen = 2.6;
      const gap = 3.2;
      for (let z = r.z - r.depth / 2 + 2; z < r.z + r.depth / 2 - 2; z += dashLen + gap) {
        if (EW_ROADS_Z.some((rz) => Math.abs(z - rz) < EW_ROAD_WIDTH / 2 + 3.2)) continue;
        stripeTransforms.push({ x: r.x, y: 0.068, z, sx: 0.18, sz: dashLen });
      }
      if (r.isMain) {
        for (const side of [-1, 1]) {
          stripeTransforms.push({
            x: r.x + side * (r.width / 2 - 0.35),
            y: 0.066,
            z: r.z,
            sx: 0.14,
            sz: r.depth,
          });
        }
      }
    } else if (r.width > 30 && r.axis === 'x' && r.depth >= 7) {
      const dashLen = 2.4;
      const gap = 3.0;
      for (let x = r.x - r.width / 2 + 2; x < r.x + r.width / 2 - 2; x += dashLen + gap) {
        if (Math.abs(x - MAIN_ROAD_X) < MAIN_ROAD_WIDTH / 2 + 3.4) continue;
        stripeTransforms.push({ x, y: 0.062, z: r.z, sx: dashLen, sz: 0.16 });
      }
    }
  }

  for (const cw of buildCrosswalks()) {
    const count = cw.axis === 'x' ? Math.floor(cw.width / 0.92) : Math.floor(cw.depth / 0.92);
    for (let i = 0; i < count; i++) {
      if (cw.axis === 'x') {
        const sx = cw.x - cw.width / 2 + (i + 0.5) * (cw.width / count);
        stripeTransforms.push({ x: sx, y: 0.072, z: cw.z, sx: 0.46, sz: cw.depth });
      } else {
        const sz = cw.z - cw.depth / 2 + (i + 0.5) * (cw.depth / count);
        stripeTransforms.push({ x: cw.x, y: 0.072, z: sz, sx: cw.width, sz: 0.44 });
      }
    }
  }

  // Batch ALL road markings into 1 draw call!
  const unitStripeGeo = new THREE.PlaneGeometry(1, 1);
  unitStripeGeo.rotateX(-Math.PI / 2);
  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0xf4f6f8,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const stripeInst = new THREE.InstancedMesh(unitStripeGeo, stripeMat, stripeTransforms.length);
  _quat.identity();
  stripeTransforms.forEach((st, idx) => {
    _v1.set(st.x, st.y, st.z);
    _scale.set(st.sx, 1, st.sz);
    _mat4.compose(_v1, _quat, _scale);
    stripeInst.setMatrixAt(idx, _mat4);
  });
  stripeInst.instanceMatrix.needsUpdate = true;
  stripeInst.computeBoundingSphere();
  scene.add(stripeInst);

  // Secondary yellow/black speed breakers at key intersections on Main Avenue
  const bumpGeo = new THREE.BoxGeometry(0.55, 0.08, 0.6);
  const bumpMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const bumpPositions: Array<[number, number, number]> = [];
  for (const rz of [EW_ROADS_Z[1], EW_ROADS_Z[2]]) {
    for (let i = 0; i < 16; i++) {
      bumpPositions.push([MAIN_ROAD_X - 4.2 + i * 0.56, 0.06, rz + 7.2]);
    }
  }
  const bumpInst = new THREE.InstancedMesh(bumpGeo, bumpMat, bumpPositions.length);
  bumpPositions.forEach(([bx, by, bz], idx) => {
    _v1.set(bx, by, bz);
    _scale.set(1, 1, 1);
    _mat4.compose(_v1, _quat, _scale);
    bumpInst.setMatrixAt(idx, _mat4);
    _color.setHex(idx % 2 === 0 ? 0xeab308 : 0x1e2428);
    bumpInst.setColorAt(idx, _color);
  });
  bumpInst.instanceMatrix.needsUpdate = true;
  if (bumpInst.instanceColor) bumpInst.instanceColor.needsUpdate = true;
  bumpInst.computeBoundingSphere();
  scene.add(bumpInst);

  // Terracotta interlocking brick sidewalks (1 shared material + world-scaled box UVs!)
  const sharedSidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.paverMap,
    bumpMap: textures.paverBump,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.02,
  });
  for (const sw of buildSidewalks()) {
    const geo = new THREE.BoxGeometry(sw.width, 0.14, sw.depth);
    // Scale UVs in world meters so a single shared material keeps crisp brick proportions!
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, u * Math.max(1, sw.width / 2.2), v * Math.max(1, sw.depth / 2.2));
    }
    const mesh = new THREE.Mesh(geo, sharedSidewalkMat);
    mesh.position.set(sw.x, 0.07, sw.z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // ---- Interactive Residential Plots (with 5 RED SOLD Plots + Merged Borders + Corner Pegs!) ----
  const plots = buildPlots();
  const plotMeshMap = new Map<string, THREE.Mesh>();
  const labelGroup = new THREE.Group();
  scene.add(labelGroup);

  const availPlotMat = new THREE.MeshStandardMaterial({
    map: textures.plotGrassMap,
    bumpMap: textures.plotGrassBump,
    bumpScale: 0.02,
    roughness: 0.92,
  });
  const reservedPlotMat = new THREE.MeshStandardMaterial({
    map: textures.reservedGrassMap,
    bumpMap: textures.plotGrassBump,
    bumpScale: 0.015,
    roughness: 0.88,
  });
  const soldPlotMat = new THREE.MeshStandardMaterial({
    map: textures.soldGrassMap,
    bumpMap: textures.plotGrassBump,
    bumpScale: 0.02,
    roughness: 0.84,
  });
  const cornerPlotMat = new THREE.MeshStandardMaterial({
    map: textures.plotGrassMap,
    color: 0xe8f5cf,
    bumpMap: textures.plotGrassBump,
    bumpScale: 0.02,
    roughness: 0.9,
  });

  const borderVerts: number[] = [];
  const pegCoords: Array<[number, number]> = [];
  const pickablePlots: THREE.Mesh[] = [];

  for (const plot of plots) {
    const padGeo = new THREE.PlaneGeometry(plot.width - 0.14, plot.depth - 0.14);
    const mat =
      plot.status === 'sold'
        ? soldPlotMat
        : plot.status === 'reserved'
          ? reservedPlotMat
          : plot.status === 'corner'
            ? cornerPlotMat
            : availPlotMat;

    const mesh = new THREE.Mesh(padGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(plot.x, 0.088, plot.z);
    mesh.receiveShadow = true;
    mesh.userData = { plot };
    scene.add(mesh);
    pickablePlots.push(mesh);
    plotMeshMap.set(plot.id, mesh);

    // Collect plot division lines for ONE merged LineSegments draw call!
    const hw = plot.width / 2 - 0.04;
    const hd = plot.depth / 2 - 0.04;
    const yL = 0.112;
    const x0 = plot.x - hw;
    const x1 = plot.x + hw;
    const z0 = plot.z - hd;
    const z1 = plot.z + hd;
    borderVerts.push(
      x0, yL, z0, x1, yL, z0,
      x1, yL, z0, x1, yL, z1,
      x1, yL, z1, x0, yL, z1,
      x0, yL, z1, x0, yL, z0
    );

    // Survey boundary corner marker stones
    pegCoords.push([x0, z0], [x1, z1]);

    // Bold painted white plot number decal (plus SOLD stamp on red plots)
    const lTex = createPlotLabelTexture(
      plot.label,
      maxAnisotropy,
      plot.status === 'reserved',
      plot.status === 'sold'
    );
    labelTextures.push(lTex);
    const lSize = Math.min(plot.width * 0.68, plot.depth * 0.64, 6.2);
    const lMat = new THREE.MeshBasicMaterial({
      map: lTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const lMesh = new THREE.Mesh(new THREE.PlaneGeometry(lSize * 1.25, lSize), lMat);
    lMesh.rotation.x = -Math.PI / 2;
    lMesh.rotation.z = plot.textRotationY;
    lMesh.position.set(plot.x, 0.118, plot.z);
    labelGroup.add(lMesh);
  }

  // Merged plot borders (1 draw call!)
  const borderGeo = new THREE.BufferGeometry();
  borderGeo.setAttribute('position', new THREE.Float32BufferAttribute(borderVerts, 3));
  const borderLines = new THREE.LineSegments(
    borderGeo,
    new THREE.LineBasicMaterial({ color: 0x243020, transparent: true, opacity: 0.85 })
  );
  scene.add(borderLines);

  // Instanced corner plot marker stones (1 draw call!)
  const pegMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.22, 0.34, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 }),
    pegCoords.length
  );
  _quat.identity();
  _scale.set(1, 1, 1);
  pegCoords.forEach(([px, pz], idx) => {
    _v1.set(px, 0.17, pz);
    _mat4.compose(_v1, _quat, _scale);
    pegMesh.setMatrixAt(idx, _mat4);
  });
  pegMesh.instanceMatrix.needsUpdate = true;
  pegMesh.computeBoundingSphere();
  scene.add(pegMesh);

  // Hover & Selection Highlight Frames
  const createHighlightRig = (color: number, opacity: number) => {
    const g = new THREE.Group();
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
    );
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = 0.15;
    g.add(fill);
    const rim = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.5, 0.19, -0.5),
        new THREE.Vector3(0.5, 0.19, -0.5),
        new THREE.Vector3(0.5, 0.19, 0.5),
        new THREE.Vector3(-0.5, 0.19, 0.5),
      ]),
      new THREE.LineBasicMaterial({ color })
    );
    g.add(rim);
    g.visible = false;
    scene.add(g);
    return g;
  };
  const hoverHighlight = createHighlightRig(0xfef08a, 0.22);
  const selectHighlight = createHighlightRig(0xa3e635, 0.34);

  const positionHighlight = (rig: THREE.Group, plot: PlotDef | null) => {
    if (!plot) {
      rig.visible = false;
      return;
    }
    rig.visible = true;
    rig.position.set(plot.x, 0, plot.z);
    rig.scale.set(plot.width - 0.1, 1, plot.depth - 0.1);
  };

  // ---- Hero Architectural Structures & New Detailed Amenities ----
  const entranceGate = buildEntranceGate(textures, nightRefs);
  entranceGate.position.set(ESTATE_BOUNDS.gateCenterX, 0, ESTATE_BOUNDS.maxZ);
  scene.add(entranceGate);

  // Flower beds flanking entrance gate & clubhouse entry
  const gateBedL = buildFlowerBed(textures, 5.2, 2.2);
  gateBedL.position.set(ESTATE_BOUNDS.gateCenterX - 10.6, 0, ESTATE_BOUNDS.maxZ + 3.8);
  scene.add(gateBedL);
  const gateBedR = buildFlowerBed(textures, 5.2, 2.2);
  gateBedR.position.set(ESTATE_BOUNDS.gateCenterX + 10.6, 0, ESTATE_BOUNDS.maxZ + 3.8);
  scene.add(gateBedR);

  const chBedL = buildFlowerBed(textures, 4.8, 1.8);
  chBedL.position.set(CLUBHOUSE_POS.x - 6.5, 0, CLUBHOUSE_POS.z + 8.6);
  scene.add(chBedL);
  const chBedR = buildFlowerBed(textures, 4.8, 1.8);
  chBedR.position.set(CLUBHOUSE_POS.x + 6.5, 0, CLUBHOUSE_POS.z + 8.6);
  scene.add(chBedR);

  // Landscaped Entrance Corner Garden (NO plot number here!)
  const cornerGardenBed = buildFlowerBed(textures, 12.0, 2.6);
  cornerGardenBed.position.set(62, 0, 71.5);
  scene.add(cornerGardenBed);

  const clubhouse = buildClubhouse(textures, nightRefs);
  clubhouse.position.set(CLUBHOUSE_POS.x, 0, CLUBHOUSE_POS.z);
  scene.add(clubhouse);

  // Park paved walkways
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.85 });
  const walkways: Array<[number, number, number, number]> = [
    [-26, -69, 86, 2.4],
    [-60, -60, 3.2, 16],
    [-24, -62, 2.6, 18],
    [4, -61, 2.6, 14],
  ];
  for (const [wx, wz, ww, wd] of walkways) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.12, wd), pathMat);
    w.position.set(wx, 0.06, wz);
    w.receiveShadow = true;
    scene.add(w);
  }

  const gazebo = buildParkGazebo(textures);
  gazebo.position.set(GAZEBO_POS.x, 0, GAZEBO_POS.z);
  scene.add(gazebo);

  const fountain = buildParkFountain(textures, nightRefs);
  fountain.position.set(-42, 0, -69);
  scene.add(fountain);

  const playground = buildPlaygroundSet();
  playground.position.set(-34, 0, -79.2);
  scene.add(playground);

  // Dedicated Central Neighborhood Park & Kids Playground (replaces former plots 62-65)
  const centralPark = buildCentralNeighborhoodPark(
    textures,
    CENTRAL_PARK_BOUNDS.width,
    CENTRAL_PARK_BOUNDS.depth
  );
  centralPark.position.set(CENTRAL_PARK_BOUNDS.centerX, 0, CENTRAL_PARK_BOUNDS.centerZ);
  scene.add(centralPark);

  const poolComplex = buildPoolComplex(textures, nightRefs);
  poolComplex.position.set(POOL_POS.x, 0, POOL_POS.z);
  scene.add(poolComplex);

  const court = buildSportsCourt(textures);
  court.position.set(COURT_POS.x, 0, COURT_POS.z);
  scene.add(court);

  const waterTower = buildUtilityTower();
  waterTower.position.set(82, 0, -86);
  scene.add(waterTower);

  // ---- INSTANCED Footpath Seating Benches (3 draw calls for all 40+ benches!) ----
  const seatSpots = buildFootpathSeatSpots();
  const sCount = seatSpots.length;
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x875434, roughness: 0.66 });
  const benchIronMat = new THREE.MeshStandardMaterial({ color: 0x22272c, roughness: 0.36, metalness: 0.82 });

  const seatPlankInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, 0.08, 0.48), benchWoodMat, sCount);
  const backPlankInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, 0.42, 0.07), benchWoodMat, sCount);
  const benchLegInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.48, 0.46), benchIronMat, sCount * 2);
  seatPlankInst.castShadow = !isSoftwareGl;
  backPlankInst.castShadow = !isSoftwareGl;

  let legIdx = 0;
  seatSpots.forEach((bs, i) => {
    _euler.set(0, bs.rotY, 0);
    _quat.setFromEuler(_euler);
    _scale.set(1, 1, 1);

    _v1.set(bs.x, 0.56, bs.z);
    _mat4.compose(_v1, _quat, _scale);
    seatPlankInst.setMatrixAt(i, _mat4);

    _v2.set(0, 0.28, -0.22).applyQuaternion(_quat);
    _v1.set(bs.x + _v2.x, 0.56 + _v2.y, bs.z + _v2.z);
    _euler.set(-0.14, bs.rotY, 0, 'YXZ');
    const backQ = new THREE.Quaternion().setFromEuler(_euler);
    _mat4.compose(_v1, backQ, _scale);
    backPlankInst.setMatrixAt(i, _mat4);

    for (const lx of [-0.72, 0.72]) {
      _v2.set(lx, 0, 0).applyQuaternion(_quat);
      _v1.set(bs.x + _v2.x, 0.34, bs.z + _v2.z);
      _mat4.compose(_v1, _quat, _scale);
      benchLegInst.setMatrixAt(legIdx++, _mat4);
    }
  });
  for (const im of [seatPlankInst, backPlankInst, benchLegInst]) {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  }
  scene.add(seatPlankInst, backPlankInst, benchLegInst);

  // ---- INSTANCED Footpath Recycling / Trash Bins (2 draw calls!) ----
  const binSpots = buildTrashBinSpots();
  const binBodyInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.2, 0.17, 0.68, 10),
    new THREE.MeshStandardMaterial({ color: 0x2f6b47, roughness: 0.55 }),
    binSpots.length
  );
  const binRimInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10),
    benchIronMat,
    binSpots.length
  );
  _quat.identity();
  binSpots.forEach(([bx, bz], i) => {
    _scale.set(1, 1, 1);
    _v1.set(bx, 0.48, bz);
    _mat4.compose(_v1, _quat, _scale);
    binBodyInst.setMatrixAt(i, _mat4);
    _v1.set(bx, 0.84, bz);
    _mat4.compose(_v1, _quat, _scale);
    binRimInst.setMatrixAt(i, _mat4);
  });
  binBodyInst.instanceMatrix.needsUpdate = true;
  binBodyInst.computeBoundingSphere();
  binRimInst.instanceMatrix.needsUpdate = true;
  binRimInst.computeBoundingSphere();
  scene.add(binBodyInst, binRimInst);

  // Street name directional signs at major intersections
  for (const ss of buildStreetSignSpots()) {
    const sign = buildStreetSign();
    sign.position.set(ss.x, 0, ss.z);
    sign.rotation.y = ss.rotY;
    scene.add(sign);
  }

  // ---- INSTANCED Streetlights + Volumetric Beams + Bulb Halos + Garden Bollards (Zero Flicker!) ----
  const lampSpots = buildLampSpots();
  const bollardSpots = buildBollardLampSpots();

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x8d99a6, roughness: 0.34, metalness: 0.78 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.4, metalness: 0.7 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffcf75,
    emissiveIntensity: 0.06,
    roughness: 0.15,
  });
  nightRefs.lampBulbMaterials.push(lampBulbMat);

  const lCount = lampSpots.length;
  const plinthInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.18, 0.45, 7), poleMat, lCount);
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.09, 6.2, 7), poleMat, lCount);
  const armInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.48, 0.07, 0.08), poleMat, lCount);
  const headInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.12, 0.28), headMat, lCount);
  // Bulb sits cleanly BELOW head bottom (head bottom=6.40, bulb top=6.37) -> zero Z-fighting!
  const bulbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.06, 0.2), lampBulbMat, lCount);
  poleInst.castShadow = !isSoftwareGl;

  // Group for all optical night effects (hidden during midday!)
  nightPoolsGroup = new THREE.Group();
  nightPoolsGroup.visible = false;
  scene.add(nightPoolsGroup);

  // Subtle glowing bulb halo orb radiating cleanly FROM the lamp lens itself (NO harsh white cone!)
  const haloGeo = new THREE.SphereGeometry(0.42, 10, 8);
  const lampHaloInst = new THREE.InstancedMesh(haloGeo, lampHaloMat, lCount);
  lampHaloInst.renderOrder = 7;

  // Soft lifted ground spill pool safely ABOVE every road (0.052), plot (0.088), & sidewalk (0.14)!
  const poolPlaneGeo = new THREE.PlaneGeometry(1, 1);
  poolPlaneGeo.rotateX(-Math.PI / 2);
  const streetPoolsInst = new THREE.InstancedMesh(poolPlaneGeo, nightLightPoolMat, lCount);
  streetPoolsInst.renderOrder = 4;

  lampSpots.forEach((ls, i) => {
    _euler.set(0, ls.rotY, 0);
    _quat.setFromEuler(_euler);
    _scale.set(1, 1, 1);

    _v1.set(ls.x, 0.225, ls.z);
    _mat4.compose(_v1, _quat, _scale);
    plinthInst.setMatrixAt(i, _mat4);

    _v1.set(ls.x, 3.32, ls.z);
    _mat4.compose(_v1, _quat, _scale);
    poleInst.setMatrixAt(i, _mat4);

    _v2.set(0.74, 6.46, 0).applyQuaternion(_quat);
    _v1.set(ls.x + _v2.x, _v2.y, ls.z + _v2.z);
    _mat4.compose(_v1, _quat, _scale);
    armInst.setMatrixAt(i, _mat4);

    _v2.set(1.44, 6.46, 0).applyQuaternion(_quat);
    _v1.set(ls.x + _v2.x, _v2.y, ls.z + _v2.z);
    _mat4.compose(_v1, _quat, _scale);
    headInst.setMatrixAt(i, _mat4);

    _v2.set(1.44, 6.34, 0).applyQuaternion(_quat);
    _v1.set(ls.x + _v2.x, _v2.y, ls.z + _v2.z);
    _mat4.compose(_v1, _quat, _scale);
    bulbInst.setMatrixAt(i, _mat4);

    // Subtle halo orb centered directly on the glowing bulb lens
    _v2.set(1.44, 6.28, 0).applyQuaternion(_quat);
    _v1.set(ls.x + _v2.x, _v2.y, ls.z + _v2.z);
    _mat4.compose(_v1, _quat, _scale);
    lampHaloInst.setMatrixAt(i, _mat4);

    // Ground spill lifted cleanly to y=0.175 (above ALL sidewalks=0.14, plots=0.088, roads=0.052!)
    _v2.set(1.5, 0.175, 0).applyQuaternion(_quat);
    _v1.set(ls.x + _v2.x, _v2.y, ls.z + _v2.z);
    _scale.set(13.0, 1, 13.0);
    _mat4.compose(_v1, _quat, _scale);
    streetPoolsInst.setMatrixAt(i, _mat4);
  });

  for (const im of [plinthInst, poleInst, armInst, headInst, bulbInst, lampHaloInst, streetPoolsInst]) {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  }
  scene.add(plinthInst, poleInst, armInst, headInst, bulbInst);
  nightPoolsGroup.add(lampHaloInst, streetPoolsInst);

  // Real warm PointLights along key zones so asphalt, cars, benches & trees genuinely catch warm light at Night!
  const realLampCoords: Array<[number, number, number]> = [
    [MAIN_ROAD_X, 6.1, 48],
    [MAIN_ROAD_X, 6.1, 12],
    [MAIN_ROAD_X, 6.1, -28],
    [CENTRAL_PARK_BOUNDS.centerX, 5.2, CENTRAL_PARK_BOUNDS.centerZ],
    [-26, 5.8, -68],
    [4, 5.2, -70],
  ];
  for (const [lx, ly, lz] of realLampCoords) {
    const pl = new THREE.PointLight(0xffcb78, 0, 34, 1.35);
    pl.position.set(lx, ly, lz);
    scene.add(pl);
    nightRefs.nightPointLights.push(pl);
  }

  // Cozy Garden Bollard Night Lamps (with clean non-overlapping tiers, halo orb, & lifted spill!)
  const bCount = bollardSpots.length;
  const bBaseMat = new THREE.MeshStandardMaterial({ color: 0x262e35, roughness: 0.42, metalness: 0.72 });
  const bBodyInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.085, 0.095, 0.68, 8), bBaseMat, bCount);
  const bLensInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.082, 0.082, 0.24, 8), lampBulbMat, bCount);
  const bCapInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 8), bBaseMat, bCount);
  const bHaloInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), lampHaloMat, bCount);
  const bollardPoolsInst = new THREE.InstancedMesh(poolPlaneGeo, nightLightPoolMat, bCount);
  bHaloInst.renderOrder = 7;
  bollardPoolsInst.renderOrder = 4;

  _quat.identity();
  bollardSpots.forEach((bs, i) => {
    _scale.set(1, 1, 1);
    _v1.set(bs.x, 0.34, bs.z);
    _mat4.compose(_v1, _quat, _scale);
    bBodyInst.setMatrixAt(i, _mat4);

    _v1.set(bs.x, 0.8, bs.z);
    _mat4.compose(_v1, _quat, _scale);
    bLensInst.setMatrixAt(i, _mat4);

    _v1.set(bs.x, 0.95, bs.z);
    _mat4.compose(_v1, _quat, _scale);
    bCapInst.setMatrixAt(i, _mat4);

    _v1.set(bs.x, 0.8, bs.z);
    _mat4.compose(_v1, _quat, _scale);
    bHaloInst.setMatrixAt(i, _mat4);

    // Lifted safely to y=0.18 (strictly above walkways=0.12 and sidewalks=0.14!)
    _v1.set(bs.x, 0.18, bs.z);
    _scale.set(4.8, 1, 4.8);
    _mat4.compose(_v1, _quat, _scale);
    bollardPoolsInst.setMatrixAt(i, _mat4);
  });
  for (const im of [bBodyInst, bLensInst, bCapInst, bHaloInst, bollardPoolsInst]) {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  }
  scene.add(bBodyInst, bLensInst, bCapInst);
  nightPoolsGroup.add(bHaloInst, bollardPoolsInst);

  // ---- Instanced Trees (STRICTLY INSIDE the compound boundary walls!) ----
  const treeSpots = buildTreeSpots();
  const streetTrees = treeSpots.filter((t) => t.kind === 'street');
  const palmTrees = treeSpots.filter((t) => t.kind === 'palm');

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const palmLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  const buildInstancedBroadleaf = (
    spots: typeof streetTrees,
    trunkH: number,
    trunkR: number,
    crownBaseY: number,
    crownR: number,
    greens: number[]
  ) => {
    if (spots.length === 0) return;
    const trunkGeo = new THREE.CylinderGeometry(trunkR * 0.65, trunkR, trunkH, 5);
    trunkGeo.translate(0, trunkH / 2, 0);
    const trunkMesh = new THREE.InstancedMesh(trunkGeo, barkMat, spots.length);
    trunkMesh.castShadow = !isSoftwareGl;

    const lobeGeo = new THREE.DodecahedronGeometry(crownR, 0);
    const lobeMesh = new THREE.InstancedMesh(lobeGeo, leafMat, spots.length * 3);
    lobeMesh.castShadow = !isSoftwareGl;
    lobeMesh.receiveShadow = true;

    let lobeIdx = 0;
    for (let i = 0; i < spots.length; i++) {
      const t = spots[i];
      _euler.set(0, t.rotY, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(t.scale);
      _v1.set(t.x, 0.08, t.z);
      _mat4.compose(_v1, _quat, _scale);
      trunkMesh.setMatrixAt(i, _mat4);

      const offsets: Array<[number, number, number, number]> = [
        [0, crownBaseY, 0, 1.0],
        [crownR * 0.45, crownBaseY - crownR * 0.18, crownR * 0.25, 0.72],
        [-crownR * 0.42, crownBaseY - crownR * 0.22, -crownR * 0.22, 0.68],
      ];
      for (let k = 0; k < 3; k++) {
        const [ox, oy, oz, os] = offsets[k];
        _v2.set(ox, oy, oz).multiplyScalar(t.scale).applyQuaternion(_quat);
        _v1.set(t.x + _v2.x, 0.08 + _v2.y, t.z + _v2.z);
        _scale.set(t.scale * os, t.scale * os * 0.88, t.scale * os);
        _mat4.compose(_v1, _quat, _scale);
        lobeMesh.setMatrixAt(lobeIdx, _mat4);
        _color.setHex(greens[(i + k) % greens.length]);
        lobeMesh.setColorAt(lobeIdx, _color);
        lobeIdx++;
      }
    }
    trunkMesh.instanceMatrix.needsUpdate = true;
    trunkMesh.computeBoundingSphere();
    lobeMesh.instanceMatrix.needsUpdate = true;
    if (lobeMesh.instanceColor) lobeMesh.instanceColor.needsUpdate = true;
    lobeMesh.computeBoundingSphere();
    scene.add(trunkMesh, lobeMesh);
  };

  buildInstancedBroadleaf(streetTrees, 2.2, 0.16, 2.95, 1.18, [0x4f7d32, 0x5c8b39, 0x457029, 0x679440]);

  if (palmTrees.length > 0) {
    const pTrunkMesh = new THREE.InstancedMesh(buildPalmTrunkGeometry(), barkMat, palmTrees.length);
    pTrunkMesh.castShadow = !isSoftwareGl;

    const FRONDS_PER_PALM = 9;
    const frondMesh = new THREE.InstancedMesh(
      buildPalmFrondGeometry(),
      palmLeafMat,
      palmTrees.length * FRONDS_PER_PALM
    );
    frondMesh.castShadow = !isSoftwareGl;

    const palmGreens = [0x47772d, 0x558735, 0x3e6a26, 0x5e903a];
    let fIdx = 0;
    for (let i = 0; i < palmTrees.length; i++) {
      const p = palmTrees[i];
      _euler.set(0, p.rotY, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(p.scale);
      _v1.set(p.x, 0, p.z);
      _mat4.compose(_v1, _quat, _scale);
      pTrunkMesh.setMatrixAt(i, _mat4);

      _v2.set(0.32, 8.55, 0.05).multiplyScalar(p.scale).applyQuaternion(_quat);
      const topX = p.x + _v2.x;
      const topY = _v2.y;
      const topZ = p.z + _v2.z;

      for (let k = 0; k < FRONDS_PER_PALM; k++) {
        const yaw = p.rotY + (k / FRONDS_PER_PALM) * Math.PI * 2;
        const pitch = k % 2 === 0 ? -0.18 : 0.14;
        _euler.set(0, yaw, pitch, 'YXZ');
        _quat.setFromEuler(_euler);
        _scale.setScalar(p.scale * (0.95 + (k % 3) * 0.1));
        _v1.set(topX, topY, topZ);
        _mat4.compose(_v1, _quat, _scale);
        frondMesh.setMatrixAt(fIdx, _mat4);
        _color.setHex(palmGreens[(i + k) % palmGreens.length]);
        frondMesh.setColorAt(fIdx, _color);
        fIdx++;
      }
    }
    pTrunkMesh.instanceMatrix.needsUpdate = true;
    pTrunkMesh.computeBoundingSphere();
    frondMesh.instanceMatrix.needsUpdate = true;
    if (frondMesh.instanceColor) frondMesh.instanceColor.needsUpdate = true;
    frondMesh.computeBoundingSphere();
    scene.add(pTrunkMesh, frondMesh);
  }

  // Batched soft contact shadows beneath every street tree & palm (1 draw call for instant depth!)
  if (treeSpots.length > 0) {
    const tShadowGeo = new THREE.PlaneGeometry(1, 1);
    tShadowGeo.rotateX(-Math.PI / 2);
    const tShadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const tShadowInst = new THREE.InstancedMesh(tShadowGeo, tShadowMat, treeSpots.length);
    tShadowInst.renderOrder = 2;
    _quat.identity();
    treeSpots.forEach((t, i) => {
      const r = t.kind === 'palm' ? 6.2 * t.scale : 3.4 * t.scale;
      _v1.set(t.x + (t.kind === 'palm' ? 0.55 : 0.25), 0.148, t.z - (t.kind === 'palm' ? 0.45 : 0.2));
      _scale.set(r, 1, r);
      _mat4.compose(_v1, _quat, _scale);
      tShadowInst.setMatrixAt(i, _mat4);
    });
    tShadowInst.instanceMatrix.needsUpdate = true;
    tShadowInst.computeBoundingSphere();
    scene.add(tShadowInst);
  }

  // ---- Animated Vehicles & Pedestrians (with grounded contact shadows!) ----
  const trafficGroup = new THREE.Group();
  scene.add(trafficGroup);

  const vehicles = buildVehiclePaths().map((vp) => {
    const mesh = buildVehicle(vp.color, nightRefs, textures.contactShadowMap);
    trafficGroup.add(mesh);
    const pts = vp.points.map(([x, z]) => new THREE.Vector3(x, 0.06, z));
    const curve = new THREE.CatmullRomCurve3(pts);
    return { mesh, curve, length: curve.getLength(), speed: vp.speed, t: vp.initialT };
  });

  const pedestrians = buildPedestrianPaths().map((pp) => {
    const mesh = buildPedestrian(pp.shirtColor);
    trafficGroup.add(mesh);
    const s = new THREE.Vector3(pp.start[0], 0.14, pp.start[1]);
    const e = new THREE.Vector3(pp.end[0], 0.14, pp.end[1]);
    return { mesh, start: s, end: e, dist: s.distanceTo(e), speed: pp.speed, t: pp.initialT, dir: 1 };
  });

  applySunAndLighting();
  if (!isSoftwareGl) renderer.compile(scene, camera);

  // ---- Raycasting for Plot Hover & Selection ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let lastHoverCheck = 0;

  const updatePointerNDC = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  let pointerDownPos = { x: 0, y: 0 };

  const onPointerDown = (e: PointerEvent) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
    if (navMode === 'walk') {
      isWalkDragging = true;
      lastWalkDrag = { x: e.clientX, y: e.clientY };
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (navMode === 'walk') {
      if (document.pointerLockElement === renderer.domElement) {
        walkYaw -= e.movementX * 0.0022;
        walkPitch = THREE.MathUtils.clamp(walkPitch - e.movementY * 0.0022, -Math.PI * 0.42, Math.PI * 0.42);
      } else if (isWalkDragging) {
        const dx = e.clientX - lastWalkDrag.x;
        const dy = e.clientY - lastWalkDrag.y;
        lastWalkDrag = { x: e.clientX, y: e.clientY };
        walkYaw -= dx * 0.0042;
        walkPitch = THREE.MathUtils.clamp(walkPitch - dy * 0.0038, -Math.PI * 0.42, Math.PI * 0.42);
      }
      return;
    }

    const now = performance.now();
    if (now - lastHoverCheck < 55) return;
    lastHoverCheck = now;
    updatePointerNDC(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickablePlots, false);
    if (hits.length > 0) {
      positionHighlight(hoverHighlight, hits[0].object.userData.plot as PlotDef);
      renderer.domElement.style.cursor = 'pointer';
    } else {
      positionHighlight(hoverHighlight, null);
      renderer.domElement.style.cursor = 'grab';
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    isWalkDragging = false;
    if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;

    if (navMode === 'walk' && document.pointerLockElement === renderer.domElement) {
      pointer.set(0, 0);
    } else {
      updatePointerNDC(e);
    }
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickablePlots, false);
    if (hits.length > 0) {
      const plot = hits[0].object.userData.plot as PlotDef;
      positionHighlight(selectHighlight, plot);
      callbacks.onSelectPlot(plot);
    } else if (navMode === 'orbit') {
      positionHighlight(selectHighlight, null);
      callbacks.onSelectPlot(null);
    }
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  // ---- Dual Navigation State: Orbit & First-Person Walk ----
  let navMode: NavMode = 'orbit';
  let isWalkDragging = false;
  let lastWalkDrag = { x: 0, y: 0 };
  let walkYaw = 0;
  let walkPitch = -0.04;
  let walkEyeHeight = 1.72;
  let walkBobTime = 0;
  let mobileWalkInput = { dx: 0, dz: 0 };

  const colliders = buildColliders();
  const keys = new Set<string>();
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    keys.add(e.code);
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  let camTransActive = false;
  const camTargetPos = new THREE.Vector3();
  const camTargetLook = new THREE.Vector3();
  controls.addEventListener('start', () => {
    camTransActive = false;
  });

  const resolveWalkCollisions = (nx: number, nz: number, radius = 0.65): [number, number] => {
    let x = THREE.MathUtils.clamp(nx, -165, 165);
    let z = THREE.MathUtils.clamp(nz, -145, 145);
    for (const box of colliders) {
      const closestX = THREE.MathUtils.clamp(x, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(z, box.minZ, box.maxZ);
      const dx = x - closestX;
      const dz = z - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        const dist = Math.sqrt(dSq);
        if (dist > 0.0001) {
          x += (dx / dist) * (radius - dist);
          z += (dz / dist) * (radius - dist);
        } else {
          const dl = Math.abs(x - box.minX);
          const dr = Math.abs(box.maxX - x);
          const dt = Math.abs(z - box.minZ);
          const db = Math.abs(box.maxZ - z);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) x = box.minX - radius;
          else if (m === dr) x = box.maxX + radius;
          else if (m === dt) z = box.minZ - radius;
          else z = box.maxZ + radius;
        }
      }
    }
    return [x, z];
  };

  const enterWalkAt = (x: number, z: number, lookAtX: number, lookAtZ: number) => {
    camTransActive = false;
    navMode = 'walk';
    controls.enabled = false;
    walkEyeHeight = 1.72;
    const [rx, rz] = resolveWalkCollisions(x, z);
    camera.position.set(rx, walkEyeHeight, rz);
    walkYaw = Math.atan2(-(lookAtX - rx), -(lookAtZ - rz));
    walkPitch = -0.05;
    _euler.set(walkPitch, walkYaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(_euler);
    renderer.domElement.style.cursor = 'crosshair';
    callbacks.onNavModeChange('walk');
  };

  const setNavMode = (mode: NavMode) => {
    if (mode === navMode) return;
    if (mode === 'walk') {
      enterWalkAt(MAIN_ROAD_X, 68, MAIN_ROAD_X, 20);
    } else {
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
      navMode = 'orbit';
      controls.enabled = true;
      _v1.set(0, 0, -28).applyQuaternion(camera.quaternion).add(camera.position);
      _v1.y = 0;
      camTargetLook.copy(_v1);
      camTargetPos.set(camera.position.x + 8, Math.max(camera.position.y + 18, 22), camera.position.z + 24);
      camTransActive = true;
      renderer.domElement.style.cursor = 'grab';
      callbacks.onNavModeChange('orbit');
    }
  };

  const goToPreset = (presetId: string) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    if (navMode === 'walk') {
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
      navMode = 'orbit';
      controls.enabled = true;
      renderer.domElement.style.cursor = 'grab';
      callbacks.onNavModeChange('orbit');
    }
    camTargetPos.set(...preset.position);
    camTargetLook.set(...preset.target);
    camTransActive = true;
  };

  const walkToPlot = (plot: PlotDef) => {
    let sx = plot.x;
    let sz = plot.z;
    const offset = plot.depth / 2 + 4.5;
    if (plot.facing === 'North') sz -= offset;
    else if (plot.facing === 'South') sz += offset;
    else if (plot.facing === 'West') sx -= plot.width / 2 + 4.5;
    else sx += plot.width / 2 + 4.5;
    enterWalkAt(sx, sz, plot.x, plot.z);
  };

  // ---- Animation Loop ----
  let frameId = 0;
  let lastTime = performance.now();
  let disposed = false;
  let trafficVisible = true;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function stepScene(dt: number) {
    if (trafficVisible) {
      for (const v of vehicles) {
        v.t += (v.speed / v.length) * dt;
        if (v.t >= 1) v.t -= 1;
        v.curve.getPointAt(v.t, _v1);
        v.curve.getTangentAt(v.t, _v2);
        v.mesh.position.copy(_v1);
        v.mesh.lookAt(_v1.x + _v2.x, _v1.y, _v1.z + _v2.z);
      }
      for (const p of pedestrians) {
        p.t += (p.speed / p.dist) * dt * p.dir;
        if (p.t >= 1) {
          p.t = 1;
          p.dir = -1;
        } else if (p.t <= 0) {
          p.t = 0;
          p.dir = 1;
        }
        p.mesh.position.lerpVectors(p.start, p.end, p.t);
        _v1.copy(p.dir > 0 ? p.end : p.start);
        p.mesh.lookAt(_v1.x, p.mesh.position.y, _v1.z);
      }
    }

    if (navMode === 'orbit') {
      if (camTransActive) {
        const lambda = 4.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camTargetPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camTargetPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camTargetPos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camTargetLook.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camTargetLook.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camTargetLook.z, lambda, dt);
        if (
          camera.position.distanceTo(camTargetPos) < 0.25 &&
          controls.target.distanceTo(camTargetLook) < 0.25
        ) {
          camTransActive = false;
        }
      }
      controls.update();
    } else {
      let moveForward = mobileWalkInput.dz;
      let moveRight = mobileWalkInput.dx;
      if (keys.has('KeyW') || keys.has('ArrowUp')) moveForward += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveForward -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) moveRight += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) moveRight -= 1;
      if (keys.has('KeyE')) walkEyeHeight = Math.min(8.5, walkEyeHeight + dt * 3.5);
      if (keys.has('KeyQ')) walkEyeHeight = Math.max(1.3, walkEyeHeight - dt * 3.5);

      const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.15 : 1.0;
      const baseSpeed = 8.4 * sprint;
      const moving = Math.abs(moveForward) > 0.01 || Math.abs(moveRight) > 0.01;
      if (moving) {
        _v1.set(moveRight, 0, -moveForward).normalize();
        _euler.set(0, walkYaw, 0, 'YXZ');
        _v1.applyEuler(_euler);
        const [rx, rz] = resolveWalkCollisions(
          camera.position.x + _v1.x * baseSpeed * dt,
          camera.position.z + _v1.z * baseSpeed * dt
        );
        camera.position.x = rx;
        camera.position.z = rz;
        walkBobTime += dt * (sprint > 1.5 ? 12.5 : 8.2);
      }

      const bobOffset = moving ? Math.sin(walkBobTime) * 0.055 : 0;
      camera.position.y = THREE.MathUtils.damp(camera.position.y, walkEyeHeight + bobOffset, 12, dt);
      _euler.set(walkPitch, walkYaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(_euler);
    }
  }

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    stepScene(dt);
    renderer.render(scene, camera);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  renderer.render(scene, camera);
  callbacks.onReady?.();
  if (isSoftwareGl) afterDraw(tick);
  else frameId = requestAnimationFrame(tick);

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);
  window.addEventListener('resize', onResize);

  return {
    setNavMode,
    goToPreset,
    walkToPlot,
    setLighting: (preset: LightingPreset) => {
      curLightingPreset = preset;
      curAzimuth = LIGHTING_CONFIGS[preset].azimuth;
      curElevation = LIGHTING_CONFIGS[preset].elevation;
      applySunAndLighting();
      callbacks.onLightingPresetSync(curAzimuth, curElevation);
    },
    setSunAngles: (azimuthDeg: number, elevationDeg: number) => {
      curAzimuth = azimuthDeg;
      curElevation = elevationDeg;
      applySunAndLighting();
    },
    setShadowStrength: (strength: number) => {
      curShadowStrength = THREE.MathUtils.clamp(strength, 0, 1);
      applySunAndLighting();
    },
    setShowLabels: (show: boolean) => {
      labelGroup.visible = show;
    },
    setShowTraffic: (show: boolean) => {
      trafficVisible = show;
      trafficGroup.visible = show;
    },
    selectPlotById: (id: string | null) => {
      if (!id) {
        positionHighlight(selectHighlight, null);
        return;
      }
      const mesh = plotMeshMap.get(id);
      if (mesh) {
        const plot = mesh.userData.plot as PlotDef;
        positionHighlight(selectHighlight, plot);
        if (navMode === 'orbit') {
          camTargetLook.set(plot.x, 0, plot.z);
          camTargetPos.set(plot.x + 14, 24, plot.z + 28);
          camTransActive = true;
        }
      }
    },
    getPlots: () => plots,
    setWalkInput: (dx: number, dz: number) => {
      mobileWalkInput.dx = dx;
      mobileWalkInput.dz = dz;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      envTex.dispose();
      textures.dispose();
      for (const lt of labelTextures) lt.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    },
  };
}
