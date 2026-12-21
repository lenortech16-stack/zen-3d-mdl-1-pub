export type PlotStatus = 'available' | 'reserved' | 'corner' | 'amenity' | 'sold';

export interface PlotDef {
  id: string;
  label: string;
  sector: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  areaSqFt: number;
  dimensionsLabel: string;
  facing: 'North' | 'South' | 'East' | 'West';
  status: PlotStatus;
  textRotationY: number;
}

export interface RoadSegment {
  x: number;
  z: number;
  width: number;
  depth: number;
  axis: 'x' | 'z';
  isMain?: boolean;
}

export interface SidewalkRect {
  x: number;
  z: number;
  width: number;
  depth: number;
}

export interface CrosswalkDef {
  x: number;
  z: number;
  width: number;
  depth: number;
  axis: 'x' | 'z';
}

export interface TreeSpot {
  x: number;
  z: number;
  scale: number;
  kind: 'street' | 'palm';
  rotY: number;
}

export interface LampSpot {
  x: number;
  z: number;
  rotY: number;
}

export interface VehiclePath {
  points: Array<[number, number]>;
  speed: number;
  color: number;
  initialT: number;
}

export interface PedestrianPath {
  start: [number, number];
  end: [number, number];
  speed: number;
  initialT: number;
  shirtColor: number;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface BollardLampSpot {
  x: number;
  z: number;
}

export interface StreetSignSpot {
  x: number;
  z: number;
  rotY: number;
}

export interface FootpathSeatSpot {
  x: number;
  z: number;
  rotY: number;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

// Estate world bounds (meters)
export const ESTATE_BOUNDS = {
  minX: -104,
  maxX: 90,
  minZ: -94,
  maxZ: 76,
  wallHeight: 2.35,
  wallThickness: 0.45,
  gateCenterX: 34,
  gateOpeningWidth: 20,
};

export const MAIN_ROAD_X = 34;
export const MAIN_ROAD_WIDTH = 11.6;
export const MAIN_SIDEWALK_W = 1.6;

export const WEST_ROAD_X = -78;
export const WEST_ROAD_WIDTH = 7.6;
export const WEST_SIDEWALK_W = 1.2;

export const EW_ROADS_Z = [59.0, 23.0, -13.0, -49.0] as const;
export const EW_ROAD_WIDTH = 8.4;
export const EW_SIDEWALK_W = 1.3;

export const CLUBHOUSE_POS = { x: -60, z: -73.5 };
export const GAZEBO_POS = { x: -24, z: -69 };
export const POOL_POS = { x: 4, z: -72 };
export const COURT_POS = { x: 18, z: -76 };

// Dedicated Central Neighborhood Park & Kids Playground (centered inside Block A North)
export const CENTRAL_PARK_BOUNDS = {
  minX: -48.1,
  maxX: -14.9,
  minZ: 28.5,
  maxZ: 41.0,
  centerX: -31.5,
  centerZ: 34.75,
  width: 33.2,
  depth: 12.5,
};

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview',
    position: [26, 36, 120],
    target: [-8, 0, 10],
  },
  {
    id: 'gate',
    label: 'Entrance Gate',
    position: [36, 9.5, 101],
    target: [34, 3.2, 68],
  },
  {
    id: 'avenue',
    label: 'Main Avenue',
    position: [34, 10, 56],
    target: [34, 2, -28],
  },
  {
    id: 'blocks',
    label: 'Plot Blocks',
    position: [-26, 32, 62],
    target: [-32, 0, 6],
  },
  {
    id: 'park',
    label: 'Central Park',
    position: [-22, 11, 14],
    target: [-31.5, 1.0, 34.5],
  },
  {
    id: 'clubhouse',
    label: 'Clubhouse',
    position: [-28, 17, -40],
    target: [-42, 2.5, -76],
  },
  {
    id: 'topdown',
    label: 'Top Plan',
    position: [-6, 195, -4],
    target: [-6, 0, -4.1],
  },
];

function metersToFeet(m: number): number {
  return Math.round(m * 3.28084);
}

