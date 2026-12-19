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

// 第 6 列是竖直主干，正中对齐画面。根基向右、神通向左，棍法和列阵向右，伙伴在下方向右。
// 跨系节点放在两条前置之间。没有线连上主干的系根隔一行再落回主干列，避免看起来像断线。
// 节点外框 24px。列距、行距都是 36，格子之间留 12px 给正交连线。
export const NODE_SIZE = 24;
const TX = (col) => 12 + col * 36;
const TY = (row) => 28 + row * 36;

export const NODES = [
  { id: "vajra", x: TX(6), y: TY(0), name: "金刚不坏", desc: "根基。受到攻击时减伤，防线将破时金钟罩护住一阵。自动生效。", cost: 12, icon: "resist", art: "01_jingangbuhuai" },
  { id: "eye", x: TX(7), y: TY(0), name: "火眼金睛", desc: "根基。金红目光扫过全场，普通怪恐惧较久，精英较短，妖王只短暂退避。", cost: 18, requires: ["vajra"], icon: "eye", art: "18_huoyanjinjing" },
  { id: "stone", x: TX(8), y: TY(0), name: "石猴镇阵", desc: "根基。提高小圣最大生命与防御，不被击退、拉扯或眩晕带离镇守位。", cost: 14, requires: ["eye"], icon: "hp", art: "19_shihouzhenzhen" },
  { id: "mind", x: TX(9), y: TY(0), name: "灵明心性", desc: "根基。降低召唤物被魅惑、恐惧和混乱的可能，稳住攻击节奏。", cost: 16, requires: ["stone"], icon: "regen", art: "04_lingmingxinxing" },

  { id: "giant", x: TX(6), y: TY(1), name: "法天象地", desc: "跨系。需要金刚不坏和呼风卷怪。小圣在原地巨大化，震开围上来的敌人。", cost: 34, requires: ["vajra", "wind"], icon: "giant", art: "13_fatianxiangdi" },

  { id: "wind", x: TX(6), y: TY(2), name: "呼风卷怪", desc: "神通。横风把散开的敌人卷到中间，方便棍法和分身一起打。", cost: 16, icon: "bolt", art: "25_hufengjuanguai" },
  { id: "mist", x: TX(5), y: TY(2), name: "雾隐阵", desc: "神通。范围内的召唤物隐去身形，怪物更不容易先打它们。", cost: 14, requires: ["wind"], icon: "cloud", art: "26_wuyinzhen" },
  { id: "root", x: TX(4), y: TY(2), name: "定身法", desc: "神通。小怪定在原地，精英变慢。自动选人堆，落点前有青色虚线圈。", cost: 18, requires: ["mist"], icon: "root", art: "27_dingshenfa" },
  { id: "cloud", x: TX(3), y: TY(2), name: "腾云封路", desc: "神通。通道上铺一条云带，地面和飞行的敌人都变慢。", cost: 18, requires: ["root"], icon: "cloud", art: "28_tengyunfenglu" },

  { id: "fenglei", x: TX(1), y: TY(1), name: "风雷合璧", desc: "召唤顶层。雷公与电母同场，形成一片雷暴。", cost: 30, requires: ["leigong", "dianmu"], icon: "burn", art: "feng_lei_he_bi" },
  { id: "fengleiyao", x: TX(4), y: TY(1), name: "风雷镇妖", desc: "跨系。需要风雷合璧和定身法。雷暴罩住定身的地方，麻痹敌人并削掉护甲。", cost: 36, requires: ["fenglei", "root"], icon: "burn", art: "32_fengleizhenyao" },

  { id: "leigong", x: TX(0), y: TY(2), name: "雷公", desc: "列阵。在一片区域落雷，连锁闪电，专打精英和高魔抗。不能移动。", cost: 24, icon: "burn", art: "lei_gong" },
  { id: "dianmu", x: TX(1), y: TY(2), name: "电母", desc: "列阵。镜光致盲，降低怪物命中。与雷公同场时雷势更盛。不能移动。", cost: 22, requires: ["leigong"], icon: "eye", art: "dian_mu" },
  { id: "tudi", x: TX(1), y: TY(3), name: "土地山神", desc: "列阵。强化阵眼和附近召唤物的攻防，并提前察觉下一波。不能移动。", cost: 20, requires: ["dianmu"], icon: "hp", art: "tu_di_shan_shen" },

  { id: "dingshan", x: TX(6), y: TY(4), name: "一棒定山河", desc: "跨系。需要腾云封路和当头棒喝。金箍棒插地，金光把敌人逼上一条主路。", cost: 32, requires: ["smash", "cloud"], icon: "sweep", art: "30_yibangdingshanhe" },

  { id: "sweep", x: TX(6), y: TY(6), name: "棒扫千军", desc: "棍法。棒影横扫一排敌人，把小怪向右侧推开。自动选择落点。", cost: 16, icon: "sweep", art: "05_bangsaoqianjun" },
  { id: "smash", x: TX(7), y: TY(6), name: "当头棒喝", desc: "棍法。棒头砸下，环形震波眩晕并减慢地面敌人。", cost: 18, requires: ["sweep"], icon: "atk", art: "06_dangtoubanghe" },
  { id: "pin", x: TX(8), y: TY(6), name: "穿心定棒", desc: "棍法。金箍棒刺穿一条直线，厚甲前排被钉住片刻。", cost: 20, requires: ["smash"], icon: "pierce", art: "07_chuanxindingbang" },
  { id: "rain", x: TX(9), y: TY(6), name: "棒影漫天", desc: "棍法。通道上降下密集棒影，敌人挤在一起时最疼。", cost: 24, requires: ["pin"], icon: "gold", art: "08_bangyingmantian" },

  { id: "qianbang", x: TX(9), y: TY(7), name: "千棒围山", desc: "跨系。需要大圣点兵和棒影漫天。毫毛分身一起打出小棒影，扫过整条战线。", cost: 36, requires: ["rain", "dianbing"], icon: "aspd", art: "31_qianbangweishan" },
  { id: "dianbing", x: TX(10), y: TY(7), name: "大圣点兵", desc: "召唤顶层。需要持棒分身。毫毛分身有机会长成持棒精英。", cost: 26, requires: ["staffclone"], icon: "gold", art: "da_sheng_dian_bing" },

  { id: "farclone", x: TX(7), y: TY(9), name: "远程毫毛分身", desc: "列阵。远程毫毛分身贴最左边缘竖列，箭雨覆盖。开战自动上场，不能移动。", cost: 12, icon: "archers", art: "yuan_cheng_hao_mao_fen_shen" },
  { id: "melee", x: TX(8), y: TY(9), name: "近战毫毛分身", desc: "列阵。近战毫毛分身顶在远程毫毛分身右侧。开战自动上场，不能移动。", cost: 12, requires: ["farclone"], icon: "monkeys", art: "jin_zhan_hao_mao_fen_shen" },
  { id: "pluck", x: TX(9), y: TY(9), name: "拔毫毛", desc: "列阵。吹出小猴分身，加入最左边的列阵，站定后近战。死亡后消散。", cost: 14, requires: ["melee"], icon: "line", art: "ba_hao_mao" },
  { id: "staffclone", x: TX(10), y: TY(9), name: "持棒分身", desc: "列阵。手持迷你金箍棒的近战分身，血量和伤害更高，仍站在最左边不动。", cost: 20, requires: ["pluck"], icon: "gold", art: "chi_bang_fen_shen" },
  { id: "hundred", x: TX(11), y: TY(9), name: "百猴巡山", desc: "列阵。一次召出多只毫毛分身，分到最左边各条线上站定清场。死亡后化金光消散。", cost: 22, requires: ["staffclone"], icon: "monkeys", art: "bai_hou_xun_shan" },

  { id: "tang", x: TX(6), y: TY(11), name: "唐僧", desc: "伙伴。在后方结法阵，为小圣和召唤物加护盾、回血，并拖慢怪物出手。可以移动。", cost: 22, icon: "regen", art: "tang_seng" },
  { id: "bajie", x: TX(7), y: TY(11), name: "猪八戒", desc: "伙伴。高血量肉盾，嘲讽周围怪物，钉耙击退小怪。可以移动。", cost: 20, requires: ["tang"], icon: "brave", art: "zhu_ba_jie" },
  { id: "wujing", x: TX(8), y: TY(11), name: "沙悟净", desc: "伙伴。降妖宝杖中距离重击，并给附近友军加护甲。可以移动。", cost: 20, requires: ["bajie"], icon: "atk", art: "sha_wu_jing" },
  { id: "bailong", x: TX(9), y: TY(11), name: "白龙马", desc: "伙伴。沿一段路冲撞，留下水迹减速，专克飞行怪物。可以移动。", cost: 22, requires: ["wujing"], icon: "cloud", art: "bai_long_ma" },
  { id: "erlang", x: TX(10), y: TY(11), name: "二郎神", desc: "伙伴。单体爆发，指挥哮天犬扑咬后排精英。可以移动。", cost: 28, requires: ["bailong"], icon: "pierce", art: "er_lang_shen" },
  { id: "shitu", x: TX(7), y: TY(12), name: "师徒同心", desc: "召唤顶层。唐僧、猪八戒、沙悟净都点亮后，取经阵型一起增益。", cost: 30, requires: ["tang", "bajie", "wujing"], icon: "clone", art: "shi_tu_tong_xin" },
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
  monkey: { sheet: "ally", sprite: "monkey24", hp: 32, dmg: 5, range: 13, cd: 0.62, speed: 34, r: 7, name: "近战毫毛分身" },
  archer: { sheet: "ally", sprite: "archer24", hp: 18, dmg: 4, range: 210, cd: 0.72, speed: 0, r: 6, ranged: true, shot: "arrow", name: "远程毫毛分身" },
  hero: { sheet: "hero", sprite: "xiaosheng", hp: 86, dmg: 7, range: 150, cd: 0.32, speed: 0, r: 8, name: "小圣" },
  clone: { sheet: "hero", sprite: "xiaosheng", hp: 24, dmg: 5, range: 130, cd: 0.4, speed: 0, r: 7, name: "分身" },
};

