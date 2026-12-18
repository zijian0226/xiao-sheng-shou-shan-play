const KEY = "xiaosheng-shoushan-v1";

export const VW = 480;
export const VH = 270;

export const LEVELS = [
  {
    id: 1,
    name: "幽林山道",
    duration: 46,
    blight: 0.42,
    xianMul: 1,
    tint: "rgba(18, 28, 24, 0.72)",
    ground: "forest",
    intro: "暗林里的骨兵顺着山道摸上来。",
    pool: [
      { kind: "skeleton", at: 0, w: 6 },
      { kind: "slime", at: 0, w: 3 },
      { kind: "bat", at: 8, w: 3 },
      { kind: "zombie", at: 12, w: 3 },
      { kind: "eliteSkel", at: 22, w: 2 },
    ],
    boss: { kind: "boss", name: "骨将", hp: 260, dmg: 7, speed: 18, tint: "bone", xian: 18 },
  },
  {
    id: 2,
    name: "水帘夜雾",
    duration: 54,
    blight: 0.58,
    xianMul: 1.35,
    tint: "rgba(16, 24, 36, 0.7)",
    ground: "mist",
    intro: "夜雾里夹着弓手和飞妖。",
    pool: [
      { kind: "skeleton", at: 0, w: 3 },
      { kind: "goblin", at: 0, w: 4 },
      { kind: "imp", at: 6, w: 3 },
      { kind: "spore", at: 8, w: 3 },
      { kind: "cultist", at: 14, w: 2 },
      { kind: "eliteBow", at: 10, w: 2 },
      { kind: "eliteSkel", at: 16, w: 2 },
      { kind: "ogre", at: 24, w: 2 },
    ],
    boss: { kind: "boss", name: "白骨夫人", hp: 400, dmg: 8, speed: 20, tint: "pale", xian: 24 },
  },
  {
    id: 3,
    name: "裂隙妖王",
    duration: 62,
    blight: 0.75,
    xianMul: 1.7,
    tint: "rgba(36, 16, 18, 0.68)",
    ground: "rift",
    intro: "裂隙把妖将整队吐出来。",
    pool: [
      { kind: "goblin", at: 0, w: 3 },
      { kind: "imp", at: 0, w: 3 },
      { kind: "cultist", at: 0, w: 3 },
      { kind: "zombie", at: 8, w: 2 },
      { kind: "eliteSkel", at: 6, w: 3 },
      { kind: "ogre", at: 10, w: 3 },
    ],
    boss: { kind: "boss", name: "混世妖王", hp: 560, dmg: 10, speed: 16, tint: "demon", xian: 32 },
  },
];