function makePlot(
  label: string,
  sector: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  facing: 'North' | 'South' | 'East' | 'West',
  status: PlotStatus,
  textRotationY = 0
): PlotDef {
  const wFt = metersToFeet(width);
  const dFt = metersToFeet(depth);
  return {
    id: `plot-${label}`,
    label,
    sector,
    x,
    z,
    width,
    depth,
    areaSqFt: Math.round((width * depth * 10.7639) / 5) * 5,
    dimensionsLabel: `${wFt} ft × ${dFt} ft`,
    facing,
    status,
    textRotationY,
  };
}

/**
 * Clean, continuous sequential plot numbering from 1 to 97 —
 * ZERO skipped numbers, ZERO duplicates, ZERO letters, and ZERO numbers on any park/green area.
 * Exactly 5 plots marked SOLD (red): 13, 54, 60, 73, 82.
 */
export function buildPlots(): PlotDef[] {
  const plots: PlotDef[] = [];

  const SOLD_PLOTS = new Set(['13', '54', '60', '73', '82']);
  const RESERVED_PLOTS = new Set(['1', '35', '47', '74', '84']);

  const westEdge = WEST_ROAD_X + WEST_ROAD_WIDTH / 2 + WEST_SIDEWALK_W; // -73.0
  const mainWestEdge = MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - MAIN_SIDEWALK_W; // 26.6
  const mainEastEdge = MAIN_ROAD_X + MAIN_ROAD_WIDTH / 2 + MAIN_SIDEWALK_W; // 41.4
  const eastWallInner = ESTATE_BOUNDS.maxX - 1.2; // 88.8
  const westWallInner = ESTATE_BOUNDS.minX + 1.2; // -102.8
  const farWestOuterRight = WEST_ROAD_X - WEST_ROAD_WIDTH / 2 - WEST_SIDEWALK_W; // -83.0
  const southWallInner = ESTATE_BOUNDS.maxZ - 0.9; // 75.1

  const r0ZMin = EW_ROADS_Z[0] + EW_ROAD_WIDTH / 2 + EW_SIDEWALK_W; // 64.5
  const r1North = EW_ROADS_Z[0] - EW_ROAD_WIDTH / 2 - EW_SIDEWALK_W; // 53.5
  const r2South = EW_ROADS_Z[1] + EW_ROAD_WIDTH / 2 + EW_SIDEWALK_W; // 28.5
  const r2North = EW_ROADS_Z[1] - EW_ROAD_WIDTH / 2 - EW_SIDEWALK_W; // 17.5
  const r3South = EW_ROADS_Z[2] + EW_ROAD_WIDTH / 2 + EW_SIDEWALK_W; // -7.5
  const r3North = EW_ROADS_Z[2] - EW_ROAD_WIDTH / 2 - EW_SIDEWALK_W; // -18.5
  const r4South = EW_ROADS_Z[3] + EW_ROAD_WIDTH / 2 + EW_SIDEWALK_W; // -43.5
  const r4North = EW_ROADS_Z[3] - EW_ROAD_WIDTH / 2 - EW_SIDEWALK_W; // -54.5
  const aMid = (r1North + r2South) / 2; // 41.0
  const bMid = (r2North + r3South) / 2; // 5.0
  const cMid = (r3North + r4South) / 2; // -31.0

  let nextNum = 1;
  const take = () => String(nextNum++);

  const pushPlot = (
    sector: string,
    x: number,
    z: number,
    w: number,
    d: number,
    facing: 'North' | 'South' | 'East' | 'West',
    isCorner = false
  ) => {
    const label = take();
    const status: PlotStatus = SOLD_PLOTS.has(label)
      ? 'sold'
      : RESERVED_PLOTS.has(label)
        ? 'reserved'
        : isCorner
          ? 'corner'
          : 'available';
    plots.push(makePlot(label, sector, x, z, w, d, facing, status, 0));
  };

  const addSequentialRow = (
    count: number,
    sector: string,
    xStart: number,
    xEnd: number,
    zMin: number,
    zMax: number,
    facing: 'North' | 'South' | 'East' | 'West',
    rightToLeft: boolean,
    cornerIndices: Set<number> = new Set()
  ) => {
    const w = (xEnd - xStart) / count;
    const d = zMax - zMin;
    const zCenter = (zMin + zMax) / 2;
    for (let i = 0; i < count; i++) {
      const col = rightToLeft ? count - 1 - i : i;
      const cx = xStart + (col + 0.5) * w;
      pushPlot(sector, cx, zCenter, w, d, facing, cornerIndices.has(i));
    }
  };

  // --- East Sector (Plots 1–15, North to South; Entrance Corner Green has NO plot number!) ---
  const eastW = eastWallInner - mainEastEdge; // 47.4
  const eastCol1X = mainEastEdge + eastW * 0.26;
  const eastCol2X = mainEastEdge + eastW * 0.75;
  const eastC1W = eastW * 0.52;
  const eastC2W = eastW * 0.48;
  const northEdge = -90.0;
  const e4Depth = r4North - northEdge;

  // Block E4 (Plots 1, 2, 3)
  pushPlot('East Sector E4', (mainEastEdge + eastWallInner) / 2, northEdge + e4Depth * 0.25, eastW, e4Depth * 0.5, 'West', true);
  pushPlot('East Sector E4', eastCol2X, r4North - e4Depth * 0.25, eastC2W, e4Depth * 0.5, 'South');
  pushPlot('East Sector E4', eastCol1X, r4North - e4Depth * 0.25, eastC1W, e4Depth * 0.5, 'West', true);

  // Block E3 (Plots 4, 5, 6, 7)
  pushPlot('East Sector E3', eastCol1X, (r4South + cMid) / 2, eastC1W, cMid - r4South, 'West', true);
  pushPlot('East Sector E3', eastCol2X, (r4South + cMid) / 2, eastC2W, cMid - r4South, 'North');
  pushPlot('East Sector E3', eastCol2X, (cMid + r3North) / 2, eastC2W, r3North - cMid, 'South');
  pushPlot('East Sector E3', eastCol1X, (cMid + r3North) / 2, eastC1W, r3North - cMid, 'West');

  // Block E2 (Plots 8, 9, 10, 11)
  pushPlot('East Sector E2', eastCol1X, (r3South + bMid) / 2, eastC1W, bMid - r3South, 'West');
  pushPlot('East Sector E2', eastCol2X, (r3South + bMid) / 2, eastC2W, bMid - r3South, 'North');
  pushPlot('East Sector E2', eastCol2X, (bMid + r2North) / 2, eastC2W, r2North - bMid, 'South');
  pushPlot('East Sector E2', eastCol1X, (bMid + r2North) / 2, eastC1W, r2North - bMid, 'West', true);

  // Block E1 (Plots 12, 13 [SOLD], 14, 15)
  pushPlot('East Sector E1', eastCol1X, (r2South + aMid) / 2, eastC1W, aMid - r2South, 'West');
  pushPlot('East Sector E1', eastCol2X, (r2South + aMid) / 2, eastC2W, aMid - r2South, 'North');
  pushPlot('East Sector E1', eastCol2X, (aMid + r1North) / 2, eastC2W, r1North - aMid, 'South');
  pushPlot('East Sector E1', eastCol1X, (aMid + r1North) / 2, eastC1W, r1North - aMid, 'West', true);

  // --- West Main Sector: Block C (Plots 16–35) ---
  addSequentialRow(10, 'Block C · North', westEdge, mainWestEdge, r4South, cMid, 'North', true, new Set([0, 9]));
  addSequentialRow(10, 'Block C · South', westEdge, mainWestEdge, cMid, r3North, 'South', false, new Set([0, 9]));

  // --- Block B (Plots 36–57) ---
  addSequentialRow(11, 'Block B · North', westEdge, mainWestEdge, r3South, bMid, 'North', true, new Set([0, 10]));
  addSequentialRow(11, 'Block B · South', westEdge, mainWestEdge, bMid, r2North, 'South', false, new Set([0, 10]));

  // --- Block A · North (Plots 58–61 East of Central Park, then 62–64 West of Central Park) ---
  // Central Park & Kids Playground occupies -48.1 .. -14.9 with NO plot number!
  addSequentialRow(4, 'Block A · North', CENTRAL_PARK_BOUNDS.maxX, mainWestEdge, r2South, aMid, 'North', true, new Set([0]));
  addSequentialRow(3, 'Block A · North', westEdge, CENTRAL_PARK_BOUNDS.minX, r2South, aMid, 'North', true, new Set([2]));

  // --- Block A · South (Plots 65–74) ---
  addSequentialRow(10, 'Block A · South', westEdge, mainWestEdge, aMid, r1North, 'South', false, new Set([0, 9]));

  // --- South Wall Row (Plots 75–84) ---
  addSequentialRow(10, 'South Wall Row', westEdge, mainWestEdge - 4, r0ZMin, southWallInner, 'North', true, new Set([0, 9]));

  // --- West Enclave across connector road (Plots 85–97) ---
  const fwW = farWestOuterRight - westWallInner;
  const fwCx = (westWallInner + farWestOuterRight) / 2;
  const fwBands: Array<[number, number, boolean]> = [
    [r0ZMin, southWallInner, true],
    [aMid, r1North, false],
    [r2South, aMid, false],
    [bMid, r2North, false],
    [r3South, bMid, false],
    [cMid, r3North, false],
    [r4South, cMid, false],
  ];
  for (const [z0, z1, single] of fwBands) {
    const h = z1 - z0;
    if (single) {
      pushPlot('West Enclave', fwCx, (z0 + z1) / 2, fwW, h, 'East', true);
    } else {
      pushPlot('West Enclave', fwCx + fwW * 0.25, (z0 + z1) / 2, fwW * 0.5, h, 'East');
      pushPlot('West Enclave', fwCx - fwW * 0.25, (z0 + z1) / 2, fwW * 0.5, h, 'East');
    }
  }

  return plots;
}

