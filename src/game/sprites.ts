import type { CatAnimState, CatId } from './types';

export type Palette = Record<string, string>;

export interface PixelMatrix {
  grid: string[];
  palette: Palette;
}

export function drawMatrix(
  ctx: CanvasRenderingContext2D,
  matrix: PixelMatrix,
  x: number,
  y: number,
  scale = 1,
  flipX = false,
  silhouetteColor?: string
): void {
  const { grid, palette } = matrix;
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  for (let r = 0; r < rows; r++) {
    const row = grid[r];
    for (let c = 0; c < cols; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const color = silhouetteColor || palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const drawX = flipX ? x + (cols - 1 - c) * scale : x + c * scale;
      ctx.fillRect(Math.round(drawX), Math.round(y + r * scale), scale, scale);
    }
  }
}

// ============================================================
// THREE PIXEL CATS (24x24 multi-frame hand-crafted matrices)
// ============================================================

const HUIZONG_PALETTE: Palette = {
  K: '#14171f', // crisp outline
  H: '#8e5128', // cowboy hat leather
  h: '#5e3215', // cowboy hat dark leather
  g: '#ba743e', // cowboy hat highlight
  b: '#3b2010', // hat band
  y: '#e8be4a', // brass buckle / buttons
  G: '#838e9e', // medium grey long fur
  d: '#596373', // dark grey fur shade
  W: '#f7f4ec', // snowy white inverted-V & chest
  s: '#d8dce3', // soft white shadow
  E: '#f2bd41', // tough amber eye
  p: '#e88b97', // pink nose
  V: '#384150', // dark grey sleeveless vest
  v: '#232a36', // vest deep fold
  r: '#ff7a90', // blush / heart
};

// 24x24 Huizong: cowboy hat, grey-white fluffy fur, inverted-V white face blaze, dark grey sleeveless vest
const HUIZONG_BASE: string[] = [
  '........................',
  '.......KKKKKKKKKK.......',
  '......KggggHHHHhhK......',
  '.....KgHHHHHHHHhhhK.....',
  '.....KbbbbbyybbbbbK.....',
  '..KKKKhhhhhhhhhhhhKKKK..',
  '.KggggHHHHHHHHHHHHhhhhK.',
  '..KKKKdGGdGGGGdGGdKKKK..',
  '....KdGGGGGGWWGGGGdK....',
  '...KGGdGGGGWWWWGGdGGK...',
  '...KGGEKGGWWWWWWKGGGK...', // eye row 10: will override E/K symmetrically below
  '...KGdGGGGWWWWWWGGdGK...',
  '...KGGsWWWWWppWWWWsGK...',
  '....KKsWWWWWWWWWWsKK....',
  '.....KdVVVWWWWVVVdK.....',
  '....KGGVVVyWWyVVVGGK....',
  '...KGGGVVVvWWvVVVGGGKK..',
  '...KGGdVVVVWWVVVVdGGdGK.',
  '...KWWKVVVyWWyVVVKWWKdGK',
  '....KK.KVVVVVVVVK.KK.KGK',
  '.......KVVvKKvVVK....KK.',
  '.......KGGK..KGGK.......',
  '......KWWWK..KWWWK......',
  '......KKKKK..KKKKK......',
];

