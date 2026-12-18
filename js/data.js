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
  { id: "staff", x: 220, y: 24, name: "木棒挥击", desc: "小圣挥动木棒，近身会敲中妖魔。", cost: 0, start: true, icon: "staff" },
  { id: "bolt", x: 220, y: 78, name: "棒气弹", desc: "朝鼠标连续射出棒气。指针离开战场时锁定最近的敌人。", cost: 0, start: true, requires: ["staff"], icon: "bolt" },
  { id: "gold", x: 220, y: 138, name: "金箍棒", desc: "木棒换成金箍棒，伤害提高，外观变成金棒小圣。", cost: 12, requires: ["bolt"], icon: "gold" },
  { id: "atk", x: 130, y: 138, name: "棒力", desc: "小圣造成的伤害 +15%。", cost: [8, 14, 22], max: 3, requires: ["gold"], icon: "atk" },
  { id: "aspd", x: 130, y: 198, name: "连打", desc: "棒气弹射得更快。", cost: [8, 14], max: 2, requires: ["atk"], icon: "aspd" },
  { id: "sweep", x: 220, y: 204, name: "棒影横扫", desc: "冷却后自动朝瞄准方向扇形挥击。", cost: 16, requires: ["gold"], icon: "sweep" },
  { id: "eye", x: 310, y: 204, name: "火眼金睛", desc: "自动射出穿透并灼烧的火眼金光。", cost: 18, requires: ["gold"], icon: "eye" },
  { id: "burn", x: 400, y: 204, name: "真火", desc: "灼烧更疼。", cost: 14, requires: ["eye"], icon: "burn" },
  { id: "root", x: 130, y: 270, name: "定身咒", desc: "人堆里自动落下一圈定身。释放前会亮出青色虚线圈。", cost: 18, requires: ["sweep"], icon: "root" },
  { id: "root2", x: 40, y: 270, name: "咒缚", desc: "定身停得更久。", cost: 12, requires: ["root"], icon: "root2" },
  { id: "clone", x: 220, y: 336, name: "分身术", desc: "自动召出一个会射击的分身，短暂助战。", cost: 24, requires: ["sweep"], icon: "clone" },
  { id: "cloud", x: 310, y: 336, name: "筋斗云", desc: "自动以雷光同时打中数名敌人。", cost: 18, requires: ["clone"], icon: "cloud" },
  { id: "giant", x: 220, y: 408, name: "法天象地", desc: "敌人围上来时自动重砸一大圈。小圣披上红披风。", cost: 34, requires: ["clone", "eye"], icon: "giant" },
  { id: "archers", x: 360, y: 78, name: "天兵弓手", desc: "开战时天兵贴着最左边缘站成一列，抛物线齐射。", cost: 12, requires: ["bolt"], icon: "archers" },
  { id: "volley", x: 450, y: 78, name: "齐射", desc: "弓手再多两名。可点两次。", cost: [14, 20], max: 2, requires: ["archers"], icon: "volley" },
  { id: "monkeys", x: 80, y: 78, name: "花果山猴兵", desc: "开战时猴兵在弓手右侧排成一列，迎击靠近的妖魔。", cost: 12, requires: ["bolt"], icon: "monkeys" },
  { id: "line", x: 80, y: 148, name: "双列猴兵", desc: "猴兵再排一列。", cost: 16, requires: ["monkeys"], icon: "line" },
  { id: "hp", x: 360, y: 148, name: "筋骨", desc: "生命上限 +16。", cost: [8, 14, 20], max: 3, requires: ["bolt"], icon: "hp" },
  { id: "resist", x: 450, y: 148, name: "抗蚀", desc: "妖气侵蚀造成的伤害降低。", cost: [10, 16], max: 2, requires: ["hp"], icon: "resist" },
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

export const save = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const data = JSON.parse(raw);
    return {
      xian: data.xian | 0,
      ranks: { staff: 1, bolt: 1, ...(data.ranks || {}) },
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

export function mods() {
  const cape = rank("giant") > 0 || rank("eye") > 0;
  const gold = rank("gold") > 0 || cape;
  return {
    hp: 86 + rank("hp") * 16,
    atk: 1 + rank("atk") * 0.15 + (gold ? 0.2 : 0),
    aspd: 1 + rank("aspd") * 0.12,
    resist: Math.min(0.6, rank("resist") * 0.22),
    archers: rank("archers") > 0 ? 5 + rank("volley") * 2 : 0,
    monkeyCols: rank("monkeys") > 0 ? (rank("line") > 0 ? 2 : 1) : 0,
    form: cape ? 2 : gold ? 1 : 0,
    burn: 1 + rank("burn") * 0.45,
    rootDur: 2.1 * (rank("root2") > 0 ? 1.45 : 1),
  };
}