export function buildRoads(): RoadSegment[] {
  const roads: RoadSegment[] = [
    {
      x: MAIN_ROAD_X,
      z: 18,
      width: MAIN_ROAD_WIDTH,
      depth: 214,
      axis: 'z',
      isMain: true,
    },
    {
      x: WEST_ROAD_X,
      z: 5,
      width: WEST_ROAD_WIDTH,
      depth: 130,
      axis: 'z',
    },
  ];
  for (const rz of EW_ROADS_Z) {
    roads.push({ x: -7, z: rz, width: 192, depth: EW_ROAD_WIDTH, axis: 'x' });
  }
  roads.push({ x: 4, z: -89, width: 168, depth: 5.5, axis: 'x' });
  return roads;
}

export function buildSidewalks(): SidewalkRect[] {
  const list: SidewalkRect[] = [];
  const mainLeft = MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - MAIN_SIDEWALK_W / 2;
  const mainRight = MAIN_ROAD_X + MAIN_ROAD_WIDTH / 2 + MAIN_SIDEWALK_W / 2;
  list.push({ x: mainLeft, z: 10, width: MAIN_SIDEWALK_W, depth: 198 });
  list.push({ x: mainRight, z: 10, width: MAIN_SIDEWALK_W, depth: 198 });
  list.push({ x: WEST_ROAD_X - WEST_ROAD_WIDTH / 2 - WEST_SIDEWALK_W / 2, z: 5, width: WEST_SIDEWALK_W, depth: 124 });
  list.push({ x: WEST_ROAD_X + WEST_ROAD_WIDTH / 2 + WEST_SIDEWALK_W / 2, z: 5, width: WEST_SIDEWALK_W, depth: 124 });
  for (const rz of EW_ROADS_Z) {
    list.push({ x: -7, z: rz - EW_ROAD_WIDTH / 2 - EW_SIDEWALK_W / 2, width: 192, depth: EW_SIDEWALK_W });
    list.push({ x: -7, z: rz + EW_ROAD_WIDTH / 2 + EW_SIDEWALK_W / 2, width: 192, depth: EW_SIDEWALK_W });
  }
  return list;
}