export const NODES = [
  { id: "staff", x: 214, y: 10, name: "木棒挥击", desc: "小圣挥动木棒，近身会敲中妖魔。开局自带。", cost: 0, start: true, icon: "staff" },
  { id: "bolt", x: 214, y: 52, name: "棒气弹", desc: "朝鼠标连续射出棒气。指针离开战场时锁定最近的敌人。开局自带。", cost: 0, start: true, requires: ["staff"], icon: "bolt" },
  { id: "gold", x: 214, y: 94, name: "金箍棒", desc: "木棒换成金箍棒，伤害 +20%，棒气变为金色。", cost: 12, requires: ["bolt"], icon: "gold" },
  { id: "giant", x: 214, y: 220, name: "法天象地", desc: "先点亮分身术和火眼金睛。敌人围上来时自动重砸一大圈，小圣披上红披风。", cost: 34, requires: ["gold", "clone", "eye"], icon: "giant" },

  { id: "atk", x: 172, y: 94, name: "棒力 I", desc: "小圣造成的伤害 +15%。", cost: 8, requires: ["gold"], icon: "atk" },
  { id: "atk2", x: 130, y: 94, name: "棒力 II", desc: "小圣伤害再 +15%。", cost: 14, requires: ["atk"], icon: "atk" },
  { id: "atk3", x: 88, y: 94, name: "棒力 III", desc: "小圣伤害再 +15%。三层合计 +45%。", cost: 22, requires: ["atk2"], icon: "atk" },
  { id: "aspd", x: 46, y: 94, name: "连打 I", desc: "棒气射得更快，攻速 +12%。", cost: 8, requires: ["atk3"], icon: "aspd" },
  { id: "aspd2", x: 4, y: 136, name: "连打 II", desc: "攻速再 +12%。两层合计 +24%。", cost: 14, requires: ["aspd"], icon: "aspd" },
  { id: "pierce", x: 46, y: 136, name: "穿透 I", desc: "棒气可再打中 1 个敌人。", cost: 16, requires: ["aspd2"], icon: "pierce" },
  { id: "pierce2", x: 88, y: 136, name: "穿透 II", desc: "棒气再多打中 1 个敌人，合计可多打中 2 个。", cost: 24, requires: ["pierce"], icon: "pierce" },

  { id: "sweep", x: 256, y: 136, name: "棒影横扫", desc: "冷却后自动朝瞄准方向扇形挥击。", cost: 16, requires: ["gold"], icon: "sweep" },
  { id: "eye", x: 256, y: 94, name: "火眼金睛", desc: "自动射出穿透并灼烧的火眼金光。", cost: 18, requires: ["gold"], icon: "eye" },
  { id: "burn", x: 298, y: 94, name: "真火 I", desc: "灼烧伤害提高 45%。", cost: 14, requires: ["eye"], icon: "burn" },
  { id: "burn2", x: 340, y: 94, name: "真火 II", desc: "灼烧再提高。两层合计为未点真火时的 2 倍。", cost: 22, requires: ["burn"], icon: "burn" },
  { id: "root", x: 298, y: 136, name: "定身咒", desc: "人堆里自动落下一圈定身，停 2.1 秒。释放前会亮出青色虚线圈。", cost: 18, requires: ["sweep"], icon: "root" },
  { id: "root2", x: 340, y: 136, name: "咒缚 I", desc: "定身延长到 3.0 秒。", cost: 12, requires: ["root"], icon: "root2" },
  { id: "root3", x: 382, y: 136, name: "咒缚 II", desc: "定身延长到 4.2 秒。", cost: 20, requires: ["root2"], icon: "root2" },
  { id: "clone", x: 256, y: 178, name: "分身术", desc: "自动召出一个会射击的分身，短暂助战。", cost: 24, requires: ["sweep"], icon: "clone" },
  { id: "cloud", x: 298, y: 178, name: "筋斗云 I", desc: "自动以雷光同时打中 3 名敌人。", cost: 18, requires: ["clone"], icon: "cloud" },
  { id: "cloud2", x: 340, y: 178, name: "筋斗云 II", desc: "雷光同时打中的敌人增到 5 名。", cost: 28, requires: ["cloud"], icon: "cloud" },

  { id: "archers", x: 256, y: 52, name: "天兵弓手", desc: "开战时 5 名天兵贴着最左边缘站成一列，抛物线齐射。", cost: 12, requires: ["bolt"], icon: "archers" },
  { id: "volley", x: 298, y: 52, name: "齐射 I", desc: "弓手再多 2 名。", cost: 14, requires: ["archers"], icon: "volley" },
  { id: "volley2", x: 340, y: 52, name: "齐射 II", desc: "弓手再多 2 名。两层合计 9 名。", cost: 20, requires: ["volley"], icon: "volley" },
  { id: "shot", x: 382, y: 52, name: "弓手劲射 I", desc: "弓手伤害 +40%。", cost: 18, requires: ["volley2"], icon: "shot" },
  { id: "shot2", x: 424, y: 52, name: "弓手劲射 II", desc: "弓手伤害再 +40%。两层合计 +80%。", cost: 26, requires: ["shot"], icon: "shot" },
  { id: "monkeys", x: 172, y: 52, name: "花果山猴兵", desc: "开战时猴兵在弓手右侧排成一列，迎击靠近的妖魔。", cost: 12, requires: ["bolt"], icon: "monkeys" },
  { id: "line", x: 130, y: 52, name: "双列猴兵", desc: "猴兵再排一列。", cost: 16, requires: ["monkeys"], icon: "line" },
  { id: "brave", x: 88, y: 52, name: "猴兵勇武 I", desc: "猴兵伤害 +40%。", cost: 18, requires: ["line"], icon: "brave" },
  { id: "brave2", x: 46, y: 52, name: "猴兵勇武 II", desc: "猴兵伤害再 +40%。两层合计 +80%。", cost: 26, requires: ["brave"], icon: "brave" },

  { id: "hp", x: 256, y: 220, name: "筋骨 I", desc: "生命上限 +16。", cost: 8, requires: ["bolt"], icon: "hp" },
  { id: "hp2", x: 298, y: 220, name: "筋骨 II", desc: "生命上限再 +16。", cost: 14, requires: ["hp"], icon: "hp" },
  { id: "hp3", x: 340, y: 220, name: "筋骨 III", desc: "生命上限再 +16。三层合计 +48。", cost: 20, requires: ["hp2"], icon: "hp" },
  { id: "resist", x: 382, y: 220, name: "抗蚀 I", desc: "妖气侵蚀造成的伤害降低 22%。", cost: 10, requires: ["hp3"], icon: "resist" },
  { id: "resist2", x: 424, y: 220, name: "抗蚀 II", desc: "妖气侵蚀伤害再降低 22%，合计 44%。", cost: 16, requires: ["resist"], icon: "resist" },
  { id: "regen", x: 424, y: 178, name: "回春 I", desc: "每击破一名敌人，回复 2 点生命。", cost: 16, requires: ["resist2"], icon: "regen" },
  { id: "regen2", x: 424, y: 136, name: "回春 II", desc: "击破回复提高到 4 点生命。", cost: 24, requires: ["regen"], icon: "regen" },
];

