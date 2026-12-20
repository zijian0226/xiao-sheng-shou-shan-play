const KEY = "xiaosheng-shoushan-v1";
export const SAVE_KEY = KEY;

export const VW = 480;
export const VH = 270;

// E2-S07 数值校准（2026-12-20）：blightDmg 为每关妖气伤害系数，dps = floor(blight) × blightDmg × (1 - resist)；
// 缺省（未配置）时 js/game.js 回退 0.42 保留旧行为。L1 0.15 / L2 0.08 / L3 0.05，后续调参只改这一个字段。
export const LEVELS = [
  {
    id: 1,
    name: "花果山山道",
    duration: 46,
    blight: 0.42,
    blightDmg: 0.15,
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
    name: "水帘洞外",
    duration: 54,
    blight: 0.58,
    blightDmg: 0.08,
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
    name: "妖王巢穴",
    duration: 62,
    blight: 0.75,
    blightDmg: 0.05,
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

// 单根主干树（2026-12-20，方案 design/gdd/systems/shen-tong-tree-single-root-v1.md §7）：
// 唯一根 sweep 在底部居中 (col 6, row 8)，主干向上生长（row 递减），分支左右展开，跨系汇合在顶部/末端。
// 横向 col 0–12、纵向 row 0–8；节点外框 24px，列距/行距 36，格子之间留 12px 给正交连线。
export const NODE_SIZE = 24;
const TX = (col) => 12 + col * 36;
const TY = (row) => 28 + row * 36;

// 节点状态（Q3=C 止血口径，所有判定走 isOpen/isPlanned，不要就地写字面量）：
//   active  有独立运行时效果，可购买。当前 7 个：eye/stone/root/sweep/giant/farclone/melee。
//   path   自身无独立效果，但是有效节点的必经前置（vajra/wind/mist）。保留可购买，
//           否则 eye/stone/root/giant 全部不可达，与「7 个有效节点可购买」冲突。
//           口径待设计复核，登记表 docs/architecture/node-effect-registry.md 已单列说明。
//   planned 未实现、且不是任何开放节点的必经前置：置灰显示「未开放」，不可购买、不扣费、不写档。
// 后续 E1-S01~S05 接通某个节点时，只改这一个字段即可放开。
export const NODE_STATE = { ACTIVE: "active", PATH: "path", PLANNED: "planned" };

// 神通派系（2026-12-20）：颜色只用来区分派系，节点状态（已点亮/可购买/未开放）仍由亮度、描边样式与角标表达。
// 树、详情徽章、图例统一从这里取色，不要在别处写字面量。
export const FACTIONS = {
  staff: { name: "棍法", color: "#f0c14a" },
  base: { name: "根基", color: "#5ec8d8" },
  art: { name: "神通", color: "#b18cff" },
  array: { name: "列阵", color: "#ff8759" },
  ally: { name: "伙伴", color: "#7ed67f" },
  summon: { name: "召唤顶层", color: "#ff7fa8" },
  cross: { name: "跨系", color: "#e8e2ce" },
};

export const NODES = [
  { id: "vajra", faction: "base", state: "path", x: TX(3), y: TY(7), name: "金刚不坏", desc: "根基 · 前置。点亮后解锁火眼金睛；减伤与金钟罩效果接线中。", cost: 12, requires: ["sweep"], icon: "resist", art: "01_jingangbuhuai" },
  { id: "eye", faction: "base", state: "active", x: TX(2), y: TY(6), name: "火眼金睛", desc: "根基。金红目光扫过全场，普通怪恐惧较久，精英较短，妖王只短暂退避。", cost: 18, requires: ["vajra"], icon: "eye", art: "18_huoyanjinjing" },
  { id: "stone", faction: "base", state: "active", x: TX(1), y: TY(5), name: "石猴镇阵", desc: "根基。提高小圣最大生命与防御，不被击退、拉扯或眩晕带离镇守位。", cost: 14, requires: ["eye"], icon: "hp", art: "19_shihouzhenzhen" },
  { id: "mind", faction: "base", state: "planned", x: TX(0), y: TY(5), name: "灵明心性", desc: "根基。降低召唤物被魅惑、恐惧和混乱的可能，稳住攻击节奏。", cost: 16, requires: ["stone"], icon: "regen", art: "04_lingmingxinxing" },

  { id: "giant", faction: "cross", state: "active", x: TX(7), y: TY(6), name: "法天象地", desc: "跨系。需要金刚不坏和呼风卷怪。小圣在原地巨大化，震开围上来的敌人。", cost: 34, requires: ["vajra", "wind"], icon: "giant", art: "13_fatianxiangdi" },

  { id: "wind", faction: "art", state: "path", x: TX(9), y: TY(7), name: "呼风卷怪", desc: "神通 · 前置。点亮后解锁雾隐阵与法天象地；聚怪风场效果接线中。", cost: 16, requires: ["sweep"], icon: "bolt", art: "25_hufengjuanguai" },
  { id: "mist", faction: "art", state: "path", x: TX(10), y: TY(6), name: "雾隐阵", desc: "神通 · 前置。点亮后解锁定身法；隐匿降仇恨效果接线中。", cost: 14, requires: ["wind"], icon: "cloud", art: "26_wuyinzhen" },
  { id: "root", faction: "art", state: "active", x: TX(8), y: TY(5), name: "定身法", desc: "神通。小怪定在原地，精英变慢。自动选人堆，落点前有青色虚线圈。", cost: 18, requires: ["mist"], icon: "root", art: "27_dingshenfa" },
  { id: "cloud", faction: "art", state: "planned", x: TX(9), y: TY(4), name: "腾云封路", desc: "神通。通道上铺一条云带，地面和飞行的敌人都变慢。", cost: 18, requires: ["root"], icon: "cloud", art: "28_tengyunfenglu" },

  { id: "fenglei", faction: "summon", state: "planned", x: TX(3), y: TY(3), name: "风雷合璧", desc: "召唤顶层。雷公与电母同场，形成一片雷暴。", cost: 30, requires: ["leigong", "dianmu"], icon: "burn", art: "feng_lei_he_bi" },
  { id: "fengleiyao", faction: "cross", state: "planned", x: TX(8), y: TY(0), name: "风雷镇妖", desc: "跨系。需要风雷合璧和定身法。雷暴罩住定身的地方，麻痹敌人并削掉护甲。", cost: 36, requires: ["fenglei", "root"], icon: "burn", art: "32_fengleizhenyao" },

  { id: "leigong", faction: "array", state: "planned", x: TX(3), y: TY(5), name: "雷公", desc: "列阵。在一片区域落雷，连锁闪电，专打精英和高魔抗。不能移动。", cost: 24, requires: ["eye"], icon: "burn", art: "lei_gong" },
  { id: "dianmu", faction: "array", state: "planned", x: TX(4), y: TY(4), name: "电母", desc: "列阵。镜光致盲，降低怪物命中。与雷公同场时雷势更盛。不能移动。", cost: 22, requires: ["leigong"], icon: "eye", art: "dian_mu" },
  { id: "tudi", faction: "array", state: "planned", x: TX(5), y: TY(3), name: "土地山神", desc: "列阵。强化阵眼和附近召唤物的攻防，并提前察觉下一波。不能移动。", cost: 20, requires: ["dianmu"], icon: "hp", art: "tu_di_shan_shen" },

  { id: "dingshan", faction: "cross", state: "planned", x: TX(11), y: TY(3), name: "一棒定山河", desc: "跨系。需要腾云封路和当头棒喝。金箍棒插地，金光把敌人逼上一条主路。", cost: 32, requires: ["smash", "cloud"], icon: "sweep", art: "30_yibangdingshanhe" },

  { id: "sweep", faction: "staff", state: "active", x: TX(6), y: TY(8), name: "棒扫千军", desc: "棍法。棒影横扫一排敌人，把小怪向右侧推开。自动选择落点。", cost: 16, icon: "sweep", art: "05_bangsaoqianjun" },
  { id: "smash", faction: "staff", state: "planned", x: TX(12), y: TY(7), name: "当头棒喝", desc: "棍法。棒头砸下，环形震波眩晕并减慢地面敌人。", cost: 18, requires: ["sweep"], icon: "atk", art: "06_dangtoubanghe" },
  { id: "pin", faction: "staff", state: "planned", x: TX(12), y: TY(6), name: "穿心定棒", desc: "棍法。金箍棒刺穿一条直线，厚甲前排被钉住片刻。", cost: 20, requires: ["smash"], icon: "pierce", art: "07_chuanxindingbang" },
  { id: "rain", faction: "staff", state: "planned", x: TX(12), y: TY(5), name: "棒影漫天", desc: "棍法。通道上降下密集棒影，敌人挤在一起时最疼。", cost: 24, requires: ["pin"], icon: "gold", art: "08_bangyingmantian" },

  { id: "qianbang", faction: "cross", state: "planned", x: TX(11), y: TY(1), name: "千棒围山", desc: "跨系。需要大圣点兵和棒影漫天。毫毛分身一起打出小棒影，扫过整条战线。", cost: 36, requires: ["rain", "dianbing"], icon: "aspd", art: "31_qianbangweishan" },
  { id: "dianbing", faction: "summon", state: "planned", x: TX(7), y: TY(1), name: "大圣点兵", desc: "召唤顶层。需要持棒分身。毫毛分身有机会长成持棒精英。", cost: 26, requires: ["staffclone"], icon: "gold", art: "da_sheng_dian_bing" },

  { id: "farclone", faction: "array", state: "active", x: TX(6), y: TY(6), name: "远程毫毛分身", desc: "列阵。远程毫毛分身贴最左边缘竖列，箭雨覆盖。开战自动上场，不能移动。", cost: 12, requires: ["vajra"], icon: "archers", art: "yuan_cheng_hao_mao_fen_shen" },
  { id: "melee", faction: "array", state: "active", x: TX(6), y: TY(5), name: "近战毫毛分身", desc: "列阵。近战毫毛分身顶在远程毫毛分身右侧。开战自动上场，不能移动。", cost: 12, requires: ["farclone"], icon: "monkeys", art: "jin_zhan_hao_mao_fen_shen" },
  { id: "pluck", faction: "array", state: "planned", x: TX(6), y: TY(4), name: "拔毫毛", desc: "列阵。吹出小猴分身，加入最左边的列阵，站定后近战。死亡后消散。", cost: 14, requires: ["melee"], icon: "line", art: "ba_hao_mao" },
  { id: "staffclone", faction: "array", state: "planned", x: TX(6), y: TY(3), name: "持棒分身", desc: "列阵。手持迷你金箍棒的近战分身，血量和伤害更高，仍站在最左边不动。", cost: 20, requires: ["pluck"], icon: "gold", art: "chi_bang_fen_shen" },
  { id: "hundred", faction: "array", state: "planned", x: TX(5), y: TY(1), name: "百猴巡山", desc: "列阵。一次召出多只毫毛分身，分到最左边各条线上站定清场。死亡后化金光消散。", cost: 22, requires: ["staffclone"], icon: "monkeys", art: "bai_hou_xun_shan" },

  { id: "tang", faction: "ally", state: "planned", x: TX(1), y: TY(4), name: "唐僧", desc: "伙伴。在后方结法阵，为小圣和召唤物加护盾、回血，并拖慢怪物出手。可以移动。", cost: 22, requires: ["stone"], icon: "regen", art: "tang_seng" },
  { id: "bajie", faction: "ally", state: "planned", x: TX(1), y: TY(3), name: "猪八戒", desc: "伙伴。高血量肉盾，嘲讽周围怪物，钉耙击退小怪。可以移动。", cost: 20, requires: ["tang"], icon: "brave", art: "zhu_ba_jie" },
  { id: "wujing", faction: "ally", state: "planned", x: TX(1), y: TY(2), name: "沙悟净", desc: "伙伴。降妖宝杖中距离重击，并给附近友军加护甲。可以移动。", cost: 20, requires: ["bajie"], icon: "atk", art: "sha_wu_jing" },
  { id: "bailong", faction: "ally", state: "planned", x: TX(0), y: TY(1), name: "白龙马", desc: "伙伴。沿一段路冲撞，留下水迹减速，专克飞行怪物。可以移动。", cost: 22, requires: ["wujing"], icon: "cloud", art: "bai_long_ma" },
  { id: "erlang", faction: "ally", state: "planned", x: TX(0), y: TY(0), name: "二郎神", desc: "伙伴。单体爆发，指挥哮天犬扑咬后排精英。可以移动。", cost: 28, requires: ["bailong"], icon: "pierce", art: "er_lang_shen" },
  { id: "shitu", faction: "summon", state: "planned", x: TX(2), y: TY(1), name: "师徒同心", desc: "召唤顶层。唐僧、猪八戒、沙悟净都点亮后，取经阵型一起增益。", cost: 30, requires: ["tang", "bajie", "wujing"], icon: "clone", art: "shi_tu_tong_xin" },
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

// 存档版本：treeVer 2 起为「单根树」口径（旧档在 load() 闸门整体回档，见方案 §8）。
export const TREE_VER = 2;

function fresh() {
  return { treeVer: TREE_VER, xian: 0, ranks: {}, cleared: {}, stats: { kills: 0, clears: 0 }, last: 0 };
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
// 旧档（treeVer !== 2）在 load() 被整体回档时置真，模块求值 / __reload 后立即 persist() 落盘。
let treeReset = false;

// 旧档不再走本函数（load() 里先被 treeVer 闸门整体回档）；treeVer 2 档保留作防御（无旧键时为 no-op）。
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

// 存储适配器：浏览器里就是 localStorage（行为与改前完全一致）；
// 测试/工具用 __useStorage(mem) 注入内存 stub，避免碰真实存储。
// 注意：这段必须留在下面 `save = load()` 之前，否则 store() 会撞上 TDZ。
let storageOverride;
function store() {
  if (storageOverride !== undefined) return storageOverride;
  try { return globalThis.localStorage || null; } catch { return null; }
}

export const save = load();
if (migrated || treeReset) persist();

function load() {
  try {
    const raw = store().getItem(KEY);
    if (!raw) return fresh();
    const data = JSON.parse(raw);
    // 损坏数据（非对象 / 数组等）：按新档重建，不写回档提示标记（方案 §8.1 / SV-03）。
    if (!data || typeof data !== "object" || Array.isArray(data)) return fresh();
    // 回档闸门：只认 treeVer === 2。旧档（缺字段 / 值为 1 / null / 字符串等）整体回档为新档，
    // 同时带一次性提示标记并立即落盘（方案 §8.1 / SV-01、SV-04）；不再走 migrateRanks 补亮。
    if (data.treeVer !== TREE_VER) {
      treeReset = true;
      return { ...fresh(), treeResetNotice: true };
    }
    const ranks = { ...(data.ranks || {}) };
    migrated = migrateRanks(ranks);
    const next = {
      treeVer: TREE_VER,
      xian: data.xian | 0,
      ranks,
      cleared: data.cleared || {},
      stats: data.stats || { kills: 0, clears: 0 },
      last: data.last | 0,
    };
    // 旧档回档后的一次性提示标记要随档保留，直到 UI 展示后清除（SV-05）。
    if (data.treeResetNotice) next.treeResetNotice = true;
    return next;
  } catch {
    return fresh();
  }
}

export function persist() {
  try { store().setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

export function resetSave() {
  const next = fresh();
  save.treeVer = next.treeVer;
  save.xian = next.xian;
  save.ranks = next.ranks;
  save.cleared = next.cleared;
  save.stats = next.stats;
  save.last = next.last;
  delete save.treeResetNotice;
  modsCache = null;
  persist();
}

// 一次性回档提示：UI 展示后调用，清除标记并立即落盘（此后不再出现，SV-05）。
export function clearTreeResetNotice() {
  if (!save.treeResetNotice) return false;
  delete save.treeResetNotice;
  persist();
  return true;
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

// 未开放节点的唯一判定入口（Q3=C）。全项目（data/ui/game/校验脚本）只走这两个函数，
// 不要在别处直接比较 node.state，后续放开某个节点只改 NODES 里的 state 字段。
export function isPlanned(node) {
  return !!node && node.state === NODE_STATE.PLANNED;
}

export function isOpen(node) {
  return !!node && node.state !== NODE_STATE.PLANNED;
}

// 前置通路节点（state: "path"，C1）：可购买，但自身无独立效果、只作后续节点的前置。
// 与 isPlanned/isOpen 同为单一判定入口——UI 不直接比较 state 字面量。
// 详情须由 isPath() 单独分支明示「前置 · 点亮后解锁后续」，描述不承诺已接线的效果。
export function isPath(node) {
  return !!node && node.state === NODE_STATE.PATH;
}

export function maxRank(node) {
  return node.max || 1;
}

export function prereqMet(node) {
  return (node.requires || []).every((id) => rank(id) > 0);
}

export function nextCost(node) {
  if (!isOpen(node)) return null;
  const have = rank(node.id);
  if (have >= maxRank(node)) return null;
  if (!prereqMet(node)) return null;
  const cost = node.cost;
  return Array.isArray(cost) ? cost[Math.min(have, cost.length - 1)] : cost;
}

export function tryBuy(id, opt = {}) {
  const node = nodeById(id);
  if (!node) return { ok: false, reason: "没有这门神通" };
  // 未开放节点：不扣仙缘、不写 ranks、不落盘。free（调试免费点亮）也照样拒绝。
  if (isPlanned(node)) return { ok: false, reason: "未开放", code: "planned" };
  if (!prereqMet(node)) return { ok: false, reason: "要先点亮前置" };
  const cost = nextCost(node);
  if (cost == null) return { ok: false, reason: "已经圆满" };
  // free 只跳过扣费。不要改 save.xian，避免调试用的无限仙缘写进存档。
  const free = !!opt.free;
  if (!free && save.xian < cost) return { ok: false, reason: "仙缘不足" };
  if (!free) save.xian -= cost;
  save.ranks[id] = rank(id) + 1;
  modsCache = null;
  persist();
  return { ok: true };
}

function on(id) {
  return rank(id) > 0 ? 1 : 0;
}

// E5-S01：mods() 曾经的调用点包括逐发子弹的 releaseBolt、每帧 update、每敌 dealt()，
// 每次都 new 一个对象。现在缓存，只在 ranks 变化（tryBuy / resetSave / 重载）时失效。
// 注意：返回对象是共享缓存，调用方只读、不要改字段。
let modsCache = null;

export function mods() {
  if (modsCache) return modsCache;
  modsCache = {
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
  return modsCache;
}

// ---- 测试/工具专用接口（浏览器运行路径不调用） ----
// 注入内存存储；传 undefined 恢复默认（globalThis.localStorage）。
export function __useStorage(storage) {
  storageOverride = storage === undefined ? undefined : storage;
}

// 重新按当前存储跑一次 load()，行为与模块首次求值一致（含迁移时的一次 persist）。
// 返回 { migrated }；save 对象原地更新，外部持有的 save 引用仍然有效。
export function __reload() {
  migrated = false;
  treeReset = false;
  const next = load();
  save.treeVer = next.treeVer;
  save.xian = next.xian;
  save.ranks = next.ranks;
  save.cleared = next.cleared;
  save.stats = next.stats;
  save.last = next.last;
  if (next.treeResetNotice) save.treeResetNotice = true;
  else delete save.treeResetNotice;
  modsCache = null;
  const didMigrate = migrated;
  const didTreeReset = treeReset;
  if (didMigrate || didTreeReset) persist();
  return { migrated: didMigrate, treeReset: didTreeReset };
}