export function buildCrosswalks(): CrosswalkDef[] {
  const list: CrosswalkDef[] = [];
  for (const rz of EW_ROADS_Z) {
    list.push({ x: MAIN_ROAD_X, z: rz + EW_ROAD_WIDTH / 2 + 1.5, width: MAIN_ROAD_WIDTH - 0.8, depth: 2.5, axis: 'x' });
    list.push({ x: MAIN_ROAD_X, z: rz - EW_ROAD_WIDTH / 2 - 1.5, width: MAIN_ROAD_WIDTH - 0.8, depth: 2.5, axis: 'x' });
    list.push({ x: MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 1.5, z: rz, width: 2.5, depth: EW_ROAD_WIDTH - 0.8, axis: 'z' });
    list.push({ x: MAIN_ROAD_X + MAIN_ROAD_WIDTH / 2 + 1.5, z: rz, width: 2.5, depth: EW_ROAD_WIDTH - 0.8, axis: 'z' });
    list.push({ x: WEST_ROAD_X + WEST_ROAD_WIDTH / 2 + 1.3, z: rz, width: 2.1, depth: EW_ROAD_WIDTH - 1.0, axis: 'z' });
    list.push({ x: WEST_ROAD_X, z: rz + EW_ROAD_WIDTH / 2 + 1.3, width: WEST_ROAD_WIDTH - 0.8, depth: 2.1, axis: 'x' });
  }
  return list;
}

