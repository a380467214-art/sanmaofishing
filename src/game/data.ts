import type {
  BilingualText,
  CatId,
  DecorItem,
  FishSpecies,
  Lang,
  Rarity,
  RodItem,
} from './types';

export const FISH_SPECIES: FishSpecies[] = [
  // Common (6)
  {
    id: 'crucian_carp',
    name: { zh: '小鲫鱼', en: 'Crucian Carp' },
    desc: {
      zh: '老街河里最常见的小家伙，煎成鱼饼外酥里嫩！',
      en: 'Old street river staple. Crispy golden perfection on the griddle!',
    },
    rarity: 'common',
    minCm: 10,
    maxCm: 24,
    baseCoins: 14,
    hungerGain: 18,
    moodGain: 8,
    affectionGain: 10,
    difficulty: 2,
  },
  {
    id: 'river_shrimp',
    name: { zh: '青壳河虾', en: 'River Shrimp' },
    desc: {
      zh: '蹦蹦跳跳的小河虾，圆宝一口能嗦三只。',
      en: 'Bouncy freshwater shrimp. Yuanbao slurps three in one bite.',
    },
    rarity: 'common',
    minCm: 4,
    maxCm: 11,
    baseCoins: 12,
    hungerGain: 14,
    moodGain: 10,
    affectionGain: 10,
    difficulty: 2,
    preferredTime: 'morning',
  },
  {
    id: 'sharpbelly',
    name: { zh: '银白条鱼', en: 'Silver Sharpbelly' },
    desc: {
      zh: '晨光下像银针一样闪闪发亮的小鱼。',
      en: 'Shimmers like a silver needle under the morning sun.',
    },
    rarity: 'common',
    minCm: 9,
    maxCm: 20,
    baseCoins: 15,
    hungerGain: 16,
    moodGain: 9,
    affectionGain: 11,
    difficulty: 3,
    preferredTime: 'morning',
  },
  {
    id: 'pond_loach',
    name: { zh: '滑溜泥鳅', en: 'Slippery Loach' },
    desc: {
      zh: '滑不溜秋差点从灰总爪子里逃走！',
      en: 'So slippery it nearly escaped Huizong’s paws!',
    },
    rarity: 'common',
    minCm: 12,
    maxCm: 26,
    baseCoins: 18,
    hungerGain: 20,
    moodGain: 8,
    affectionGain: 12,
    difficulty: 3,
  },
  {
    id: 'creek_crab',
    name: { zh: '石缝小蟹', en: 'Creek Crab' },
    desc: {
      zh: '举着小钳子耀武扬威，娇娇觉得它很像在打算盘。',
      en: 'Waves tiny claws boldly. Jiaojiao thinks it looks like an abacus.',
    },
    rarity: 'common',
    minCm: 6,
    maxCm: 14,
    baseCoins: 20,
    hungerGain: 15,
    moodGain: 14,
    affectionGain: 13,
    difficulty: 3,
    preferredTime: 'sunset',
  },
  {
    id: 'straw_sandal',
    name: { zh: '旧草鞋', en: 'Old Straw Sandal' },
    desc: {
      zh: '趣味彩蛋！不知哪位老街坊掉河里的草鞋，洗洗还能当古董卖给杂货铺。',
      en: 'Easter egg! Someone’s antique straw sandal—curio shop buys it anyway!',
    },
    rarity: 'common',
    isEasterEgg: true,
    minCm: 22,
    maxCm: 28,
    baseCoins: 16,
    hungerGain: 2,
    moodGain: 16,
    affectionGain: 12,
    difficulty: 1,
  },

  // Rare (6)
  {
    id: 'bighead_carp',
    name: { zh: '胖头鲢鱼', en: 'Bighead Carp' },
    desc: {
      zh: '圆滚滚的河中大块头，做成鱼饼能卖一整个早市。',
      en: 'Plump river giant—enough fish-cake batter for the whole morning.',
    },
    rarity: 'rare',
    minCm: 28,
    maxCm: 56,
    baseCoins: 38,
    hungerGain: 32,
    moodGain: 15,
    affectionGain: 22,
    difficulty: 5,
  },
  {
    id: 'mandarin_fish',
    name: { zh: '江南鳜鱼', en: 'Mandarin Fish' },
    desc: {
      zh: '“桃花流水鳜鱼肥”，肉质鲜美得让圆宝直冒星星眼。',
      en: 'Famed Jiangnan delicacy—makes Yuanbao’s eyes turn starry.',
    },
    rarity: 'rare',
    minCm: 22,
    maxCm: 48,
    baseCoins: 46,
    hungerGain: 30,
    moodGain: 20,
    affectionGain: 25,
    difficulty: 5,
    preferredTime: 'morning',
  },
  {
    id: 'yellow_croaker',
    name: { zh: '大黄鱼', en: 'Yellow Croaker' },
    desc: {
      zh: '金灿灿的大黄鱼！娇娇看到它的身价立马翻开小账本。',
      en: 'Gleaming golden croaker! Jiaojiao opens her ledger immediately.',
    },
    rarity: 'rare',
    minCm: 25,
    maxCm: 52,
    baseCoins: 52,
    hungerGain: 30,
    moodGain: 22,
    affectionGain: 26,
    difficulty: 6,
    preferredTime: 'sunset',
  },
  {
    id: 'pufferfish',
    name: { zh: '鼓气河豚', en: 'Pufferfish' },
    desc: {
      zh: '一生气就鼓成圆球，灰总说它跟抢不到鱼饼的圆宝一模一样。',
      en: 'Puffs into a spiky ball—Huizong says it looks just like a grumpy Yuanbao.',
    },
    rarity: 'rare',
    minCm: 14,
    maxCm: 30,
    baseCoins: 48,
    hungerGain: 22,
    moodGain: 26,
    affectionGain: 26,
    difficulty: 6,
  },
  {
    id: 'taihu_whitefish',
    name: { zh: '太湖银白鱼', en: 'Taihu Whitefish' },
    desc: {
      zh: '晚霞映照下如丝绸般银白，江南老街的招牌鲜味。',
      en: 'Silky silver shimmer at dusk—the pride of Jiangnan riverside stalls.',
    },
    rarity: 'rare',
    minCm: 24,
    maxCm: 46,
    baseCoins: 44,
    hungerGain: 28,
    moodGain: 18,
    affectionGain: 24,
    difficulty: 5,
    preferredTime: 'sunset',
  },
  {
    id: 'porcelain_bowl',
    name: { zh: '青花小瓷碗', en: 'Blue Porcelain Bowl' },
    desc: {
      zh: '趣味彩蛋！河底捞出的民国青花碗，娇娇眼睛放光说值大钱！',
      en: 'Easter egg! Vintage blue-and-white bowl from the riverbed—worth good coin!',
    },
    rarity: 'rare',
    isEasterEgg: true,
    minCm: 12,
    maxCm: 18,
    baseCoins: 65,
    hungerGain: 5,
    moodGain: 24,
    affectionGain: 24,
    difficulty: 4,
  },

  // Epic (3)
  {
    id: 'golden_carp',
    name: { zh: '鎏金红鲤', en: 'Gilded Red Carp' },
    desc: {
      zh: '鳞片像落日余晖般红金交织，路过游客纷纷拍照打卡。',
      en: 'Scales burn like sunset gold—strolling tourists gather to admire it.',
    },
    rarity: 'epic',
    minCm: 38,
    maxCm: 74,
    baseCoins: 95,
    hungerGain: 45,
    moodGain: 32,
    affectionGain: 42,
    difficulty: 7,
    preferredTime: 'sunset',
  },
  {
    id: 'moonlight_eel',
    name: { zh: '幽蓝月光鳗', en: 'Moonlight Eel' },
    desc: {
      zh: '只在暖灯夜市悄然浮现的荧光长鳗，像一条流动的星河。',
      en: 'Glides out beneath night lanterns like a ribbon of starlight.',
    },
    rarity: 'epic',
    minCm: 50,
    maxCm: 98,
    baseCoins: 112,
    hungerGain: 42,
    moodGain: 36,
    affectionGain: 46,
    difficulty: 8,
    preferredTime: 'night',
  },
  {
    id: 'jade_grouper',
    name: { zh: '翡翠石斑', en: 'Jade Grouper' },
    desc: {
      zh: '通体泛着江南青瓦般的玉色光泽，力气大得很！',
      en: 'Gleams like Jiangnan jade roof tiles—puts up a heroic fight!',
    },
    rarity: 'epic',
    minCm: 36,
    maxCm: 72,
    baseCoins: 105,
    hungerGain: 48,
    moodGain: 30,
    affectionGain: 44,
    difficulty: 8,
  },

  // Legendary (3)
  {
    id: 'koi_king',
    name: { zh: '老街锦鲤王', en: 'Old Street Koi King' },
    desc: {
      zh: '传说中的水乡锦鲤王！见者暴富，三猫鱼饼摊今日客似云来！',
      en: 'Legendary river monarch! Brings fortune and booming business to the stall!',
    },
    rarity: 'legendary',
    minCm: 68,
    maxCm: 128,
    baseCoins: 220,
    hungerGain: 60,
    moodGain: 50,
    affectionGain: 75,
    difficulty: 9,
  },
  {
    id: 'midnight_lantern_fish',
    name: { zh: '深夜发光鱼', en: 'Midnight Lantern Fish' },
    desc: {
      zh: '头顶悬着一盏暖金色像素灯笼的神秘河灵，夜钓佬的终极梦想！',
      en: 'Mythic spirit carrying a pixel lantern—every night angler’s dream!',
    },
    rarity: 'legendary',
    minCm: 42,
    maxCm: 88,
    baseCoins: 245,
    hungerGain: 55,
    moodGain: 55,
    affectionGain: 80,
    difficulty: 10,
    preferredTime: 'night',
  },
  {
    id: 'secret_recipe',
    name: { zh: '金鱼饼秘方', en: 'Golden Fish-Cake Recipe' },
    desc: {
      zh: '传说彩蛋！漂流瓶里的百年江南鱼饼秘方，烤鱼饼收益永久 +15%！',
      en: 'Legendary egg! Century-old recipe in a bottle: permanently +15% fish-cake profit!',
    },
    rarity: 'legendary',
    isEasterEgg: true,
    minCm: 18,
    maxCm: 24,
    baseCoins: 260,
    hungerGain: 20,
    moodGain: 60,
    affectionGain: 85,
    difficulty: 8,
  },
];