function buildHuizongGrid(anim: CatAnimState, frame: number): string[] {
  const g = HUIZONG_BASE.map((r) => r.split(''));
  // Symmetric bright amber eyes on row 10 (cols 7-8 and 15-16)
  // Row 9: ...KGGdGGGGWWWWGGdGGK...
  // Make clear inverted-V white blaze (row 8 col 11-12, row 9 col 10-13, row 10 col 10-13, row 11 col 9-14, row 12 col 7-16)
  const setRow = (r: number, str: string) => {
    g[r] = str.split('');
  };
  if (anim === 'sleep') {
    setRow(10, '...KGGKKGGWWWWGGKKGGK...');
    setRow(11, '...KGGdGGWWWWWWGGdGGK...');
  } else if (anim === 'happy' || anim === 'play') {
    setRow(10, '...KGGKGGWWWWWWGGKGGK...');
    setRow(11, '...KGrGGWWWWWWWWGGrGK...');
  } else if (anim === 'eat') {
    setRow(10, '...KGGEKGGWWWWGGKEGGK...');
    setRow(11, '...KGGdGGWWWWWWGGdGGK...');
    setRow(12, frame % 2 === 0 ? '...KGGsWWWWppWWWWsGGK...' : '...KGGsWWWWrprWWWsGGK...');
    setRow(13, frame % 2 === 0 ? '....KKsWWWWKKWWWWsKK....' : '....KKsWWWWrprWWWsKK....');
  } else {
    // idle / walk / work with periodic blink
    const blink = anim === 'idle' && frame % 16 === 15;
    setRow(10, blink ? '...KGGKKGGWWWWGGKKGGK...' : '...KGGEKGGWWWWGGKEGGK...');
    setRow(11, '...KGGdGGWWWWWWGGdGGK...');
  }

  // Walking paw & tail bounce
  if ((anim === 'walk' || anim === 'play') && frame % 2 === 1) {
    setRow(21, '......KGGK....KGGK......');
    setRow(22, '.....KWWWK....KWWWK.....');
    setRow(23, '.....KKKKK....KKKKK.....');
    setRow(17, '...KGGdVVVVWWVVVVdGGK...');
    setRow(18, '...KWWKVVVyWWyVVVKWWKK..');
  }
  return g.map((r) => r.join(''));
}

// 24x24 Jiaojiao: snow-white round Persian face, symmetric bright golden-amber big eyes,
// bright yellow pullover banana suit with brown stem on top AND brown banana tip on chest!
const JIAOJIAO_PALETTE: Palette = {
  K: '#14171f',
  B: '#7a4b25', // banana stem brown
  b: '#4d2d14', // dark banana stem
  Y: '#ffe038', // bright banana yellow
  l: '#fff58c', // banana highlight
  y: '#e0b01c', // banana shade
  W: '#ffffff', // snow-white Persian fur
  s: '#e3e8f2', // soft pearl cheek shading
  A: '#f5a623', // bright golden-amber iris
  a: '#ffd866', // golden eye shimmer
  p: '#f294ad', // tiny pink nose
  r: '#ff8da8', // rosy cheek
};

const JIAOJIAO_BASE: string[] = [
  '..........KKKK..........',
  '.........KBBBBK.........',
  '.........KbbbbK.........',
  '.......KKKYYYYKKK.......',
  '.....KKllYYYYYYyyKK.....',
  '....KllYYKKKKKKYYyyK....',
  '...KllYKKWWWWWWKKYyyK...',
  '...KlYKWWWWWWWWWWKYyK...',
  '..KllYKWWAaWWaAWWKYyyK..', // symmetric big golden-amber eyes
  '..KllYKWWAKWWKAWWKYyyK..',
  '..KllYKWWWsWWsWWWKYyyK..',
  '..KllYKWWWWppWWWWKYyyK..',
  '...KlYKWsWWWWWWsWKYyK...',
  '...KllYKKWWWWWWKKYyyK...',
  '....KllYYKKKKKKYYyyK....',
  '...KllYYYYKBBKYYYYyyK...', // chest brown banana tip
  '...KWKYYYYKbbKYYYYKWK...',
  '...KWWKYYYYYYYYYYKWWK...',
  '....KKKllYYYYYYyyKKK....',
  '......KllYYYYYYyyK......',
  '.......KKYYYYYYKK.......',
  '........KWWKKWWK........',
  '........KWWKKWWK........',
  '........KKKKKKKK........',
];