/**
 * Trees strictly INSIDE the compound boundary walls (no trees outside the layout!)
 */
export function buildTreeSpots(): TreeSpot[] {
  const spots: TreeSpot[] = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const mainGapMin = MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 3.6;
  const mainGapMax = MAIN_ROAD_X + MAIN_ROAD_WIDTH / 2 + 3.6;
  const westGapMin = WEST_ROAD_X - WEST_ROAD_WIDTH / 2 - 2.6;
  const westGapMax = WEST_ROAD_X + WEST_ROAD_WIDTH / 2 + 2.6;

  // Ornamental street trees along internal residential sidewalks
  for (const rz of EW_ROADS_Z) {
    const northSidewalkZ = rz - EW_ROAD_WIDTH / 2 - 0.72;
    const southSidewalkZ = rz + EW_ROAD_WIDTH / 2 + 0.72;
    for (let x = -94; x <= 84; x += 10.5) {
      if ((x > mainGapMin && x < mainGapMax) || (x > westGapMin && x < westGapMax)) continue;
      // Leave clear entry opening to the Central Neighborhood Park
      if (rz === EW_ROADS_Z[1] && Math.abs(x - CENTRAL_PARK_BOUNDS.centerX) < 4.5) continue;
      spots.push({
        x: x + (rand() - 0.5) * 0.5,
        z: northSidewalkZ,
        scale: 0.9 + rand() * 0.25,
        kind: 'street',
        rotY: rand() * Math.PI * 2,
      });
      if (!(rz === EW_ROADS_Z[1] && Math.abs(x - CENTRAL_PARK_BOUNDS.centerX) < 4.5)) {
        spots.push({
          x: x + (rand() - 0.5) * 0.5,
          z: southSidewalkZ,
          scale: 0.9 + rand() * 0.25,
          kind: 'street',
          rotY: rand() * Math.PI * 2,
        });
      }
    }
  }

  // Ornamental palms strictly INSIDE the compound walls (entrance corners, south wall, rear park)
  const insidePalms: Array<[number, number, number]> = [
    [18, 70, 1.12],
    [22.2, 69, 1.05],
    [45.5, 70, 1.15],
    [54, 70, 1.05],
    [68, 70, 1.08],
    [-12, 72, 1.08],
    [-38, 72.5, 1.02],
    [-64, 72, 1.12],
    [-90, 72, 1.05],
  ];
  for (const [x, z, s] of insidePalms) {
    spots.push({ x, z, scale: s, kind: 'palm', rotY: rand() * Math.PI * 2 });
  }

  // Palm grove lining the rear northern amenity park wall (strictly inside!)
  for (let x = -96; x <= 26; x += 9.5) {
    spots.push({
      x: x + (rand() - 0.5) * 1.8,
      z: -86 + (rand() - 0.5) * 1.5,
      scale: 0.95 + rand() * 0.3,
      kind: 'palm',
      rotY: rand() * Math.PI * 2,
    });
  }

  // Decorative palms around Clubhouse & Pool
  const parkPalms: Array<[number, number]> = [
    [-76, -63], [-74, -77], [-46, -63], [-44, -80], [-14, -60], [-10, -82], [22, -59], [28, -62],
  ];
  for (const [x, z] of parkPalms) {
    spots.push({ x, z, scale: 1.0 + rand() * 0.28, kind: 'palm', rotY: rand() * Math.PI * 2 });
  }

  return spots;
}