function fresh() {
  return { xian: 0, ranks: {}, cleared: {}, stats: { kills: 0, clears: 0 }, last: 0 };
}

// 旧神通 id 映射到新树。对得上的点亮新节点，对不上的旧键留着，避免读档报错。
const OLD_TO_NEW = {
  eye: "eye",
  sweep: "sweep",
  root: "root",
  root2: "root",
  root3: "root",
  giant: "giant",
  archers: "farclone",
  volley: "farclone",
  volley2: "farclone",
  shot: "farclone",
  shot2: "farclone",
  monkeys: "melee",
  line: "melee",
  brave: "melee",
  brave2: "melee",
  hp: "stone",
  hp2: "stone",
  hp3: "stone",
};

let migrated = false;

function migrateRanks(ranks) {
  let changed = false;
  for (const [oldId, nextId] of Object.entries(OLD_TO_NEW)) {
    if ((ranks[oldId] || 0) <= 0 || ranks[nextId]) continue;
    ranks[nextId] = 1;
    changed = true;
  }
  if (ranks.giant && !ranks.vajra) {
    ranks.vajra = 1;
    ranks.wind = ranks.wind || 1;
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
    const ranks = { ...(data.ranks || {}) };
    migrated = migrateRanks(ranks);
    return {
      xian: data.xian | 0,
      ranks,
      cleared: data.cleared || {},
      stats: data.stats || { kills: 0, clears: 0 },
      last: data.last | 0,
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
  save.last = next.last;
  persist();
}

export function rank(id) {
  return save.ranks[id] || 0;
}

export function levelOpen(id) {
  return id === 1 || !!save.cleared[id - 1];
}

export function suggestedLevel() {
  const last = LEVELS.find((level) => level.id === (save.last | 0) && levelOpen(level.id));
  if (last) return last;
  let best = LEVELS[0];
  for (const level of LEVELS) {
    if (levelOpen(level.id)) best = level;
  }
  return best;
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

export function tryBuy(id, opt = {}) {
  const node = nodeById(id);
  if (!node) return { ok: false, reason: "没有这门神通" };
  if (!prereqMet(node)) return { ok: false, reason: "要先点亮前置" };
  const cost = nextCost(node);
  if (cost == null) return { ok: false, reason: "已经圆满" };
  // free 只跳过扣费。不要改 save.xian，避免调试用的无限仙缘写进存档。
  const free = !!opt.free;
  if (!free && save.xian < cost) return { ok: false, reason: "仙缘不足" };
  if (!free) save.xian -= cost;
  save.ranks[id] = rank(id) + 1;
  persist();
  return { ok: true };
}

function on(id) {
  return rank(id) > 0 ? 1 : 0;
}

export function mods() {
  return {
    hp: 86 + (on("stone") ? 24 : 0),
    atk: 1,
    aspd: 1,
    resist: 0,
    archers: on("farclone") ? 5 : 0,
    monkeyCols: on("melee") ? 1 : 0,
    archerAtk: 1,
    monkeyAtk: 1,
    form: on("giant") ? 2 : 0,
    burn: 1,
    rootDur: 2.1,
    pierce: 0,
    cloudHits: 0,
    regen: 0,
  };
}