function buildJiaojiaoGrid(anim: CatAnimState, frame: number): string[] {
  const g = JIAOJIAO_BASE.map((r) => r.split(''));
  const setRow = (r: number, str: string) => {
    g[r] = str.split('');
  };
  if (anim === 'sleep') {
    setRow(8, '..KllYKWWWWWWWWWWKYyyK..');
    setRow(9, '..KllYKWWKKWWKKWWKYyyK..');
  } else if (anim === 'happy' || anim === 'play') {
    setRow(8, '..KllYKWWKWWWWKWWKYyyK..');
    setRow(9, '..KllYKWKWWWWWKWKKYyyK..');
    setRow(10, '..KllYKWrWWssWWrWKYyyK..');
  } else if (anim === 'eat') {
    setRow(11, frame % 2 === 0 ? '..KllYKWWWWppWWWWKYyyK..' : '..KllYKWWWWrprWWWKYyyK..');
    setRow(12, frame % 2 === 0 ? '...KlYKWsWWKKWWsWKYyK...' : '...KlYKWsWrprWWsWKYyK...');
  } else {
    const blink = anim === 'idle' && frame % 18 === 17;
    if (blink) {
      setRow(8, '..KllYKWWWWWWWWWWKYyyK..');
      setRow(9, '..KllYKWWKKWWKKWWKYyyK..');
    }
  }
  if ((anim === 'walk' || anim === 'play' || anim === 'work') && frame % 2 === 1) {
    setRow(16, '..KWKKYYYYKbbKYYYYKKWK..');
    setRow(21, '.......KWWK..KWWK.......');
    setRow(22, '.......KWWK..KWWK.......');
    setRow(23, '.......KKKK..KKKK.......');
  }
  return g.map((r) => r.join(''));
}

// 24x24 Yuanbao: chubby white-base calico cat, warm brown & charcoal-grey patches on head,
// white lace ruffled collar + dark green bow tie + wooden "试吃员" taster plaque!
const YUANBAO_PALETTE: Palette = {
  K: '#14171f',
  W: '#fffdf7', // creamy white fur
  s: '#dfe4ee', // lace / shadow
  T: '#c77034', // warm brown calico patch
  t: '#964e1e', // dark warm brown
  C: '#454b57', // charcoal-grey calico patch
  c: '#2a2e38', // deep charcoal
  p: '#f28fa5', // pink nose
  r: '#ff829c', // blush / tongue
  L: '#ffffff', // crisp white lace collar
  G: '#1f7045', // dark green bow tie
  g: '#11472a', // bow tie shade
  M: '#d49a57', // wooden "试吃员" taster plaque
  m: '#7d4e21', // plaque text ink / wood border
};

const YUANBAO_BASE: string[] = [
  '........................',
  '....KKK..........KKK....',
  '...KTTTK........KCCCK...',
  '...KTtTTKKKKKKKKCCcCK...',
  '...KTTTTTTWWWWCCCCcCK...',
  '..KTTtTTTWWWWWWCCCCcCK..',
  '..KTTWWWWWWWWWWWWWWCCK..',
  '..KWWWWWWWWWWWWWWWWWWK..',
  '..KWWWKWWWWWWWWWWKWWWK..',
  '..KWWKKWWWWWWWWWWKKWWK..',
  '..KWWWrWWWWppWWWWWrWWK..',
  '..KWWWWWWWWWWWWWWrWWWK..', // cute chubby cheeks
  '...KWWsWWWWWWWWWWsWWK...',
  '..KKLLsLLGggggGLLsLLKK..', // white lace ruffle + dark green bow tie
  '.KLLsLLGGgGGGGgGGLLsLLK.',
  '..KKsWWWWKMMMMKWWWWsKK..', // wooden "试吃员" plaque hanging on chest!
  '.KWWWWWTTKMmmMKCCWWWWWK.',
  '.KWWWWTTtKMMMMKCCcWWWWK.',
  '.KWWWWWWWKKKKKKWWWWWWWK.',
  '.KWWWWWWWWWWWWWWWWWWWWK.',
  '..KWWsWWWWWWWWWWWWsWWK..',
  '...KKWWWWKWWWWKWWWWKK...',
  '.....KWWWK....KWWWK.....',
  '.....KKKKK....KKKKK.....',
];