export const FISH_MAP: Record<string, FishSpecies> = Object.fromEntries(
  FISH_SPECIES.map((f) => [f.id, f])
);

export const RARITY_META: Record<
  Rarity,
  { label: BilingualText; color: string; bg: string; weight: number }
> = {
  common: {
    label: { zh: '普通', en: 'Common' },
    color: '#d8e2dc',
    bg: '#3b4a54',
    weight: 56,
  },
  rare: {
    label: { zh: '稀有', en: 'Rare' },
    color: '#67d5ff',
    bg: '#1c4b6e',
    weight: 28,
  },
  epic: {
    label: { zh: '史诗', en: 'Epic' },
    color: '#e08cff',
    bg: '#4d2363',
    weight: 12,
  },
  legendary: {
    label: { zh: '传说', en: 'Legendary' },
    color: '#ffd659',
    bg: '#6e450e',
    weight: 4,
  },
};

export const RODS: RodItem[] = [
  {
    id: 'bamboo',
    name: { zh: '老街竹钓竿', en: 'Old Street Bamboo Rod' },
    desc: {
      zh: '灰总亲手削的江南青竹竿，朴实顺手。',
      en: 'Hand-carved Jiangnan bamboo rod by Huizong. Reliable classic.',
    },
    price: 0,
    barWidthBonus: 0,
    rareBoost: 1.0,
    progressBonus: 0,
    color: '#88b354',
  },
  {
    id: 'carbon',
    name: { zh: '碳纤维轻竿', en: 'Carbon Fiber Rod' },
    desc: {
      zh: '浮标判定条加宽 22%，稀有与史诗鱼咬钩率大幅提升！',
      en: '+22% wider green catch zone & higher Rare/Epic bite chance!',
    },
    price: 180,
    barWidthBonus: 0.075,
    rareBoost: 1.45,
    progressBonus: 0.08,
    color: '#4ea8de',
  },
  {
    id: 'golden',
    name: { zh: '黄金招财竿', en: 'Golden Lucky Rod' },
    desc: {
      zh: '浮标判定条加宽 42%，传说锦鲤王与发光鱼概率翻倍！',
      en: '+42% wider green catch zone & doubled Epic/Legendary luck!',
    },
    price: 520,
    barWidthBonus: 0.14,
    rareBoost: 2.15,
    progressBonus: 0.16,
    color: '#ffd166',
  },
];