export const KINDS = {
  skeleton: { sheet: "pix16", sprite: "skeleton", hp: 8, dmg: 4, range: 11, cd: 0.85, speed: 26, r: 6, xian: 1, name: "骷髅" },
  zombie: { sheet: "pix16", sprite: "zombie", hp: 12, dmg: 5, range: 11, cd: 1, speed: 18, r: 6, xian: 1, name: "僵尸" },
  goblin: { sheet: "pix16", sprite: "goblin", hp: 7, dmg: 4, range: 11, cd: 0.75, speed: 30, r: 6, xian: 1, name: "小妖" },
  bat: { sheet: "pix16", sprite: "bat", hp: 5, dmg: 3, range: 10, cd: 0.7, speed: 36, r: 5, xian: 1, name: "蝙蝠" },
  slime: { sheet: "tiny", sprite: "slime", hp: 7, dmg: 4, range: 11, cd: 0.8, speed: 24, r: 6, xian: 1, name: "黏液" },
  spore: { sheet: "tiny", sprite: "sporeling", hp: 9, dmg: 5, range: 12, cd: 0.95, speed: 20, r: 6, xian: 1, name: "孢子" },
  imp: { sheet: "pix16", sprite: "imp", hp: 6, dmg: 4, range: 78, cd: 1.15, speed: 28, r: 5, xian: 1, ranged: true, shot: "bolt", name: "火鸦" },
  cultist: { sheet: "pix16", sprite: "cultist", hp: 8, dmg: 5, range: 90, cd: 1.3, speed: 20, r: 6, xian: 2, ranged: true, shot: "bolt", name: "妖巫" },
  eliteSkel: { sheet: "foozle", sprite: "esk", hp: 28, dmg: 7, range: 14, cd: 0.9, speed: 20, r: 8, xian: 3, elite: true, name: "骷髅精锐" },
  eliteBow: { sheet: "foozle", sprite: "ebow", hp: 20, dmg: 5, range: 110, cd: 1.25, speed: 18, r: 8, xian: 2, ranged: true, shot: "bolt", elite: true, name: "骷髅弓手" },
  ogre: { sheet: "pix32", sprite: "ogre", hp: 46, dmg: 8, range: 16, cd: 1.05, speed: 16, r: 10, xian: 4, elite: true, name: "妖将" },
  boss: { sheet: "boss", sprite: "boss", hp: 260, dmg: 8, range: 18, cd: 0.85, speed: 16, r: 14, xian: 18, boss: true, name: "妖王" },
  monkey: { sheet: "ally", sprite: "monkey24", hp: 32, dmg: 5, range: 13, cd: 0.62, speed: 34, r: 7, name: "猴兵" },
  archer: { sheet: "ally", sprite: "archer24", hp: 18, dmg: 4, range: 210, cd: 0.72, speed: 0, r: 6, ranged: true, shot: "arrow", name: "天兵" },
  hero: { sheet: "hero", sprite: "xiaosheng", hp: 86, dmg: 7, range: 150, cd: 0.32, speed: 0, r: 8, name: "小圣" },
  clone: { sheet: "hero", sprite: "xiaosheng", hp: 24, dmg: 5, range: 130, cd: 0.4, speed: 0, r: 7, name: "分身" },
};