function buildYuanbaoGrid(anim: CatAnimState, frame: number): string[] {
  const g = YUANBAO_BASE.map((r) => r.split(''));
  const setRow = (r: number, str: string) => {
    g[r] = str.split('');
  };
  if (anim === 'sleep') {
    setRow(8, '..KWWWWWWWWWWWWWWWWWWK..');
    setRow(9, '..KWWKKWWWWWWWWWWKKWWK..');
    setRow(11, '..KWWWWWWWWWWWWWWWWWWK..');
  } else if (anim === 'happy' || anim === 'play') {
    setRow(8, '..KWWWKWWWWWWWWWWKWWWK..');
    setRow(9, '..KWWKWWKWWWWWWKWWKWWK..');
    setRow(10, '..KWWrrWWWWppWWWWrrWWK..');
    setRow(11, '..KWWWWWWWWrrWWWWWWWWK..');
  } else if (anim === 'eat') {
    setRow(8, '..KWWWKWWWWWWWWWWKWWWK..');
    setRow(9, '..KWWKKWWWWWWWWWWKKWWK..');
    setRow(10, frame % 2 === 0 ? '..KWWrrWWWppppWWWrrWWK..' : '..KWWrrWWprrrrpWWrrWWK..');
    setRow(11, frame % 2 === 0 ? '..KWWWWWWWKrrKWWWWWWWK..' : '..KWWWWWWKrrrrKWWWWWWK..');
  } else {
    const blink = anim === 'idle' && frame % 15 === 14;
    if (blink) {
      setRow(8, '..KWWWWWWWWWWWWWWWWWWK..');
      setRow(9, '..KWWKKWWWWWWWWWWKKWWK..');
    } else {
      // Sparkling big foodie eyes (white highlight inside dark eye)
      setRow(8, '..KWWKWKWWWWWWWWKWKWWK..');
      setRow(9, '..KWWKKKWWWWWWWWKKKWWK..');
    }
    setRow(11, '..KWWWWWWWWWWWWWWWWWWK..');
  }

  if ((anim === 'walk' || anim === 'play') && frame % 2 === 1) {
    setRow(22, '....KWWWK......KWWWK....');
    setRow(23, '....KKKKK......KKKKK....');
  }
  return g.map((r) => r.join(''));
}

export function getCatSprite(catId: CatId, anim: CatAnimState, frame: number): PixelMatrix {
  if (catId === 'huizong') {
    return { grid: buildHuizongGrid(anim, frame), palette: HUIZONG_PALETTE };
  }
  if (catId === 'jiaojiao') {
    return { grid: buildJiaojiaoGrid(anim, frame), palette: JIAOJIAO_PALETTE };
  }
  return { grid: buildYuanbaoGrid(anim, frame), palette: YUANBAO_PALETTE };
}

// ============================================================
// 18 PIXEL FISH & EASTER EGGS (16x16 matrices)
// ============================================================

const BASE_FISH_SHAPE_SLIM = [
  '................',
  '................',
  '......KKKK......',
  '....KK1111KK....',
  '...K11122111K...',
  '.KK1112222111K..',
  'K3K11122221WKK..',
  'K33K1122221KW1K.',
  'K33K1122221111K.',
  'K3K1122222111K..',
  '.KK111222111K...',
  '...K1111111K....',
  '....KK333KK.....',
  '......KKK.......',
  '................',
  '................',
];

const BASE_FISH_SHAPE_CHUBBY = [
  '................',
  '.....KKKKKK.....',
  '...KK333333KK...',
  '..K1111111111K..',
  '.K112222221111K.',
  'K3K12222221WK11K',
  'K33K1222221KK11K',
  'K33K12222211111K',
  'K33K1222221111K.',
  'K3K1222222111K..',
  '.K1122222111K...',
  '..K11111111K....',
  '...KK3333KK.....',
  '.....KKKK.......',
  '................',
  '................',
];