export const DECORS: DecorItem[] = [
  {
    id: 'lanterns',
    name: { zh: '暖红灯笼串', en: 'Red Lantern String' },
    desc: {
      zh: '沿屋檐挂满暖光红灯笼，老街夜色更有烟火气。',
      en: 'Strings warm red lanterns across the eaves & riverside pier.',
    },
    price: 100,
    perk: { zh: '摊位烤鱼饼收益 +10%', en: '+10% fish-cake stall coins' },
  },
  {
    id: 'windchime',
    name: { zh: '锦鲤像素风铃', en: 'Koi Pixel Wind Chime' },
    desc: {
      zh: '微风吹过叮当作响，水下大鱼纷纷被吸引过来。',
      en: 'Chimes softly in the river breeze, attracting rarer fish.',
    },
    price: 160,
    perk: { zh: '稀有以上鱼概率 +12%', en: '+12% Rare+ fish luck' },
  },
  {
    id: 'pillow',
    name: { zh: '圆宝小鱼干抱枕', en: 'Yuanbao Fish Pillow' },
    desc: {
      zh: '软绵绵的巨型小鱼干抱枕，三猫轮流趴着打盹。',
      en: 'Plush dried-fish cushion on the deck for cozy cat naps.',
    },
    price: 220,
    perk: { zh: '猫咪亲密度获取 +25%', en: '+25% cat affection XP' },
  },
  {
    id: 'luckycat',
    name: { zh: '黄金招财猫摆件', en: 'Golden Maneki-neko' },
    desc: {
      zh: '摆在娇娇柜台边不停招手，客人排队买鱼饼！',
      en: 'Waves on Jiaojiao’s counter, drawing eager fish-cake customers!',
    },
    price: 320,
    perk: { zh: '烤鱼饼收益与离线小费 +20%', en: '+20% sell & offline tips' },
  },
  {
    id: 'teaset',
    name: { zh: '江南青瓷茶具桌', en: 'Celadon Tea Table' },
    desc: {
      zh: '木栈道边摆一壶热龙井，赏水乡晚霞慢生活。',
      en: 'Steaming Longjing tea table by the pier for slow Jiangnan vibes.',
    },
    price: 420,
    perk: { zh: '离线摊位收益 +25%，心情衰减减半', en: '+25% offline coins, half mood decay' },
  },
];