function fresh() {
  return { xian: 0, ranks: { staff: 1, bolt: 1 }, cleared: {}, stats: { kills: 0, clears: 0 } };
}

// 旧档把棒力、连打、齐射、筋骨、抗蚀的多级记在同一个 id 上。拆成单独节点时照原等级点亮，不丢进度。
const RANK_SPLITS = {
  atk: ["atk2", "atk3"],
  aspd: ["aspd2"],
  volley: ["volley2"],
  hp: ["hp2", "hp3"],
  resist: ["resist2"],
};

let migrated = false;

function migrateRanks(ranks) {
  let changed = false;
  for (const [id, next] of Object.entries(RANK_SPLITS)) {
    const n = ranks[id] || 0;
    if (n <= 1) continue;
    ranks[id] = 1;
    for (let i = 0; i < next.length && i + 1 < n; i++) {
      if (!ranks[next[i]]) ranks[next[i]] = 1;
    }
    changed = true;
  }
  return changed;
}

export const save = load();
if (migrated) persist();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const data = JSON.parse(raw);
    const ranks = { staff: 1, bolt: 1, ...(data.ranks || {}) };
    migrated = migrateRanks(ranks);
    return {
      xian: data.xian | 0,
      ranks,
      cleared: data.cleared || {},
      stats: data.stats || { kills: 0, clears: 0 },
    };
  } catch {
    return fresh();
  }
}

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

export function resetSave() {
  const next = fresh();
  save.xian = next.xian;
  save.ranks = next.ranks;
  save.cleared = next.cleared;
  save.stats = next.stats;
  persist();
}

export function rank(id) {
  return save.ranks[id] || 0;
}

export function nodeById(id) {
  return NODES.find((n) => n.id === id);
}

export function maxRank(node) {
  return node.max || 1;
}

export function prereqMet(node) {
  return (node.requires || []).every((id) => rank(id) > 0);
}

export function nextCost(node) {
  const have = rank(node.id);
  if (have >= maxRank(node)) return null;
  if (!prereqMet(node)) return null;
  const cost = node.cost;
  return Array.isArray(cost) ? cost[Math.min(have, cost.length - 1)] : cost;
}

export function tryBuy(id) {
  const node = nodeById(id);
  if (!node) return { ok: false, reason: "没有这门神通" };
  if (!prereqMet(node)) return { ok: false, reason: "要先点亮前置" };
  const cost = nextCost(node);
  if (cost == null) return { ok: false, reason: "已经圆满" };
  if (save.xian < cost) return { ok: false, reason: "仙缘不足" };
  save.xian -= cost;
  save.ranks[id] = rank(id) + 1;
  persist();
  return { ok: true };
}

function on(id) {
  return rank(id) > 0 ? 1 : 0;
}

export function mods() {
  const gold = on("gold");
  const cape = on("giant");
  const burnLv = on("burn") + on("burn2");
  return {
    hp: 86 + (on("hp") + on("hp2") + on("hp3")) * 16,
    atk: 1 + (on("atk") + on("atk2") + on("atk3")) * 0.15 + (gold ? 0.2 : 0),
    aspd: 1 + (on("aspd") + on("aspd2")) * 0.12,
    resist: Math.min(0.6, (on("resist") + on("resist2")) * 0.22),
    archers: on("archers") ? 5 + (on("volley") + on("volley2")) * 2 : 0,
    monkeyCols: on("monkeys") ? (on("line") ? 2 : 1) : 0,
    archerAtk: 1 + (on("shot") + on("shot2")) * 0.4,
    monkeyAtk: 1 + (on("brave") + on("brave2")) * 0.4,
    form: cape ? 2 : gold ? 1 : 0,
    burn: 1 + (on("burn") ? 0.45 : 0) + (on("burn2") ? 0.55 : 0),
    rootDur: on("root3") ? 4.2 : on("root2") ? 3 : 2.1,
    pierce: on("pierce") + on("pierce2"),
    cloudHits: on("cloud") ? (on("cloud2") ? 5 : 3) : 0,
    regen: on("regen2") ? 4 : on("regen") ? 2 : 0,
  };
}