export function buildLampSpots(): LampSpot[] {
  const lamps: LampSpot[] = [];

  for (let z = 68; z >= -82; z -= 20) {
    lamps.push({ x: MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 1.1, z, rotY: 0 });
    lamps.push({ x: MAIN_ROAD_X + MAIN_ROAD_WIDTH / 2 + 1.1, z: z - 10, rotY: Math.PI });
  }

  for (let rIdx = 0; rIdx < EW_ROADS_Z.length; rIdx++) {
    const rz = EW_ROADS_Z[rIdx];
    for (let x = -92; x <= 82; x += 22) {
      if (Math.abs(x - MAIN_ROAD_X) < 9.5) continue;
      if (Math.abs(x - WEST_ROAD_X) < 6.5) continue;
      const isNorth = ((Math.round(x / 22) + rIdx) & 1) === 0;
      lamps.push({
        x,
        z: isNorth ? rz - EW_ROAD_WIDTH / 2 - 0.85 : rz + EW_ROAD_WIDTH / 2 + 0.85,
        rotY: isNorth ? -Math.PI / 2 : Math.PI / 2,
      });
    }
  }

  for (let z = 44; z >= -42; z -= 24) {
    lamps.push({ x: WEST_ROAD_X - WEST_ROAD_WIDTH / 2 - 0.85, z, rotY: 0 });
  }

  lamps.push({ x: MAIN_ROAD_X - 8.5, z: 86, rotY: 0 });
  lamps.push({ x: MAIN_ROAD_X + 8.5, z: 86, rotY: Math.PI });
  lamps.push({ x: MAIN_ROAD_X - 8.5, z: 100, rotY: 0 });
  lamps.push({ x: MAIN_ROAD_X + 8.5, z: 100, rotY: Math.PI });

  lamps.push({ x: -70, z: -56, rotY: Math.PI / 2 });
  lamps.push({ x: -48, z: -56, rotY: Math.PI / 2 });
  lamps.push({ x: -12, z: -56, rotY: Math.PI / 2 });
  lamps.push({ x: 14, z: -56, rotY: Math.PI / 2 });

  return lamps;
}

export function buildBollardLampSpots(): BollardLampSpot[] {
  const spots: BollardLampSpot[] = [];

  for (let z = 80; z <= 98; z += 6) {
    spots.push({ x: MAIN_ROAD_X - 6.8, z });
    spots.push({ x: MAIN_ROAD_X + 6.8, z });
  }
  for (let x = -66; x <= 14; x += 8) {
    spots.push({ x, z: -67.3 });
    spots.push({ x, z: -70.7 });
  }
  for (let z = -55; z >= -64; z -= 4.5) {
    spots.push({ x: CLUBHOUSE_POS.x - 2.1, z });
    spots.push({ x: CLUBHOUSE_POS.x + 2.1, z });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    spots.push({ x: GAZEBO_POS.x + Math.cos(a) * 5.8, z: GAZEBO_POS.z + Math.sin(a) * 5.8 });
  }
  spots.push({ x: POOL_POS.x - 8.2, z: POOL_POS.z - 5.6 });
  spots.push({ x: POOL_POS.x + 8.2, z: POOL_POS.z - 5.6 });
  spots.push({ x: POOL_POS.x - 8.2, z: POOL_POS.z + 5.6 });
  spots.push({ x: POOL_POS.x + 8.2, z: POOL_POS.z + 5.6 });

  for (const dx of [-13.6, -9.2, 9.2, 13.6]) {
    spots.push({ x: CENTRAL_PARK_BOUNDS.centerX + dx, z: CENTRAL_PARK_BOUNDS.minZ + 1.0 });
  }

  return spots;
}