export interface CatProfile {
  id: CatId;
  name: BilingualText;
  role: BilingualText;
  perkDesc: BilingualText;
  accent: string;
  lines: {
    pet: BilingualText[];
    feed: BilingualText[];
    tease: BilingualText[];
    hungry: BilingualText[];
    catchBig: BilingualText[];
  };
}

export const CAT_PROFILES: Record<CatId, CatProfile> = {
  huizong: {
    id: 'huizong',
    name: { zh: '灰总', en: 'Huizong' },
    role: { zh: '硬汉摊主 & 钓鱼佬', en: 'Tough Boss & Angler' },
    perkDesc: { zh: '每级加快拉竿蓄力速度 +4%', en: '+4% reel-in speed per level' },
    accent: '#9aa7b8',
    lines: {
      pet: [
        { zh: '哼…别把我的牛仔帽摸歪了。再摸两下也行。', en: 'Hmph… don’t tilt my cowboy hat. Okay, two more pets.' },
        { zh: '老江湖不吃撒娇这套…呼噜噜…真香。', en: 'A tough boss doesn’t purr… *prrrr*… fine.' },
        { zh: '手法还不错，勉强给你发张老街钓友证。', en: 'Not bad. Guess you earned an Old Street angler badge.' },
      ],
      feed: [
        { zh: '嗯，够鲜！下次我亲自给你钓条更大的！', en: 'Mmm, fresh! Next time I’ll reel in an even bigger one!' },
        { zh: '这鱼火候刚好，不愧是我挑的货。', en: 'Prime catch. Wouldn’t expect less from my pier.' },
      ],
      tease: [
        { zh: '幼稚！这根毛能骗到我？…哇别晃太快！', en: 'Childish! Think that feather fools me? …Hey, slow down!' },
        { zh: '当锻炼甩竿臂力了，看我灰总一爪！', en: 'Just training my casting reflexes—take this paw!' },
      ],
      hungry: [
        { zh: '咳，倒也不是饿，就是该开饭了。', en: 'Ahem. Not hungry, just… strategically ready for fish.' },
      ],
      catchBig: [
        { zh: '漂亮！这手感，老街第一钓手非咱莫属！', en: 'Nice haul! We rule this Jiangnan pier!' },
      ],
    },
  },
  jiaojiao: {
    id: 'jiaojiao',
    name: { zh: '娇娇', en: 'Jiaojiao' },
    role: { zh: '精算师二当家', en: 'Banana-Suit Accountant' },
    perkDesc: { zh: '每级提高烤鱼饼售价 +5%', en: '+5% fish-cake sell price per level' },
    accent: '#ffd84d',
    lines: {
      pet: [
        { zh: '撸毛一次收费 0 鱼饼币…哼，看在你是合伙人的份上。', en: 'Petting fee: 0 coins… hmph, partner discount only.' },
        { zh: '别捏我香蕉装的蒂！会、会呆掉的啦…', en: 'Don’t pinch my banana stem! It ruins my serious face…' },
        { zh: '账本算完了，勉强允许你揉揉我的雪白圆脸。', en: 'Ledger balanced. You may gently squish my round cheeks.' },
      ],
      feed: [
        { zh: '按成本折算…这条鱼归本精算师的下午茶啦！', en: 'Deducting overhead… this fish is my afternoon tea!' },
        { zh: '嗯嘛~香喷喷，心情值上浮 12.8%！', en: 'Nom~ delicious! Mood index up 12.8%!' },
      ],
      tease: [
        { zh: '本二当家可是高冷波斯猫——啪！（扑住）', en: 'I am a dignified Persian—*POUNCE!* Got it!' },
        { zh: '这根逗猫棒折旧率多少？算了先抓再说！', en: 'What’s the depreciation on this wand? Whatever, attack!' },
      ],
      hungry: [
        { zh: '血糖偏低会影响算账精度…快上鱼！', en: 'Low blood sugar hurts my ledger accuracy… fish, please!' },
      ],
      catchBig: [
        { zh: '哇哦！这身价！今晚的鱼饼账本要翻倍啦！', en: 'Whoa! Look at that market value! Tonight’s ledger doubles!' },
      ],
    },
  },
  yuanbao: {
    id: 'yuanbao',
    name: { zh: '圆宝', en: 'Yuanbao' },
    role: { zh: '干饭王 / 试吃员', en: 'Foodie Chief Taster' },
    perkDesc: { zh: '每级增加离线摊位小费 +8%', en: '+8% offline stall tips per level' },
    accent: '#ff9f68',
    lines: {
      pet: [
        { zh: '喵呜~摸摸圆宝的蕾丝领结，再赏一块鱼饼好不好嘛~', en: 'Meow~ pet my lace bow, and maybe sneak me a fish cake?' },
        { zh: '呼噜呼噜~你是世界上最会撸猫的人类！', en: '*Prrrrr*~ you’re the best cat-petter in Jiangnan!' },
        { zh: '试吃员今日在岗！需要贴贴充电！', en: 'Chief Taster on duty! Recharging with cuddles!' },
      ],
      feed: [
        { zh: '咔嚓咔嚓！呜哇太香啦！本试吃员打满分 100 分！', en: '*Chomp chomp!* SO GOOD! Chief Taster gives 100/100!' },
        { zh: '干饭魂燃烧！再来十条也能炫完喵！', en: 'Foodie spirit ignited! I could eat ten more, meow!' },
      ],
      tease: [
        { zh: '滚滚扑！虽然肚子圆圆，本喵身手超灵活哒！', en: 'Roly-poly pounce! Round belly, lightning paws!' },
        { zh: '抓到了！能不能把羽毛换成小鱼干呀？', en: 'Caught it! Can we swap the feather for a dried fish?' },
      ],
      hungry: [
        { zh: '喵呜呜…圆宝肚子咕咕叫啦，试吃员要饿扁惹！', en: 'Meowww… tummy rumbling! Your Chief Taster is starving!' },
      ],
      catchBig: [
        { zh: '口水掉进河里啦！！大鱼快到圆宝碗里来！', en: 'Drooling into the river!! Big fish, hop into my bowl!' },
      ],
    },
  },
};

