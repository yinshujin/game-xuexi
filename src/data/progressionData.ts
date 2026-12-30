import {
  BoyUpgradeState,
  GirlWardrobeState,
  WardrobeItemConfig,
  WardrobeSlot,
  WeaponEffectConfig,
  WeaponEffectId
} from '../types/game';

export const WEAPON_EFFECTS: Record<WeaponEffectId, WeaponEffectConfig> = {
  spark: {
    id: 'spark',
    name: '星蓝脉冲弹',
    subtitle: '初始光能枪',
    description: '稳定精准的青蓝色能量脉冲弹，带有星光拖尾粒子。',
    icon: '💠',
    color: '#38bdf8',
    glowHex: 0x38bdf8,
    unlockCostCrystals: 0,
    unlockCostGold: 0,
    damageMultiplier: 1,
    cooldownMs: 320,
    projectileCount: 1,
    spreadDeg: 0,
    aoeRadius: 0
  },
  'twin-flame': {
    id: 'twin-flame',
    name: '炽焰双星炮',
    subtitle: '双发高热火球',
    description: '同时发射两发炽热火球，命中恐龙会爆出火焰火花与额外伤害！',
    icon: '🔥',
    color: '#fb923c',
    glowHex: 0xf97316,
    unlockCostCrystals: 40,
    unlockCostGold: 50,
    damageMultiplier: 1.25,
    cooldownMs: 280,
    projectileCount: 2,
    spreadDeg: 10,
    aoeRadius: 24
  },
  'triple-spread': {
    id: 'triple-spread',
    name: '翡翠三叉星弩',
    subtitle: '三向扇形贯穿光矢',
    description: '一次射出三道扇形能量矢，覆盖大范围，清理成群小恐龙超顺手！',
    icon: '🏹',
    color: '#34d399',
    glowHex: 0x10b981,
    unlockCostCrystals: 80,
    unlockCostGold: 90,
    damageMultiplier: 1.15,
    cooldownMs: 260,
    projectileCount: 3,
    spreadDeg: 22,
    aoeRadius: 18
  },
  'thunder-nova': {
    id: 'thunder-nova',
    name: '雷霆星爆炮',
    subtitle: '终极电弧范围爆破',
    description: '射出高压黄金雷霆球，击中敌人引发炫目电弧冲击波，造成大范围伤害！',
    icon: '⚡',
    color: '#facc15',
    glowHex: 0xfacc15,
    unlockCostCrystals: 140,
    unlockCostGold: 150,
    damageMultiplier: 1.8,
    cooldownMs: 310,
    projectileCount: 1,
    spreadDeg: 0,
    aoeRadius: 88
  }
};

export const WEAPON_EFFECT_ORDER: WeaponEffectId[] = [
  'spark',
  'twin-flame',
  'triple-spread',
  'thunder-nova'
];

export function createDefaultBoyUpgrades(): BoyUpgradeState {
  return {
    attackLevel: 1,
    hpLevel: 1,
    fireRateLevel: 1,
    unlockedEffects: ['spark'],
    activeEffectId: 'spark'
  };
}

export function getBoyCombatMetrics(upgrades: BoyUpgradeState) {
  const effect = WEAPON_EFFECTS[upgrades.activeEffectId] || WEAPON_EFFECTS.spark;
  const baseDamage = 18 + (upgrades.attackLevel - 1) * 8;
  const projectileDamage = Math.round(baseDamage * effect.damageMultiplier);
  const maxHp = 100 + (upgrades.hpLevel - 1) * 35;
  const fireCooldownMs = Math.max(130, effect.cooldownMs - (upgrades.fireRateLevel - 1) * 26);

  return {
    effect,
    baseDamage,
    projectileDamage,
    maxHp,
    fireCooldownMs
  };
}

export function getStatUpgradeCost(currentLevel: number) {
  return {
    crystals: 15 + (currentLevel - 1) * 20,
    gold: 20 + (currentLevel - 1) * 25
  };
}

