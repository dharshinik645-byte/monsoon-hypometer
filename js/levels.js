// Stage Definitions for G0632: Monsoon Hypsometer

const STAGES = [
  {
    id: 1,
    name: 'Stage 1: Upper Terrace Weir',
    subtitle: 'Measure the upper & lower terrace elevations, then set the sluice ring to Δh.',
    spawn: { x: 90, y: 150 },
    targetDelta: 35,
    platforms: [
      // Upper Terrace (left)
      { x: 40, y: 210, w: 320, h: 28, type: 'terrace' },
      // Mid-right terrace (after shaft)
      { x: 420, y: 210, w: 140, h: 28, type: 'terrace' },
      // Lower Paddy Floor
      { x: 180, y: 460, w: 410, h: 36, type: 'stone' },
      // Dry Weir Channel Floor (floods when sluice opens)
      { x: 590, y: 520, w: 230, h: 28, type: 'stone' },
      // Exit Terrace (right)
      { x: 820, y: 370, w: 250, h: 36, type: 'terrace' },
      // Retaining walls
      { x: 575, y: 460, w: 20, h: 88, type: 'wall' },
      { x: 815, y: 370, w: 20, h: 178, type: 'wall' },
    ],
    shafts: [
      // Vertical timber shaft from Upper Terrace down to Lower Paddy
      { x: 368, y: 210, w: 44, h: 250, label: 'Timber Shaft' },
    ],
    tubes: [
      {
        id: 'T1',
        name: 'Upper Weir Tube',
        x: 150,
        y: 146,
        elevation: 1420,
        pressure: 855.2,
        boilingPoint: 95.3,
        measured: false,
      },
      {
        id: 'T2',
        name: 'Lower Paddy Tube',
        x: 240,
        y: 396,
        elevation: 1385,
        pressure: 859.0,
        boilingPoint: 95.4,
        measured: false,
      },
    ],
    sluice: {
      x: 575,
      y: 360,
      w: 22,
      h: 100,
      open: false,
      waterPool: {
        x: 595,
        y: 520, // rises to 395 when open
        targetY: 395,
        w: 220,
        currentY: 520,
      },
      floatPlatform: {
        x: 645,
        y: 500,
        targetY: 382,
        w: 110,
        h: 18,
      },
    },
    puzzlePedestal: {
      x: 495,
      y: 406,
      w: 44,
      h: 54,
      rings: 2, // 2-digit Δh (35)
      targetCode: [3, 5],
      solved: false,
    },
    exit: {
      x: 960,
      y: 298,
      w: 48,
      h: 72,
    },
  },
  {
    id: 2,
    name: 'Stage 2: Deep Shaft Cistern',
    subtitle: 'Descend the stone shaft, measure Mid-Gallery & Cistern, and unlock the 3-ring valve.',
    spawn: { x: 85, y: 110 },
    targetDelta: 50,
    platforms: [
      // Entry Ridge
      { x: 40, y: 170, w: 230, h: 28, type: 'terrace' },
      // Mid-Gallery
      { x: 240, y: 330, w: 300, h: 26, type: 'stone' },
      // Deep Cistern Floor
      { x: 140, y: 530, w: 460, h: 36, type: 'stone' },
      // Cistern Basin Floor (right)
      { x: 600, y: 550, w: 250, h: 28, type: 'stone' },
      // Final Beacon Terrace
      { x: 850, y: 240, w: 220, h: 34, type: 'terrace' },
      // Retaining walls
      { x: 590, y: 450, w: 20, h: 128, type: 'wall' },
      { x: 840, y: 240, w: 20, h: 338, type: 'wall' },
    ],
    shafts: [
      // Upper Stone Shaft (Entry Ridge -> Mid-Gallery)
      { x: 265, y: 170, w: 44, h: 160, label: 'Upper Shaft' },
      // Deep Stone Shaft (Mid-Gallery -> Deep Cistern)
      { x: 165, y: 330, w: 44, h: 200, label: 'Deep Shaft' },
    ],
    tubes: [
      {
        id: 'T3',
        name: 'Mid-Gallery Tube',
        x: 420,
        y: 266,
        elevation: 1360,
        pressure: 861.7,
        boilingPoint: 95.5,
        measured: false,
      },
      {
        id: 'T4',
        name: 'Deep Cistern Tube',
        x: 290,
        y: 466,
        elevation: 1310,
        pressure: 867.2,
        boilingPoint: 95.7,
        measured: false,
      },
    ],
    sluice: {
      x: 590,
      y: 350,
      w: 22,
      h: 100,
      open: false,
      waterPool: {
        x: 610,
        y: 550,
        targetY: 260,
        w: 230,
        currentY: 550,
      },
      floatPlatform: {
        x: 665,
        y: 530,
        targetY: 248,
        w: 120,
        h: 18,
      },
    },
    puzzlePedestal: {
      x: 485,
      y: 476,
      w: 44,
      h: 54,
      rings: 3, // 3-digit Δh (050)
      targetCode: [0, 5, 0],
      solved: false,
    },
    runoffHazards: [
      {
        x: 215,
        y: 504,
        w: 165,
        h: 26,
        timer: 0,
        cycle: 9.0,
        warnAt: 5.5,
        surgeAt: 8.0,
      },
    ],
    exit: {
      x: 945,
      y: 168,
      w: 48,
      h: 72,
    },
  },
];