export const TITLE_TIERS: { key: string; minDex: number; minCoins: number; label: BilingualText }[] = [
  { key: 'legend', minDex: 16, minCoins: 1200, label: { zh: '江南鱼饼传奇大亨', en: 'Jiangnan Fish-Cake Legend' } },
  { key: 'master', minDex: 12, minCoins: 600, label: { zh: '老街金牌钓王', en: 'Old Street Master Angler' } },
  { key: 'tycoon', minDex: 8, minCoins: 300, label: { zh: '三猫旺铺二掌柜', en: 'Three-Cats Tycoon' } },
  { key: 'angler', minDex: 4, minCoins: 100, label: { zh: '青砖栈道熟手', en: 'Riverside Regular' } },
  { key: 'novice', minDex: 0, minCoins: 0, label: { zh: '老街新手铲屎官', en: 'Rookie Cat Angler' } },
];

export function computeTitleKey(dexCount: number, coins: number): string {
  for (const tier of TITLE_TIERS) {
    if (dexCount >= tier.minDex || coins >= tier.minCoins) {
      return tier.key;
    }
  }
  return 'novice';
}

export function getTitleLabel(key: string, lang: Lang): string {
  const found = TITLE_TIERS.find((t) => t.key === key) || TITLE_TIERS[TITLE_TIERS.length - 1];
  return found.label[lang];
}

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const UI_TEXT = {
  title: { zh: '三猫老街钓鱼物语', en: 'Sanmao Pixel Fishing' },
  subtitle: { zh: '江南鱼饼摊 · 16-bit', en: 'Jiangnan Cat Stall · 16-bit' },
  tabs: {
    fishing: { zh: '河边钓鱼', en: 'Fish' },
    cats: { zh: '三猫养成', en: 'Cats' },
    shop: { zh: '像素小店', en: 'Shop' },
    dex: { zh: '鱼类图鉴', en: 'Dex' },
    leaderboard: { zh: '全服榜单', en: 'Ranks' },
  },
  timeLabels: {
    auto: { zh: '自动', en: 'Auto' },
    morning: { zh: '晨光早市', en: 'Morning' },
    sunset: { zh: '晚霞黄昏', en: 'Sunset' },
    night: { zh: '暖灯夜市', en: 'Night' },
  },
  cast: { zh: '抛竿钓鱼', en: 'Cast Line' },
  waiting: { zh: '静候浮漂动静…', en: 'Watching the bobber…' },
  biteNow: { zh: '咬钩啦！快点击起竿！', en: 'BITE! TAP NOW!' },
  pullPrompt: { zh: '按住按钮或空格键拉竿！', en: 'HOLD button or SPACE to reel!' },
  holdBtn: { zh: '按住拉竿', en: 'HOLD TO REEL' },
  cancelCast: { zh: '收竿', en: 'Reel Back' },
  basket: { zh: '鱼篓', en: 'Basket' },
  grillAll: { zh: '全交娇娇烤鱼饼', en: 'Grill All Fish Cakes' },
  grillOne: { zh: '交给娇娇烤鱼饼', en: 'Grill for Coins' },
  keepInBasket: { zh: '收入鱼篓喂猫', en: 'Keep for Cats' },
  emptyBasket: { zh: '鱼篓空空哒，去河边甩两竿吧！', en: 'Basket is empty—cast a line at the pier!' },
  pet: { zh: '撸毛', en: 'Pet' },
  feed: { zh: '喂鱼', en: 'Feed' },
  tease: { zh: '逗猫棒', en: 'Tease' },
  hunger: { zh: '饱食度', en: 'Hunger' },
  mood: { zh: '心情值', en: 'Mood' },
  affection: { zh: '亲密度', en: 'Bond' },
  rodsTitle: { zh: '钓鱼装备', en: 'Fishing Rods' },
  decorsTitle: { zh: '老街摊位装饰（买了立刻出现在场景中）', en: 'Stall & Pier Decor (Appears Live!)' },
  owned: { zh: '已拥有', en: 'Owned' },
  equipped: { zh: '装备中', en: 'Equipped' },
  equip: { zh: '装备', en: 'Equip' },
  buy: { zh: '购买', en: 'Buy' },
  placed: { zh: '已布置', en: 'Placed' },
  signIn: { zh: 'Google 登录同步', en: 'Sign in w/ Google' },
  signOut: { zh: '退出', en: 'Sign Out' },
  guestMode: { zh: '游客本地存档中', en: 'Guest Local Save' },
  cloudSynced: { zh: '云端已同步', en: 'Cloud Synced' },
  ledgerBtn: { zh: '娇娇账本', en: 'Ledger' },
  ledgerTitle: { zh: '娇娇的像素小账本', en: "Jiaojiao's Pixel Ledger" },
  collectBtn: { zh: '收下鱼饼币', en: 'Collect Coins' },
  rankDex: { zh: '图鉴收集榜', en: 'Fish Dex Top' },
  rankCoins: { zh: '富豪摊主榜', en: 'Richest Stall' },
  privacyNote: {
    zh: '榜单仅公开昵称、收集数、金币与称号，绝不公开邮箱。',
    en: 'Only nickname, dex count, coins & title are public. Email is never shared.',
  },
  spaceHint: { zh: '提示：电脑端按【空格键】可单手抛竿/咬钩/拉竿', en: 'Tip: Press [SPACE] on desktop to cast, hook & reel!' },
};