const EEL_SHAPE = [
  '................',
  '................',
  '..........KKKK..',
  '........KK1111K.',
  '..KKKK.K1122WK1K',
  '.K1111KK1221KK1K',
  'K3122111221111K.',
  'K3312222211KKK..',
  '.KK1112211K.....',
  '...KKK111K......',
  '......KKK.......',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const SHRIMP_SHAPE = [
  '................',
  '....KK....KK....',
  '...K33KKKK33K...',
  '....KK1111KK....',
  '.....K1221K.....',
  '....K12221K.....',
  '...K122211K.....',
  '...K1221WK1K....',
  '....K111KK1K....',
  '.....K1111K.....',
  '....K3K..K3K....',
  '...K3K....K3K...',
  '................',
  '................',
  '................',
  '................',
];

const CRAB_SHAPE = [
  '................',
  '..KK........KK..',
  '.K11K......K11K.',
  '.K12K.KKKK.K21K.',
  '..KKK111111KKK..',
  '...K11222211K...',
  '..K11WKKKWK11K..',
  '..K1122222211K..',
  '..K1112222111K..',
  '.K3KK111111KK3K.',
  'K3K..K3KK3K..K3K',
  'KK..K3K..K3K..KK',
  '................',
  '................',
  '................',
  '................',
];

const PUFFER_SHAPE = [
  '.......K........',
  '....K.K3K.K.....',
  '...K3KK1KK3K....',
  '..K111111111K...',
  '.K31122222113K..',
  'K3112222221WK1K.',
  '.K112222221KK1K.',
  'K31122222211113K',
  '.K112222221111K.',
  '.K311222221113K.',
  '..K1112221111K..',
  '...K3KK1KK3KK...',
  '....K.K3K.K.....',
  '.......K........',
  '................',
  '................',
];

const SANDAL_SHAPE = [
  '................',
  '................',
  '.....KKKKKK.....',
  '...KK112211KK...',
  '..K1212121211K..',
  '.K121KKKKKK211K.',
  '.K12K333333K21K.',
  '.K121K3333K121K.',
  '.K1212KKKK2121K.',
  '..K1212121211K..',
  '...KK112211KK...',
  '.....KKKKKK.....',
  '................',
  '................',
  '................',
  '................',
];

const BOWL_SHAPE = [
  '................',
  '................',
  '................',
  '..KKKKKKKKKKKK..',
  '.KWWWWWWWWWWWWK.',
  '.KWW33WWWW33WWK.',
  '.KW333WWWW333WK.',
  '..KWW33WW33WWK..',
  '..KWWWW33WWWWK..',
  '...KWW3333WWK...',
  '....KWWWWWWK....',
  '....K333333K....',
  '.....KKKKKK.....',
  '................',
  '................',
  '................',
];

const LANTERN_FISH_SHAPE = [
  '...........KK...',
  '..........KLLK..',
  '.........KLWWLK.',
  '......KKKKKLLK..',
  '....KK1111KK....',
  '...K11122111K...',
  '.KK1122222111K..',
  'K3K11222221WK1K.',
  'K33K1222221KK1K.',
  'K33K1222221111K.',
  'K3K1122222111K..',
  '.KK111222111K...',
  '...K1111111K....',
  '....KK333KK.....',
  '......KKK.......',
  '................',
];

const RECIPE_BOTTLE_SHAPE = [
  '......KKKK......',
  '......K33K......',
  '......K33K......',
  '.....KKWWKK.....',
  '....KWW11WWK....',
  '...KWW1221WWK...',
  '...KW122221WK...',
  '...KW12LL21WK...',
  '...KW12LL21WK...',
  '...KW122221WK...',
  '...KWW1221WWK...',
  '...KWWW11WWWK...',
  '....KWWWWWWK....',
  '.....KKKKKK.....',
  '................',
  '................',
];

export const FISH_SPRITES: Record<string, PixelMatrix> = {
  crucian_carp: {
    grid: BASE_FISH_SHAPE_SLIM,
    palette: { K: '#14171f', 1: '#8c99a6', 2: '#cfd9e3', 3: '#687482', W: '#ffffff' },
  },
  river_shrimp: {
    grid: SHRIMP_SHAPE,
    palette: { K: '#14171f', 1: '#5db39e', 2: '#a4e3d0', 3: '#3c8575', W: '#ffffff' },
  },
  sharpbelly: {
    grid: BASE_FISH_SHAPE_SLIM,
    palette: { K: '#14171f', 1: '#95c5e8', 2: '#e8f5ff', 3: '#5a8eb8', W: '#ffffff' },
  },
  pond_loach: {
    grid: EEL_SHAPE,
    palette: { K: '#14171f', 1: '#7d6847', 2: '#b39a6f', 3: '#524229', W: '#ffffff' },
  },
  creek_crab: {
    grid: CRAB_SHAPE,
    palette: { K: '#14171f', 1: '#d9534f', 2: '#ff967a', 3: '#a3322f', W: '#ffffff' },
  },
  straw_sandal: {
    grid: SANDAL_SHAPE,
    palette: { K: '#14171f', 1: '#c79c52', 2: '#e8c479', 3: '#876028' },
  },
  bighead_carp: {
    grid: BASE_FISH_SHAPE_CHUBBY,
    palette: { K: '#14171f', 1: '#6e7e8c', 2: '#b8c7d4', 3: '#4c5966', W: '#ffffff' },
  },
  mandarin_fish: {
    grid: BASE_FISH_SHAPE_CHUBBY,
    palette: { K: '#14171f', 1: '#c49b3b', 2: '#f0d878', 3: '#735a24', W: '#ffffff' },
  },
  yellow_croaker: {
    grid: BASE_FISH_SHAPE_SLIM,
    palette: { K: '#14171f', 1: '#e6a825', 2: '#ffe46b', 3: '#b37610', W: '#ffffff' },
  },
  pufferfish: {
    grid: PUFFER_SHAPE,
    palette: { K: '#14171f', 1: '#d9b552', 2: '#fff2b2', 3: '#8f6b24', W: '#ffffff' },
  },
  taihu_whitefish: {
    grid: BASE_FISH_SHAPE_SLIM,
    palette: { K: '#14171f', 1: '#bcd8ed', 2: '#f5fbff', 3: '#7ea3c4', W: '#ffffff' },
  },
  porcelain_bowl: {
    grid: BOWL_SHAPE,
    palette: { K: '#14171f', W: '#f5f8fc', 3: '#2c68b8' },
  },
  golden_carp: {
    grid: BASE_FISH_SHAPE_CHUBBY,
    palette: { K: '#14171f', 1: '#e04838', 2: '#ffd052', 3: '#a82218', W: '#ffffff' },
  },
  moonlight_eel: {
    grid: EEL_SHAPE,
    palette: { K: '#14171f', 1: '#3d7be0', 2: '#8ae8ff', 3: '#254494', W: '#ffffff' },
  },
  jade_grouper: {
    grid: BASE_FISH_SHAPE_CHUBBY,
    palette: { K: '#14171f', 1: '#2e9e75', 2: '#88f0be', 3: '#18664b', W: '#ffffff' },
  },
  koi_king: {
    grid: BASE_FISH_SHAPE_CHUBBY,
    palette: { K: '#14171f', 1: '#ff5233', 2: '#ffe866', 3: '#ff9c1a', W: '#ffffff' },
  },
  midnight_lantern_fish: {
    grid: LANTERN_FISH_SHAPE,
    palette: { K: '#14171f', 1: '#2b3e78', 2: '#5796e8', 3: '#1c264f', L: '#ffda57', W: '#ffffff' },
  },
  secret_recipe: {
    grid: RECIPE_BOTTLE_SHAPE,
    palette: { K: '#14171f', W: '#b8e8f5', 1: '#e3b256', 2: '#fff0b8', 3: '#875126', L: '#e03e36' },
  },
};

export const ICON_SPRITES: Record<string, PixelMatrix> = {
  coin: {
    grid: [
      '..KKKK..',
      '.KyyyyK.',
      'KyLLygyK',
      'KyLyKgyK',
      'KyLyKgyK',
      'KyyggyyK',
      '.KggggK.',
      '..KKKK..',
    ],
    palette: { K: '#14171f', y: '#ffd047', L: '#fff6a8', g: '#c78816' },
  },
  fishcake: {
    grid: [
      '..KKKKKK..',
      '.K112211K.',
      'K12222221K',
      'K12322321K',
      'K12222221K',
      '.K113311K.',
      '..KKKKKK..',
    ],
    palette: { K: '#14171f', 1: '#d98926', 2: '#ffd466', 3: '#a65712' },
  },
  heart: {
    grid: [
      '.KK..KK.',
      'KrrKKrrK',
      'KrLrrrrK',
      'KrrrrrrK',
      '.KrrrrK.',
      '..KrrK..',
      '...KK...',
    ],
    palette: { K: '#14171f', r: '#ff4d6d', L: '#ffb3c1' },
  },
  alert: {
    grid: [
      '.KKK.',
      'KYYYk',
      'KYLYk',
      'KYYYk',
      '.KYk.',
      '..K..',
      '.KYk.',
      '..K..',
    ],
    palette: { K: '#14171f', k: '#14171f', Y: '#ff5247', L: '#ffe066' },
  },
};