export function buildStreetSignSpots(): StreetSignSpot[] {
  return [
    { x: MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 1.5, z: EW_ROADS_Z[0] - EW_ROAD_WIDTH / 2 - 1.5, rotY: 0 },
    { x: MAIN_ROAD_X + MAIN_ROAD_WIDTH / 2 + 1.5, z: EW_ROADS_Z[1] + EW_ROAD_WIDTH / 2 + 1.5, rotY: Math.PI },
    { x: MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 1.5, z: EW_ROADS_Z[2] - EW_ROAD_WIDTH / 2 - 1.5, rotY: 0 },
    { x: MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 1.5, z: EW_ROADS_Z[3] - EW_ROAD_WIDTH / 2 - 1.5, rotY: 0 },
    { x: WEST_ROAD_X + WEST_ROAD_WIDTH / 2 + 1.3, z: EW_ROADS_Z[0] - EW_ROAD_WIDTH / 2 - 1.3, rotY: 0 },
  ];
}

export function buildFootpathSeatSpots(): FootpathSeatSpot[] {
  const seats: FootpathSeatSpot[] = [];

  for (let z = 44; z >= -36; z -= 18) {
    if (EW_ROADS_Z.some((rz) => Math.abs(z - rz) < 8.5)) continue;
    seats.push({ x: MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 1.15, z, rotY: Math.PI / 2 });
    seats.push({ x: MAIN_ROAD_X + MAIN_ROAD_WIDTH / 2 + 1.15, z, rotY: -Math.PI / 2 });
  }

  for (const rz of EW_ROADS_Z) {
    const northEdgeZ = rz - EW_ROAD_WIDTH / 2 - 0.95;
    const southEdgeZ = rz + EW_ROAD_WIDTH / 2 + 0.95;
    for (const bx of [-58, -32, -4, 16, 56, 74]) {
      if (Math.abs(bx - MAIN_ROAD_X) < 10) continue;
      if (rz === EW_ROADS_Z[1] && Math.abs(bx - CENTRAL_PARK_BOUNDS.centerX) < 6) continue;
      seats.push({ x: bx, z: southEdgeZ, rotY: Math.PI });
      if (bx > -50 && bx < 10) {
        seats.push({ x: bx + 8, z: northEdgeZ, rotY: 0 });
      }
    }
  }

  // Rear park promenade benches
  seats.push({ x: -46, z: -67.8, rotY: 0 });
  seats.push({ x: -34, z: -67.8, rotY: 0 });
  seats.push({ x: -14, z: -67.8, rotY: 0 });
  seats.push({ x: -10, z: -57.2, rotY: Math.PI });
  seats.push({ x: -38, z: -57.2, rotY: Math.PI });

  // Entrance corner landscaped garden benches (NO plot number here!)
  seats.push({ x: 52, z: 68, rotY: 0 });
  seats.push({ x: 60, z: 68, rotY: 0 });

  return seats;
}

export function buildTrashBinSpots(): Array<[number, number]> {
  return [
    [MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 1.25, 42.2],
    [MAIN_ROAD_X + MAIN_ROAD_WIDTH / 2 + 1.25, 42.2],
    [MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 1.25, 6.2],
    [MAIN_ROAD_X + MAIN_ROAD_WIDTH / 2 + 1.25, 6.2],
    [MAIN_ROAD_X - MAIN_ROAD_WIDTH / 2 - 1.25, -30.2],
    [-33.6, EW_ROADS_Z[1] + EW_ROAD_WIDTH / 2 + 0.95],
    [-19.5, EW_ROADS_Z[1] + EW_ROAD_WIDTH / 2 + 0.95],
    [-46.2, -67.8],
    [-15.8, -67.8],
  ];
}