export const WARDROBE_SLOTS: { key: WardrobeSlot; label: string; icon: string }[] = [
  { key: 'hair', label: '发型', icon: '💇‍♀️' },
  { key: 'outfit', label: '魔法裙', icon: '👗' },
  { key: 'wings', label: '背饰羽翼', icon: '🦋' },
  { key: 'headwear', label: '头饰发冠', icon: '👑' },
  { key: 'wand', label: '手持星杖', icon: '🪄' },
  { key: 'aura', label: '脚下光环', icon: '✨' }
];

export const WARDROBE_ITEMS: WardrobeItemConfig[] = [
  // Hair
  {
    id: 'hair-chestnut',
    slot: 'hair',
    name: '暖栗微卷长发',
    description: '灵动可爱的学院标准微卷长发，散发阳光暖棕色泽。',
    rarity: 'common',
    primaryColor: '#8d5524',
    secondaryColor: '#c68642',
    accentColor: '#fde68a',
    costGold: 0,
    costRibbons: 0,
    unlockHint: '初始默认拥有',
    previewStyleKey: 'long-wavy'
  },
  {
    id: 'hair-sakura',
    slot: 'hair',
    name: '樱花双马尾',
    description: '甜美粉樱双马尾，发梢点缀星光丝带，走动时轻轻摇曳。',
    rarity: 'rare',
    primaryColor: '#f472b6',
    secondaryColor: '#fbcfe8',
    accentColor: '#fef08a',
    costGold: 45,
    costRibbons: 25,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'twin-tails'
  },
  {
    id: 'hair-moonlight',
    slot: 'hair',
    name: '月光银蓝长发',
    description: '如月河般流动的银蓝渐变长发，答对数学秘境或商店购买可解锁。',
    rarity: 'epic',
    primaryColor: '#60a5fa',
    secondaryColor: '#e0f2fe',
    accentColor: '#c4b5fd',
    costGold: 80,
    costRibbons: 45,
    unlockedByRewardId: 'moon-gem',
    unlockHint: '击败「小数点迷雾史莱姆」或购买解锁',
    previewStyleKey: 'princess-flow'
  },
  {
    id: 'hair-lavender',
    slot: 'hair',
    name: '星云紫高丸子头',
    description: '俏皮双丸子配垂落编发，灵动利落的小学者造型！',
    rarity: 'rare',
    primaryColor: '#a855f7',
    secondaryColor: '#e9d5ff',
    accentColor: '#f472b6',
    costGold: 55,
    costRibbons: 30,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'double-bun'
  },

  // Outfits
  {
    id: 'outfit-academy',
    slot: 'outfit',
    name: '星辰见习百褶裙',
    description: '经典的薰衣草学院百褶裙，搭配粉色蝴蝶结领结。',
    rarity: 'common',
    primaryColor: '#a855f7',
    secondaryColor: '#f3e8ff',
    accentColor: '#f472b6',
    costGold: 0,
    costRibbons: 0,
    unlockHint: '初始默认拥有',
    previewStyleKey: 'academy-pleated'
  },
  {
    id: 'outfit-sakura-bloom',
    slot: 'outfit',
    name: '粉樱圆舞蓬蓬裙',
    description: '多层蕾丝花边与樱花飘带设计的梦幻圆舞裙！',
    rarity: 'rare',
    primaryColor: '#ec4899',
    secondaryColor: '#fce7f3',
    accentColor: '#fde047',
    costGold: 60,
    costRibbons: 35,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'ballgown'
  },
  {
    id: 'outfit-emerald-elf',
    slot: 'outfit',
    name: '翡翠秘境精灵裙',
    description: '薄荷绿与金线刺绣交织的森林精灵礼服，清新优雅。',
    rarity: 'rare',
    primaryColor: '#10b981',
    secondaryColor: '#d1fae5',
    accentColor: '#fbbf24',
    costGold: 65,
    costRibbons: 40,
    unlockedByRewardId: 'prism-compass',
    unlockHint: '开启「星辉几何宝箱」或购买解锁',
    previewStyleKey: 'elf-tunic'
  },
  {
    id: 'outfit-galaxy-queen',
    slot: 'outfit',
    name: '银河星夜华丽礼服',
    description: '深邃星空裙摆上点缀着闪烁的黄金星辰，五年级学霸专属！',
    rarity: 'epic',
    primaryColor: '#4f46e5',
    secondaryColor: '#c7d2fe',
    accentColor: '#facc15',
    costGold: 110,
    costRibbons: 65,
    unlockedByRewardId: 'crystal-hourglass',
    unlockHint: '开启「晶石分数宝箱」或购买解锁',
    previewStyleKey: 'galaxy-gown'
  },

  // Wings / Back
  {
    id: 'wings-none',
    slot: 'wings',
    name: '轻装披肩（无背饰）',
    description: '清爽干练的日常学院背影，轻松自在。',
    rarity: 'common',
    primaryColor: '#cbd5e1',
    secondaryColor: '#f8fafc',
    accentColor: '#94a3b8',
    costGold: 0,
    costRibbons: 0,
    unlockHint: '初始默认拥有',
    previewStyleKey: 'none'
  },
  {
    id: 'wings-ribbon',
    slot: 'wings',
    name: '流星粉晶大蝴蝶结',
    description: '背后系着飘逸的双层蝴蝶结丝带，跑动时随风轻舞。',
    rarity: 'rare',
    primaryColor: '#f472b6',
    secondaryColor: '#fbcfe8',
    accentColor: '#fde047',
    costGold: 45,
    costRibbons: 25,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'giant-bow'
  },
  {
    id: 'wings-butterfly',
    slot: 'wings',
    name: '极光幻彩蝶翼',
    description: '由几何对称光斑织成的透明蝴蝶翅膀，在广场上闪闪发光！',
    rarity: 'epic',
    primaryColor: '#38bdf8',
    secondaryColor: '#e879f9',
    accentColor: '#fef08a',
    costGold: 95,
    costRibbons: 55,
    unlockedByRewardId: 'aurora-cloak',
    unlockHint: '击败「迷宫菱形幽灵」或购买解锁',
    previewStyleKey: 'butterfly'
  },
  {
    id: 'wings-angel',
    slot: 'wings',
    name: '星辉天使羽翼',
    description: '洁白轻盈的双层羽毛光翼，自带圣洁的星尘光芒。',
    rarity: 'epic',
    primaryColor: '#f8fafc',
    secondaryColor: '#bae6fd',
    accentColor: '#facc15',
    costGold: 120,
    costRibbons: 70,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'angel'
  },

  // Headwear
  {
    id: 'head-beret',
    slot: 'headwear',
    name: '星光学院贝雷帽',
    description: '点缀金色小星星的柔蓝学院贝雷帽，气质满满。',
    rarity: 'common',
    primaryColor: '#818cf8',
    secondaryColor: '#e0e7ff',
    accentColor: '#fde047',
    costGold: 0,
    costRibbons: 0,
    unlockHint: '初始默认拥有',
    previewStyleKey: 'beret'
  },
  {
    id: 'head-flower-crown',
    slot: 'headwear',
    name: '秘境花仙子花环',
    description: '由粉紫双色花朵与嫩叶编成的精致花冠。',
    rarity: 'rare',
    primaryColor: '#f472b6',
    secondaryColor: '#a855f7',
    accentColor: '#4ade80',
    costGold: 40,
    costRibbons: 25,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'flower-crown'
  },
  {
    id: 'head-cat-ears',
    slot: 'headwear',
    name: '魔法猫耳发箍',
    description: '超可爱的毛绒星星猫耳发箍，卖萌必备！',
    rarity: 'rare',
    primaryColor: '#f9a8d4',
    secondaryColor: '#fdf2f8',
    accentColor: '#facc15',
    costGold: 50,
    costRibbons: 30,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'cat-ears'
  },
  {
    id: 'head-starlight-tiara',
    slot: 'headwear',
    name: '星辰智慧王冠',
    description: '镶嵌蓝宝石与黄金五角星的学院至高皇冠！',
    rarity: 'epic',
    primaryColor: '#facc15',
    secondaryColor: '#fef08a',
    accentColor: '#38bdf8',
    costGold: 100,
    costRibbons: 60,
    unlockedByRewardId: 'starlight-tiara',
    unlockHint: '开启「秘境公顷宝箱」或购买解锁',
    previewStyleKey: 'tiara'
  },

  // Wands
  {
    id: 'wand-star',
    slot: 'wand',
    name: '微光星愿权杖',
    description: '顶部嵌着黄金五角星的入门星杖。',
    rarity: 'common',
    primaryColor: '#facc15',
    secondaryColor: '#fef08a',
    accentColor: '#a855f7',
    costGold: 0,
    costRibbons: 0,
    unlockHint: '初始默认拥有',
    previewStyleKey: 'star-wand'
  },
  {
    id: 'wand-heart',
    slot: 'wand',
    name: '甜心粉晶魔法杖',
    description: '粉色水晶爱心被双翼环绕，施法时飘出粉色桃心光点！',
    rarity: 'rare',
    primaryColor: '#ec4899',
    secondaryColor: '#fbcfe8',
    accentColor: '#fde047',
    costGold: 55,
    costRibbons: 30,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'heart-wand'
  },
  {
    id: 'wand-celestial-bell',
    slot: 'wand',
    name: '精灵星铃音律杖',
    description: '摇动会发出数学和弦与金色音符光波的珍稀法杖！',
    rarity: 'epic',
    primaryColor: '#38bdf8',
    secondaryColor: '#facc15',
    accentColor: '#e879f9',
    costGold: 95,
    costRibbons: 55,
    unlockedByRewardId: 'celestial-bell',
    unlockHint: '击败「暗影概率魔偶」或购买解锁',
    previewStyleKey: 'bell-wand'
  },

  // Auras
  {
    id: 'aura-soft',
    slot: 'aura',
    name: '星尘微光圆环',
    description: '脚下淡淡流转的柔和星辰光圈。',
    rarity: 'common',
    primaryColor: '#c4b5fd',
    secondaryColor: '#fbcfe8',
    accentColor: '#ffffff',
    costGold: 0,
    costRibbons: 0,
    unlockHint: '初始默认拥有',
    previewStyleKey: 'soft-ring'
  },
  {
    id: 'aura-sakura-trail',
    slot: 'aura',
    name: '落樱流星拖尾',
    description: '每走一步都在地图上留下旋转的粉樱花瓣与流星光点！',
    rarity: 'rare',
    primaryColor: '#f472b6',
    secondaryColor: '#fce7f3',
    accentColor: '#fde047',
    costGold: 50,
    costRibbons: 30,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'sakura-trail'
  },
  {
    id: 'aura-magic-circle',
    slot: 'aura',
    name: '极光几何星阵',
    description: '旋转的多边形几何魔法阵光环，学霸魔导师的华丽气场！',
    rarity: 'epic',
    primaryColor: '#38bdf8',
    secondaryColor: '#c084fc',
    accentColor: '#facc15',
    costGold: 90,
    costRibbons: 50,
    unlockHint: '可用金币与星愿丝缎解锁',
    previewStyleKey: 'magic-circle'
  }
];

export function createDefaultGirlWardrobe(): GirlWardrobeState {
  return {
    unlockedIds: [
      'hair-chestnut',
      'outfit-academy',
      'wings-none',
      'head-beret',
      'wand-star',
      'aura-soft'
    ],
    equipped: {
      hair: 'hair-chestnut',
      outfit: 'outfit-academy',
      wings: 'wings-none',
      headwear: 'head-beret',
      wand: 'wand-star',
      aura: 'aura-soft'
    }
  };
}

export function getWardrobeItem(id: string): WardrobeItemConfig {
  return WARDROBE_ITEMS.find((w) => w.id === id) || WARDROBE_ITEMS[0];
}