export function buildVehiclePaths(): VehiclePath[] {
  return [
    {
      points: [
        [MAIN_ROAD_X + 2.8, 108],
        [MAIN_ROAD_X + 2.8, 60],
        [MAIN_ROAD_X + 2.8, -50],
        [MAIN_ROAD_X + 2.8, -86],
      ],
      speed: 8.2,
      color: 0xf4f6f8,
      initialT: 0.16,
    },
    {
      points: [
        [MAIN_ROAD_X - 2.8, -84],
        [MAIN_ROAD_X - 2.8, 0],
        [MAIN_ROAD_X - 2.8, 68],
        [MAIN_ROAD_X - 2.8, 108],
      ],
      speed: 7.4,
      color: 0x4b5563,
      initialT: 0.35,
    },
    {
      points: [
        [MAIN_ROAD_X + 2.8, 108],
        [MAIN_ROAD_X + 2.8, -86],
      ],
      speed: 6.8,
      color: 0xb9382c,
      initialT: 0.72,
    },
    {
      points: [
        [-88, EW_ROADS_Z[0] - 2.0],
        [82, EW_ROADS_Z[0] - 2.0],
      ],
      speed: 6.4,
      color: 0xebeef2,
      initialT: 0.25,
    },
    {
      points: [
        [80, EW_ROADS_Z[1] + 2.0],
        [-88, EW_ROADS_Z[1] + 2.0],
      ],
      speed: 6.0,
      color: 0xcbd5e1,
      initialT: 0.42,
    },
    {
      points: [
        [-88, EW_ROADS_Z[2] - 2.0],
        [80, EW_ROADS_Z[2] - 2.0],
      ],
      speed: 5.8,
      color: 0x2f3b48,
      initialT: 0.58,
    },
    {
      points: [
        [76, EW_ROADS_Z[3] + 2.0],
        [-88, EW_ROADS_Z[3] + 2.0],
      ],
      speed: 5.2,
      color: 0xd6cfc2,
      initialT: 0.3,
    },
  ];
}

export function buildPedestrianPaths(): PedestrianPath[] {
  return [
    { start: [27.4, 52], end: [27.4, 29], speed: 1.25, initialT: 0.2, shirtColor: 0xd94848 },
    { start: [27.4, 29], end: [27.4, 52], speed: 1.15, initialT: 0.65, shirtColor: 0x2563eb },
    { start: [40.6, 48], end: [40.6, 16], speed: 1.2, initialT: 0.4, shirtColor: 0xf59e0b },
    { start: [-28, -56], end: [-4, -56], speed: 1.05, initialT: 0.3, shirtColor: 0x059669 },
    { start: [-48, -62], end: [-24, -62], speed: 1.1, initialT: 0.7, shirtColor: 0xe11d48 },
  ];
}

export function buildColliders(): ColliderBox[] {
  const { minX, maxX, minZ, maxZ, gateCenterX, gateOpeningWidth } = ESTATE_BOUNDS;
  const wallHalf = 1.1;
  return [
    { minX: minX - wallHalf, maxX: minX + wallHalf, minZ: minZ - 2, maxZ: maxZ + 2 },
    { minX: maxX - wallHalf, maxX: maxX + wallHalf, minZ: minZ - 2, maxZ: maxZ + 2 },
    { minX: minX - 2, maxX: maxX + 2, minZ: minZ - wallHalf, maxZ: minZ + wallHalf },
    { minX: minX - 2, maxX: gateCenterX - gateOpeningWidth / 2 + 1.5, minZ: maxZ - wallHalf, maxZ: maxZ + wallHalf },
    { minX: gateCenterX + gateOpeningWidth / 2 - 1.5, maxX: maxX + 2, minZ: maxZ - wallHalf, maxZ: maxZ + wallHalf },
    { minX: 22.8, maxX: 25.8, minZ: 74.2, maxZ: 78.2 },
    { minX: 42.2, maxX: 45.2, minZ: 74.2, maxZ: 78.2 },
    {
      minX: CLUBHOUSE_POS.x - 10.2,
      maxX: CLUBHOUSE_POS.x + 10.2,
      minZ: CLUBHOUSE_POS.z - 6.8,
      maxZ: CLUBHOUSE_POS.z + 6.8,
    },
    {
      minX: POOL_POS.x - 7.5,
      maxX: POOL_POS.x + 7.5,
      minZ: POOL_POS.z - 4.2,
      maxZ: POOL_POS.z + 4.2,
    },
  ];
}
