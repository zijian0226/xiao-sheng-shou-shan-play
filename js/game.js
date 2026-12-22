import {
  KINDS, LEVELS, NODES, NODE_SIZE, VW, VH, save, persist, rank, mods, tryBuy, prereqMet, nextCost, maxRank,
  isPlanned, FACTIONS, levelById, levelOpen, TUNING,
} from "./data.js";

// 派系配色（2026-12-20）：颜色只表示派系；状态继续用亮度、描边样式和角标区分。
const tintCache = new Map();
// tint(hex, t, base)：把 hex 向 base 混合 t（0=原色，1=完全 base），结果缓存复用。
function tint(hex, t, base = "#0b0d12") {
  const key = hex + "|" + t + "|" + base;
  const hit = tintCache.get(key);
  if (hit) return hit;
  const p = (s, i) => parseInt(s.slice(i, i + 2), 16);
  const r = p(hex, 1), g = p(hex, 3), b = p(hex, 5);
  const br = p(base, 1), bg = p(base, 3), bb = p(base, 5);
  const m = (a, c) => Math.round(a + (c - a) * t).toString(16).padStart(2, "0");
  const out = "#" + m(r, br) + m(g, bg) + m(b, bb);
  tintCache.set(key, out);
  return out;
}
const factionColor = (node) => (FACTIONS[node.faction] || FACTIONS.cross).color;

const HERO_X = 68;
const HERO_Y = 136;
const FONT8 = '8px "Fusion Pixel 8"';
const FONT12 = '12px "Fusion Pixel 12"';

const PIX_ROW = { idle: 0, move: 1, attack: 2, hurt: 3, death: 4 };
const PIX_FRAMES = { idle: 4, move: 4, attack: 6, hurt: 3, death: 6 };
const FOO_FRAMES = {
  esk: { idle: 6, move: 6, attack: 8, hurt: 4, death: 8 },
  ebow: { idle: 6, move: 6, attack: 12, hurt: 4, death: 8 },
};

// ── E5-S02：separate() 分桶 + 倍速子步（2026-12-20）────────────────────────
// separate() 改前是 90 单位全量两两比较（n(n-1)/2 = 4005 次/帧，O(n²)）。
// 改后按 y 分桶：桶高 24 > 最大两两碰撞阈值（妖王 r14 + 妖将 r10 − 1 = 23），
// 所以只需要比对同桶与左右相邻桶（|Δy| ≥ 24 的一对必不碰撞）。
// 同桶 / 相邻桶内的候选按下标升序归并，成对处理顺序与「i 升序、j 升序」的全量写法一致，
// 只是跳过了一开始就不碰撞的对 → 1× 行为与改前逐帧一致（bench 指纹可复核）。
const SEP_BUCKET = 24;
const SEP_BUCKETS = 16; // y ∈ [0, 270) → 最多 12 桶，留余量
const sepBuckets = Array.from({ length: SEP_BUCKETS }, () => []);
const sepBucketOf = [];
const sepCursor = new Int32Array(SEP_BUCKETS);
const SEP_NONE = 0x7fffffff;

function sepBucketIndex(y) {
  const b = Math.floor(y / SEP_BUCKET);
  return b < 0 ? 0 : b >= SEP_BUCKETS ? SEP_BUCKETS - 1 : b;
}

// 每个桶的游标单调前进（i 递增）：返回桶 b 里第一个下标 > i 的位置。
function sepCursorAfter(b, i) {
  const arr = sepBuckets[b];
  let k = sepCursor[b];
  while (k < arr.length && arr[k] <= i) k += 1;
  sepCursor[b] = k;
  return k;
}

// 对 list 做一次分离推挤（原地修改 x/y）。stats 可选，累加：
// calls（调用次数）/ units（参与单位总数）/ cmp（实际比较对数）/ naive（全量两两对数 n(n-1)/2）。
// 导出给测试与 bench 用同一份计数口径；运行期只被 separate() 同步调用，不会重入。
export function separatePass(list, stats) {
  const n = list.length;
  for (let b = 0; b < SEP_BUCKETS; b += 1) sepBuckets[b].length = 0;
  sepBucketOf.length = n;
  for (let i = 0; i < n; i += 1) {
    const b = sepBucketIndex(list[i].y);
    sepBucketOf[i] = b;
    sepBuckets[b].push(i);
  }
  for (let b = 0; b < SEP_BUCKETS; b += 1) sepCursor[b] = 0;
  let cmp = 0;
  for (let i = 0; i < n; i += 1) {
    const a = list[i];
    const bi = sepBucketOf[i];
    const self = sepBuckets[bi];
    const left = bi > 0 ? sepBuckets[bi - 1] : null;
    const right = bi < SEP_BUCKETS - 1 ? sepBuckets[bi + 1] : null;
    let ps = sepCursorAfter(bi, i);
    let pl = left ? sepCursorAfter(bi - 1, i) : 0;
    let pr = right ? sepCursorAfter(bi + 1, i) : 0;
    for (;;) {
      const js = ps < self.length ? self[ps] : SEP_NONE;
      const jl = left && pl < left.length ? left[pl] : SEP_NONE;
      const jr = right && pr < right.length ? right[pr] : SEP_NONE;
      let j = js;
      if (jl < j) j = jl;
      if (jr < j) j = jr;
      if (j === SEP_NONE) break;
      if (j === js) ps += 1;
      else if (j === jl) pl += 1;
      else pr += 1;
      cmp += 1;
      const b = list[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const min = a.r + b.r - 1;
      if (d >= min) continue;
      const push = (min - d) * 0.35;
      dx /= d; dy /= d;
      if (!a.boss) { a.x -= dx * push; a.y -= dy * push; }
      if (!b.boss) { b.x += dx * push; b.y += dy * push; }
    }
  }
  if (stats) {
    stats.calls += 1;
    stats.units += n;
    stats.cmp += cmp;
    stats.naive += (n * (n - 1)) / 2;
  }
  return cmp;
}

// 倍速固定子步上限（秒）。3× 时一帧总量 = wall × speed ≤ 0.034 × 3 = 0.102s，拆成 ≤0.034s 的子步后，
// 投射物每子步位移 ≤ 210 × 0.034 ≈ 7.1px < 最小碰撞直径（见 tests/perf-substep.test.mjs 的验证），
// 不会一帧跨过单位。1× 时 dt = wall ≤ 0.034 → 恒 1 步，与改前逐帧一致。
export const FRAME_STEP_MAX = 0.034;
export function substepsFor(dt) {
  return Math.max(1, Math.ceil(dt / FRAME_STEP_MAX));
}

export function createGame({ images, anims, heroAnims, cloneAnims, audio, ui, debugAllowed = false }) {
  const canvas = document.getElementById("view");
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = false;

  // S3-CLONE-WIRE-01（2026-12-22）：毫毛分身专用动画（assets/sprites/clone/{idle,attack}，72×64、锚点 [36,57]）。
  // 结构与 heroAnims 相同：{ frames, durations, anchor, total, loop }。
  // 缺省（测试/工具的旧调用只传 heroAnims）时退回小圣的 idle/attack，保证不崩。
  const cAnims = cloneAnims && cloneAnims.idle && cloneAnims.attack
    ? cloneAnims
    : { idle: heroAnims.idle, attack: heroAnims.attack };

  // E5-S04 / Q7=A 发布门禁：只有 ?debug=1 才放开调试与倍速。
  // 正式模式（默认）下 G.debug 恒为 false、G.speed 恒为 1，free 购买与画布热区都不生效。
  const ALLOW_DEBUG = !!debugAllowed;

  const G = {
    mode: "levels",
    level: LEVELS[0],
    time: 0,
    left: 46,
    blight: 0,
    kills: 0,
    runXian: 0,
    killXian: 0,
    entities: [],
    shots: [],
    sparks: [],
    marks: [],
    hero: null,
    boss: null,
    bossOut: false,
    ended: false,
    pointer: { x: 200, y: 136 },
    pointerIn: false,
    panX: 0,
    panY: 0,
    treeZoom: 1,
    // 2026-12-21（DEF-S2-QA-03）：进入神通树默认不选中节点、不展开详情面板
    // （避免遮挡根节点右缘与底部仙缘条）；点节点后再选中并展开详情。
    selected: null,
    cd: {},
    shake: 0,
    bg: null,
    queue: [],
    speed: 1,
    debug: false,
    // E5-S02 测量口径（bench / 测试读取）：separate 调用次数、参与单位总数、实际比较对数、全量两两对数。
    sepStats: { calls: 0, units: 0, cmp: 0, naive: 0 },
    // 仅测试/工具：数组时记录每个子步的投射物位移（默认 null，运行期零开销）。
    trace: null,
  };

  const bgs = {};
  const tintCache = new Map();

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  // E5-S01：敌人/友军列表改用可复用的缓冲，不再每次 filter 都新建数组
  // （updateEnemy 每敌每帧要 friends()，旧写法是 O(n²) 级分配）。
  // entitySeq 在任何增删实体、任何单位死亡时 +1，缓存随之失效，
  // 所以拿到的列表与「当场重新 filter 一遍」结果完全一致。列表是共享缓冲：
  // 调用方只读、不要保存引用跨帧使用；也不要一边遍历一边再调 enemies()/friends()。
  let entitySeq = 0;
  let enemySeq = -1;
  let friendSeq = -1;
  const enemyList = [];
  const friendList = [];

  function bumpEntities() { entitySeq += 1; }

  function refillTeam(list, team) {
    list.length = 0;
    for (const e of G.entities) if (e.hp > 0 && e.team === team) list.push(e);
    return list;
  }
  function enemies() {
    if (enemySeq !== entitySeq) { refillTeam(enemyList, "enemy"); enemySeq = entitySeq; }
    return enemyList;
  }
  function friends() {
    if (friendSeq !== entitySeq) { refillTeam(friendList, "ally"); friendSeq = entitySeq; }
    return friendList;
  }
  function nearest(from, list, limit = Infinity) {
    let best = null;
    let bestD = limit;
    for (const e of list) {
      const d = dist(from, e);
      if (d < bestD) { best = e; bestD = d; }
    }
    return best;
  }

  function makeUnit(kind, x, y, extra = {}) {
    const def = KINDS[kind] || KINDS.skeleton;
    const hp = extra.hp || def.hp;
    return {
      kind,
      team: extra.team || (kind === "hero" || kind === "clone" || kind === "monkey" || kind === "archer" ? "ally" : "enemy"),
      name: extra.name || def.name,
      x, y,
      hp, hpMax: hp,
      dmg: extra.dmg || def.dmg,
      range: def.range,
      atkCd: def.cd,
      cd: Math.random() * 0.3,
      speed: def.speed,
      r: def.r,
      sheet: def.sheet,
      sprite: def.sprite,
      ranged: !!def.ranged,
      shot: def.shot || "bolt",
      elite: !!def.elite,
      boss: !!extra.boss,
      xian: extra.xian ?? def.xian ?? 0,
      facing: extra.facing || "right",
      state: "idle",
      anim: Math.random(),
      flash: 0,
      root: 0,
      burn: 0,
      burnDps: 0,
      burnAcc: 0,
      slot: extra.slot || null,
      life: extra.life ?? Infinity,
      clone: !!extra.clone,
      hero: !!extra.hero,
      tint: extra.tint || null,
      hold: !!extra.hold,
      clip: extra.hero || extra.clone ? "idle" : "",
      clipMs: 0,
      clipDone: false,
      hitSent: false,
    };
  }

  function playClip(e, name) {
    if (!e || e.clip === "death") return;
    if (name !== "death" && e.hp <= 0) return;
    e.clip = name;
    e.clipMs = 0;
    e.clipDone = false;
    e.hitSent = name !== "attack";
  }

  // S3-T1（v0.8.1 热修）：普攻弹道按「出手瞬间」的当前瞄准点重算方向与射程。
  // 旧实现用 355ms 前起手时的 e.aimAng，且 life 固定 0.55（175 × 0.55 ≈ 96 逻辑像素的隐性射程），
  // 目标移动/死亡后会朝旧方向打空，远处敌人瞄准了也打不到（PRD v2.0 §「操作与瞄准」没有射程限制）。
  // life 上限 BOLT_LIFE_MAX = 2.6s：小圣 (68,136) 到屏幕最远角 (480,0)/(480,270) ≈ 434px ÷ 175 ≈ 2.48s + 余量，
  // 保证屏幕内任何瞄准点都打得到；越界弹道由 updateShots 的屏幕边界裁掉，长 life 不增加成本。
  const BOLT_SPEED = 175;
  const BOLT_LIFE_MIN = 0.55;
  const BOLT_LIFE_MAX = 2.6;
  function releaseBolt(e) {
    const m = mods();
    const color = m.form === 0 ? "#e7c07a" : "#ffe56a";
    const aim = aimPoint();
    const ang = Math.atan2(aim.y - e.y, aim.x - e.x);
    const d = Math.hypot(aim.x - e.x, aim.y - e.y);
    const life = Math.min(BOLT_LIFE_MAX, Math.max(BOLT_LIFE_MIN, d / BOLT_SPEED + 0.2));
    shoot(e, ang, { speed: BOLT_SPEED, dmg: dealt(e), color, r: 2, life, pierce: m.pierce || 0 });
  }

  function frameIndex(clip, ms) {
    const durations = clip.durations;
    let t = ms;
    if (clip.loop) {
      t = ((ms % clip.total) + clip.total) % clip.total;
    }
    let acc = 0;
    for (let i = 0; i < durations.length; i++) {
      acc += durations[i];
      if (t < acc) return i;
    }
    return durations.length - 1;
  }

  function advanceClip(e, dt) {
    const clip = heroAnims[e.clip] || heroAnims.idle;
    if (e.clip === "death" && e.clipDone) return;
    e.clipMs += dt * 1000;
    if (e.clip === "attack" && !e.hitSent && e.clipMs >= 355) {
      e.hitSent = true;
      releaseBolt(e);
    }
    if (!clip.loop && e.clipMs >= clip.total) {
      if (e.clip === "death") {
        e.clipMs = clip.total - 1;
        e.clipDone = true;
        return;
      }
      e.clip = "idle";
      e.clipMs = 0;
      e.hitSent = false;
    }
  }

  function beginCast(e) {
    if (!e || e.hp <= 0 || e.clip === "death") return;
    // 校准 v2 M2（2026-12-21）：施法不打断普攻——攻击动作中不切 cast，技能照常结算
    if (e.clip === "attack") return;
    playClip(e, "cast");
  }

  // ── S3-CLONE-WIRE-01（2026-12-22）：毫毛分身的动作与出弹时序 ─────────────────
  // idle = 1 帧循环（400ms，先不做呼吸动画）；attack = 12 帧 ≈ 1000ms 的 oneshot 挥棍。
  // 12 帧里第 7 帧（f07 impact-lunge，0-based 下标 6）是下劈发力点，帧起点 = 前 6 帧时长和 ≈ 498ms。
  // 弹道在跨过该时刻的那一帧射出（不是起手瞬间），随后收招回 idle；
  // e.cd = KINDS.clone.cd = 1.0s = 攻击动画总长 → 一轮「举棒 → 棒到 → 出弹 → 收招」正好接下一轮。
  // 用独立的 cAnims / clip 状态机，不走 advanceClip（那套是 heroAnims + 小圣 355ms 出手，不能混用）。
  const CLONE_HIT_FRAME = 6;
  const CLONE_HIT_MS = cAnims.attack.durations.slice(0, CLONE_HIT_FRAME).reduce((s, d) => s + d, 0);

  function playCloneClip(e, name) {
    if (!e || e.hp <= 0) return;
    e.clip = name;
    e.clipMs = 0;
    e.hitSent = name !== "attack";
  }

  // 出手：沿用原有参数（最近 140 内、160 速、#9ad7ff、life 0.5），只是把「找目标」挪到发力点。
  // 目标在发力点重新取一次（起手到发力点约 0.5s，原目标可能已死或走出射程）。
  function cloneShoot(e) {
    const t = nearest(e, enemies(), e.range);
    if (!t) return;
    const ang = Math.atan2(t.y - e.y, t.x - e.x);
    shoot(e, ang, { speed: 160, dmg: dealt(e), color: "#9ad7ff", life: 0.5 });
  }

  function advanceCloneClip(e, dt) {
    const clip = cAnims[e.clip] || cAnims.idle;
    e.clipMs += dt * 1000;
    if (e.clip === "attack" && !e.hitSent && e.clipMs >= CLONE_HIT_MS) {
      e.hitSent = true;
      cloneShoot(e);
    }
    if (!clip.loop && e.clipMs >= clip.total) {
      e.clip = "idle";
      e.clipMs = 0;
      e.hitSent = false;
      e.state = "idle";
    }
  }

  // E2-S03 胜负同帧竞态显式定序：「妖王先死则胜」。
  // - 妖王先死 → onKill(boss) 置 winT（本局结果已锁定为胜），此后同帧/胜利演出期间小圣倒下不再置败；
  // - 小圣先死 → 本函数置 G.ended=true，妖王随后同帧死亡时 onKill 的 `!G.ended` 不成立，不会改判胜利。
  function killHero() {
    if (!G.hero || G.hero.clip === "death") return;
    G.hero.hp = 0;
    bumpEntities();
    if (G.winT > 0) return;
    G.ended = true;
    G.downT = heroAnims.death.total / 1000;
    playClip(G.hero, "death");
  }

  function blit16(g, img, id, dx, dy) {
    const sx = (id % 16) * 16;
    const sy = Math.floor(id / 16) * 16;
    g.drawImage(img, sx, sy, 16, 16, dx, dy, 16, 16);
  }

  function syncView() {
    if (canvas.width !== VW || canvas.height !== VH) {
      canvas.width = VW;
      canvas.height = VH;
    }
    ctx.imageSmoothingEnabled = false;
  }

  // E5-S01：viewCrop() 每次都要 canvas.getBoundingClientRect()（一次布局读取）。
  // 旧写法在 updateEnemy 里每敌每帧调 playBand() → 90 敌 ≈ 90 次/帧，属于 layout thrash。
  // 现在帧级缓存：每帧最多量一次，帧内复用；窗口尺寸/方向/全屏/滚动变化时立刻失效。
  let frameCrop = null;
  let frameBand = null;

  function measureViewCrop() {
    const rect = canvas.getBoundingClientRect();
    const vv = window.visualViewport;
    const vh = vv && vv.height ? vv.height : window.innerHeight;
    const topCss = Math.max(0, (vv ? vv.offsetTop : 0) - rect.top);
    const bottomCss = Math.max(0, rect.bottom - ((vv ? vv.offsetTop : 0) + vh));
    const scale = rect.height / VH || 1;
    return {
      top: topCss / scale,
      bottom: bottomCss / scale,
      scale,
    };
  }

  function viewCrop() {
    if (!frameCrop) frameCrop = measureViewCrop();
    return frameCrop;
  }

  function playBand() {
    if (frameBand) return frameBand;
    const crop = viewCrop();
    const top = Math.max(40, Math.ceil(crop.top + 36));
    const bottom = Math.min(VH - 22, Math.floor(VH - crop.bottom - 16));
    frameBand = { top, bottom: Math.max(top + 24, bottom) };
    return frameBand;
  }

  function invalidateView() {
    frameCrop = null;
    frameBand = null;
  }

  // S3-T1 补遗（v0.8.1）：神通树默认视图的「底部安全带」= 画布被 cover 裁掉的下沿高度。
  // 默认 panY=-110 时根节点 sweep（世界 y 316..340）下沿在 230-crop.bottom，
  // 余额框（高 22、距底 12）上沿在 236-crop.bottom → 两者恒定相距 6 逻辑像素，
  // 视口再矮（如 844×390 裁掉约 24px）也不会被余额框压住；panY 状态仍保持 -110 不变。
  function treeShiftY() {
    return viewCrop().bottom;
  }
  function treePanY() {
    return G.panY - treeShiftY();
  }

  window.addEventListener("resize", invalidateView);
  window.addEventListener("orientationchange", invalidateView);
  document.addEventListener("scroll", invalidateView, true);
  document.addEventListener("fullscreenchange", invalidateView);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", invalidateView);
    window.visualViewport.addEventListener("scroll", invalidateView);
  }

  function drawMap() {
    ctx.drawImage(images.battlefield, 0, 0);
  }

  // E2-S02（2026-12-20）：三关场景表现区分——按关叠一层低透明度色调（js/data.js 的 LEVELS[].tint，
  // alpha ≤ 0.18 保持「地面低对比」）。画在地图之上、所有单位与特效之下，不碰 HUD、不改地图像素，
  // 也不引入新素材；填色外扩 8px 是为了摇屏（translate）时不露出没染色的一圈边。
  function drawLevelTint() {
    const t = G.level.tint;
    if (!t) return;
    ctx.fillStyle = t;
    ctx.fillRect(-8, -8, VW + 16, VH + 16);
  }

  // DR-22 弹性口径（2026-12-20）：地面以整张场景图为主（assets/maps/battlefield.png，480×270 原图 1:1 绘制，
  // 不硬缩非整数倍），三关共用同一张底图；区分靠 E2-S02 的每关色调层 drawLevelTint()（LEVELS[].tint，低透明度）。
  function ensureBgs() {
    if (bgs[1]) return;
    for (const level of LEVELS) bgs[level.id] = images.battlefield;
  }

  function deploy() {
    const m = mods();
    G.entities = [];
    const hero = makeUnit("hero", HERO_X, HERO_Y, { hero: true, hp: m.hp, team: "ally", facing: "right" });
    hero.hp = hero.hpMax = m.hp;
    G.hero = hero;
    G.entities.push(hero);
    const band = playBand();
    const nArch = m.archers;
    for (let i = 0; i < nArch; i++) {
      const y = band.top + ((band.bottom - band.top) * (i + 0.5)) / nArch;
      const a = makeUnit("archer", 11, y, { team: "ally", slot: { x: 11, y }, hold: true, facing: "right" });
      G.entities.push(a);
    }
    const cols = m.monkeyCols;
    for (let col = 0; col < cols; col++) {
      const count = 4;
      for (let i = 0; i < count; i++) {
        const y = band.top + 8 + ((band.bottom - band.top - 16) * (i + 0.5)) / count;
        const x = 30 + col * 16;
        G.entities.push(makeUnit("monkey", x, y, { team: "ally", slot: { x, y }, facing: "right" }));
      }
    }
    bumpEntities();
  }

  function spawnEnemy(kind, x, y) {
    // E2-S05：同屏敌人上限收进 TUNING.enemyCap（原裸数 90，值未改）。
    if (enemies().length >= TUNING.enemyCap) return;
    const band = playBand();
    const e = makeUnit(kind, x ?? VW + 8 + Math.random() * 16, y ?? (band.top + Math.random() * (band.bottom - band.top)));
    e.facing = "left";
    if (kind === "boss") {
      const spec = G.level.boss;
      e.hp = e.hpMax = spec.hp;
      e.dmg = spec.dmg;
      e.speed = spec.speed;
      e.name = spec.name;
      e.xian = spec.xian;
      e.boss = true;
      e.tint = spec.tint;
      e.x = VW - 20;
      e.y = HERO_Y;
      G.boss = e;
    }
    G.entities.push(e);
    bumpEntities();
  }

  function pickKind() {
    const elapsed = G.level.duration - G.left;
    const pool = G.level.pool.filter((p) => elapsed >= p.at);
    let total = 0;
    for (const p of pool) total += p.w;
    let r = Math.random() * total;
    for (const p of pool) {
      r -= p.w;
      if (r <= 0) return p.kind;
    }
    return "skeleton";
  }

  // E5-S03：击杀不再每次写 localStorage（旧 onKill 每杀一只 persist() 一次，
  // 高密度波次里是「每帧若干次同步写盘」）。改成脏标记 + 墙上时钟每 ≥1s 落一次，
  // 结算 / 暂停 / 退回 / 切后台 / 关页面前强制 flush。
  // 取舍：进程被强杀或崩溃时最多丢 ≤1s 的击杀仙缘增量；购买（tryBuy）、通关、结算都即时写盘，不丢。
  const SAVE_FLUSH_SEC = 1;
  let saveDirty = false;
  let saveAcc = 0;

  function markSaveDirty() { saveDirty = true; }

  // force=true 表示「不管有没有脏数据都写一次」（进入关卡、结算这类状态切换）。
  function flushSave(force) {
    if (!saveDirty && !force) return false;
    saveDirty = false;
    saveAcc = 0;
    persist();
    return true;
  }

  // tickSave 收的是「真实墙钟间隔」（未 clamp、未乘倍速的帧间隔）：
  // 低帧率（如 10fps）下也按实际经过的秒数累计，保证「最多丢 ≤1s」在慢机上同样成立（DEF-S1-02）。
  function tickSave(wall) {
    if (!saveDirty) { saveAcc = 0; return; }
    saveAcc += wall;
    if (saveAcc >= SAVE_FLUSH_SEC) flushSave(false);
  }

  const flushOnExit = () => { flushSave(false); };
  window.addEventListener("pagehide", flushOnExit);
  window.addEventListener("beforeunload", flushOnExit);

  // E2-S04 暂停/恢复（单一入口，API / Esc / 可见性 / 画布热区都走这里）：
  // battle → paused：落盘 + 暂停音频（环境音停播、音效静音）+ 显示暂停界面。
  // paused → battle：恢复模拟 + 恢复音频 + 隐藏暂停界面。
  function pause() {
    if (G.mode !== "battle") return false;
    flushSave(false);
    G.mode = "paused";
    audio.setPaused?.(true);
    ui.showPause();
    return true;
  }

  function resume() {
    if (G.mode !== "paused") return false;
    G.mode = "battle";
    audio.setPaused?.(false);
    ui.showBattle();
    return true;
  }

  // Esc：battle↔paused 互切；result / tree / levels / start 一律不动（不产生非法状态）。
  function togglePause() {
    if (G.mode === "battle") return pause();
    if (G.mode === "paused") return resume();
    return false;
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "hidden") return; // 回前台不自动继续：停在暂停界面（E2-S04）
    flushSave(false);
    if (G.mode === "battle") pause(); // 切后台自动暂停：冻结模拟 + 停音频 + 落盘
  });

  function startLevel(id) {
    // E2-S01：关卡查找与解锁校验走 data.js 单一事实源；不存在/未解锁一律拦截（不切模式、不写档）。
    const level = levelById(id);
    if (!level || !levelOpen(level.id)) return false;
    ensureBgs();
    G.mode = "battle";
    G.level = level;
    G.time = 0;
    G.left = level.duration;
    G.blight = 0;
    G.kills = 0;
    G.runXian = 0;
    G.killXian = 0;
    G.shots = [];
    G.sparks = [];
    G.marks = [];
    G.queue = [];
    G.boss = null;
    G.bossOut = false;
    G.ended = false;
    G.shake = 0;
    // S3-T1（v0.8.1 热修）：离开/重开战斗时瞄准回落（pointerIn=false → 自动锁最近敌人）
    G.pointerIn = false;
    castMissReset();
    // E2-S05：开局初始冷却来自 TUNING.skill.*.initCd（原裸数表，值未改）；新增技能必须在这里和 TUNING 同时加键。
    G.cd = {
      sweep: TUNING.skill.sweep.initCd,
      eye: TUNING.skill.eye.initCd,
      root: TUNING.skill.root.initCd,
      clone: TUNING.skill.clone.initCd,
      cloud: TUNING.skill.cloud.initCd,
      giant: TUNING.skill.giant.initCd,
    };
    G.bg = bgs[level.id];
    save.last = level.id;
    flushSave(true);
    deploy();
    // E2-S05 / 校准 v2：开战初铺怪走 TUNING.prefill（near / far，当前值见 data.js TUNING.prefill）。
    for (let i = 0; i < TUNING.prefill.near; i++) spawnEnemy(pickKind(), 130 + Math.random() * 70);
    for (let i = 0; i < TUNING.prefill.far; i++) spawnEnemy(pickKind(), 220 + Math.random() * 250);
    ui.showBattle();
    audio.setPaused?.(false);
    audio.unlock();
    audio.startMusic();
    return true;
  }

  function aimPoint() {
    if (G.pointerIn) return G.pointer;
    const n = nearest(G.hero, enemies(), 999);
    return n ? { x: n.x, y: n.y } : { x: HERO_X + 90, y: HERO_Y };
  }

  function dealt(e) {
    const m = mods();
    if (e.hero || e.clone) return e.dmg * m.atk;
    if (e.kind === "archer") return e.dmg * m.archerAtk;
    if (e.kind === "monkey") return e.dmg * m.monkeyAtk;
    return e.dmg;
  }

  function damage(e, amount, opt = {}) {
    if (!e || e.hp <= 0) return;
    amount = Math.max(1, Math.round(amount));
    e.hp -= amount;
    if (!e.hero) e.flash = 0.08;
    if (opt.burn) {
      e.burn = Math.max(e.burn, 2.4);
      e.burnDps = opt.burn;
    }
    if (opt.kb && !e.boss && !e.hero) {
      const from = opt.from || G.hero;
      const a = Math.atan2(e.y - from.y, e.x - from.x);
      e.x += Math.cos(a) * opt.kb;
      e.y += Math.sin(a) * opt.kb;
    }
    if (opt.root) e.root = Math.max(e.root, opt.root);
    if (e.hero) audio.play("soft", 0.18);
    else if (!opt.quiet) audio.play(e.boss ? "punch2" : "hit1", 0.16);
    if (e.hp <= 0) {
      e.hp = 0;
      bumpEntities();
      burst(e.x, e.y, e.team === "enemy" ? "#f6d48a" : "#ffb0b0", e.boss ? 14 : 5);
      if (e.team === "enemy") onKill(e);
      if (e.hero) killHero();
    }
  }

  function onKill(e) {
    if (e.rewarded) return;
    e.rewarded = true;
    G.kills += 1;
    const gain = Math.max(1, Math.round((e.xian || 1) * G.level.xianMul));
    save.xian += gain;
    G.runXian += gain;
    G.killXian += gain;
    save.stats.kills += 1;
    const heal = mods().regen;
    if (heal && G.hero && G.hero.hp > 0) G.hero.hp = Math.min(G.hero.hpMax, G.hero.hp + heal);
    markSaveDirty();
    audio.play("coin", 0.2);
    if (e.boss && !G.ended) {
      G.ended = true;
      G.winT = 0.7;
    }
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 18 + Math.random() * 50;
      G.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.28 + Math.random() * 0.2, color, s: 1 + (Math.random() * 2 | 0) });
    }
  }

  function shoot(from, ang, opt) {
    const speed = opt.speed || 150;
    G.shots.push({
      x: from.x + Math.cos(ang) * 8,
      y: from.y - 8 + Math.sin(ang) * 4,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      g: opt.g || 0,
      team: from.team,
      dmg: opt.dmg,
      r: opt.r || 2,
      life: opt.life || 0.8,
      pierce: opt.pierce || 0,
      burn: opt.burn || 0,
      color: opt.color || "#7ef6ff",
      trail: opt.trail !== false,
      hit: new Set(),
    });
  }

  function shootArc(from, to, dmg) {
    const t = clamp(dist(from, to) / 150, 0.38, 0.95);
    const grav = 150;
    G.shots.push({
      x: from.x + 6,
      y: from.y - 8,
      vx: (to.x - from.x) / t,
      vy: (to.y - from.y - 8) / t - 0.5 * grav * t,
      g: grav,
      team: "ally",
      dmg,
      r: 2,
      life: 1.3,
      pierce: 0,
      burn: 0,
      color: "#f4f0e4",
      trail: true,
      hit: new Set(),
    });
  }

  function mark(x, y, r, color, life = 0.28) {
    G.marks.push({ x, y, r, color, life, max: life });
  }

  // S3-T1（v0.8.1 热修）：自动施放空放治理——施放前 / 延迟落点执行时都要确认命中集合非空。
  // 空放时取消本次施放并返还冷却（恢复为 0 = 就绪），不播空特效/音效；
  // castMiss 记一个按 G.time 的小防重入窗口（不按冷却），防止「触发条件成立但落点/判定范围为空」时
  // 每帧重复排队、冷却抖动。冷却 / 倍率 / 范围 / 自动释放优先级全部沿用 TUNING.skill，不改数值。
  const CAST_MISS_LOCK = 0.5;
  const castMiss = { giant: -1, root: -1, eye: -1, sweep: -1 };
  function castMissReset() {
    for (const k of Object.keys(castMiss)) castMiss[k] = -1;
  }

  function autoCast() {
    const h = G.hero;
    if (!h || h.hp <= 0 || h.clip === "death") return;
    const m = mods();
    // E2-S05：各神通的冷却 / 倍率 / 范围统一来自 TUNING.skill（只搬家不改值）。
    const sk = TUNING.skill;
    const aim = aimPoint();
    const ang = Math.atan2(aim.y - h.y, aim.x - h.x);
    const near = enemies().filter((e) => dist(e, h) < sk.giant.near);
    if (rank("giant") && G.cd.giant <= 0 && G.time >= castMiss.giant
      && (near.length >= sk.giant.minNear || (G.boss && G.boss.hp > 0 && dist(G.boss, h) < sk.giant.bossRange))) {
      G.cd.giant = sk.giant.cd;
      G.queue.push({ t: 0.24, run() {
        const targets = enemies().filter((e) => dist(e, h) < sk.giant.radius);
        if (!targets.length) {
          G.cd.giant = 0;
          castMiss.giant = G.time + CAST_MISS_LOCK;
          return;
        }
        mark(h.x, h.y, 72, "#ffb020", 0.32);
        for (const e of targets) damage(e, dealt(h) * sk.giant.dmgMul, { kb: sk.giant.kb, from: h });
        G.shake = 6;
        audio.play("punch2", 0.5);
        burst(h.x, h.y, "#ffd060", 16);
      } });
      beginCast(h);
      return;
    }
    if (rank("root") && G.cd.root <= 0 && G.time >= castMiss.root && near.length >= sk.root.minNear) {
      G.cd.root = sk.root.cd;
      G.queue.push({ t: 0.26, run() {
        // 延迟落点：执行时按当前瞄准点重取落点（指针移动 / 原目标已死就不再打旧点）
        const a = aimPoint();
        const x = clamp(a.x, HERO_X + 22, VW - 16);
        const y = clamp(a.y, 16, VH - 16);
        const targets = enemies().filter((e) => dist(e, { x, y }) < sk.root.radius);
        if (!targets.length) {
          G.cd.root = 0;
          castMiss.root = G.time + CAST_MISS_LOCK;
          return;
        }
        mark(x, y, 34, "#7ef6ff", 0.34);
        for (const e of targets) damage(e, dealt(h) * sk.root.dmgMul, { root: m.rootDur, quiet: true });
        audio.play("click", 0.35);
      } });
      beginCast(h);
      return;
    }
    if (rank("eye") && G.cd.eye <= 0 && G.time >= castMiss.eye) {
      if (!enemies().length) {
        castMiss.eye = G.time + CAST_MISS_LOCK;
      } else {
        // 发射瞬间按当前瞄准点重算角度（不再沿用 autoCast 开头的旧角度）
        const shotAim = aimPoint();
        const shotAng = Math.atan2(shotAim.y - h.y, shotAim.x - h.x);
        G.cd.eye = sk.eye.cd;
        shoot(h, shotAng, { speed: sk.eye.speed, dmg: dealt(h) * sk.eye.dmgMul, pierce: sk.eye.pierce, burn: sk.eye.burnMul * m.burn, color: "#ffcf4a", r: 3, life: sk.eye.life });
        audio.blip(680, 0.08, "square", 0.03);
        beginCast(h);
        return;
      }
    }
    if (rank("sweep") && G.cd.sweep <= 0 && G.time >= castMiss.sweep) {
      // 先按当前瞄准方向找扇形内的目标；找不到就不进入冷却（空放不扣 CD）
      const targets = [];
      for (const e of enemies()) {
        if (dist(e, h) > sk.sweep.range) continue;
        let diff = Math.atan2(e.y - h.y, e.x - h.x) - ang;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > sk.sweep.arc) continue;
        targets.push(e);
      }
      if (targets.length) {
        G.cd.sweep = sk.sweep.cd;
        const cx = h.x + Math.cos(ang) * 26;
        const cy = h.y + Math.sin(ang) * 14;
        mark(cx, cy, 28, "#9af6ff", 0.22);
        for (const e of targets) damage(e, dealt(h) * sk.sweep.dmgMul, { kb: sk.sweep.kb, from: h });
        audio.play("slice", 0.35);
        beginCast(h);
        return;
      }
      castMiss.sweep = G.time + CAST_MISS_LOCK;
    }
    if (m.cloudHits >= sk.cloud.minHits && G.cd.cloud <= 0) {
      const picks = enemies().slice().sort((a, b) => dist(a, h) - dist(b, h)).slice(0, m.cloudHits);
      if (picks.length >= sk.cloud.minPicks) {
        G.cd.cloud = sk.cloud.cd;
        for (const e of picks) {
          damage(e, dealt(h) * sk.cloud.dmgMul, { from: h });
          G.sparks.push({ x: h.x, y: h.y - 10, x2: e.x, y2: e.y, life: 0.18, color: "#fff4a8", bolt: true, s: 1 });
        }
        audio.play("click", 0.3);
        beginCast(h);
        return;
      }
    }
    if (rank("clone") && G.cd.clone <= 0) {
      // S3-CLONE-WIRE-01（2026-12-22）：一次放 TUNING.skill.clone.count（3）只，不再有「已有分身就不放」的限制。
      // 同场只保留一批：先收掉上一批（正常节奏 life 6.5 < cd 13，这里不会触发，只是兜底，
      // 防止以后调数值 / 暂停恢复后场上叠出 6 只）。
      G.cd.clone = sk.clone.cd;
      for (const e of friends()) if (e.clone) { e.hp = 0; e.life = 0; }
      // 三点排开在小圣右前方（不要叠在一起）：上 / 中 / 下，y 用 playBand() 夹到场地内，
      // 每只的脚底各自落在自己的地面线上（锚点 [36,57] 对齐 e.y）。
      // 纵向间距 44px = 分身本体高度（72×64 画格里本体约 44px 高，见 assets/sprites/clone）：
      // 间距再小（如 18px）三只会在画面上糊成一只，所以按本体高度取 44。
      const band = playBand();
      const spots = [[HERO_X + 14, HERO_Y - 36], [HERO_X + 26, HERO_Y + 8], [HERO_X + 14, HERO_Y + 52]];
      for (let i = 0; i < sk.clone.count; i += 1) {
        const [sx, sy] = spots[i % spots.length];
        const x = clamp(sx, 12, VW - 12);
        const y = clamp(sy, band.top, band.bottom);
        const c = makeUnit("clone", x, y, { team: "ally", clone: true, life: sk.clone.life, facing: "right" });
        c.dmg = h.dmg * sk.clone.dmgMul;
        G.entities.push(c);
        burst(c.x, c.y, "#9ad7ff", 8);
      }
      bumpEntities();
      audio.play("cloth", 0.35);
      beginCast(h);
    }
  }

  function heroAttack(dt) {
    const h = G.hero;
    if (!h) return;
    if (h.hp <= 0) {
      if (h.clip !== "death") playClip(h, "death");
      advanceClip(h, dt);
      return;
    }
    advanceClip(h, dt);
    if (h.cd > 0) h.cd -= dt;
    // 校准 v2 M2（2026-12-21）：heroAttack 只被 attack/death 拦住，cast 不再吞掉普攻节拍
    if (h.clip === "attack" || h.clip === "death") return;
    if (h.cd > 0) return;
    h.facing = "right";
    h.cd = Math.max(heroAnims.attack.total / 1000, h.atkCd / mods().aspd);
    playClip(h, "attack");
  }

  function updateAlly(e, dt) {
    if (e.hero) return;
    if (e.clone) {
      e.life -= dt;
      if (e.life <= 0) { e.hp = 0; bumpEntities(); return; }
      advanceCloneClip(e, dt);
      e.cd -= dt;
      // S3-CLONE-WIRE-01：冷却到点且有目标才起手（有目标才播攻击动作，避免空挥）。
      // 起手瞬间就把 e.cd 顶到 atkCd（1.0s = 动画总长），出弹由 advanceCloneClip 在 f07 触发。
      if (e.clip !== "attack" && e.cd <= 0) {
        const t = nearest(e, enemies(), e.range);
        if (t) {
          e.cd = e.atkCd;
          e.state = "attack";
          playCloneClip(e, "attack");
        }
      }
      return;
    }
    const slot = e.slot;
    if (e.ranged) {
      e.x = slot.x;
      e.y = slot.y;
      e.cd -= dt;
      e.anim += dt;
      const t = nearest(e, enemies(), e.range);
      if (t && e.cd <= 0) {
        e.cd = e.atkCd;
        e.state = "attack";
        e.anim = 0;
        shootArc(e, t, dealt(e));
      } else if (e.anim > 0.25) e.state = "idle";
      return;
    }
    e.cd -= dt;
    const t = nearest(e, enemies(), 64);
    if (t && dist(e, t) <= e.range + 2) {
      e.state = "attack";
      if (e.cd <= 0) {
        e.cd = e.atkCd;
        e.anim = 0;
        damage(t, dealt(e), { from: e });
      }
    } else if (t) {
      const tx = clamp(t.x, slot.x, slot.x + 14);
      const ty = clamp(t.y, slot.y - 12, slot.y + 12);
      step(e, tx, ty, dt);
      e.state = "move";
    } else {
      step(e, slot.x, slot.y, dt);
      e.state = dist(e, slot) > 2 ? "move" : "idle";
    }
    e.anim += dt;
    e.x = clamp(e.x, slot.x - 2, slot.x + 16);
    e.y = clamp(e.y, slot.y - 14, slot.y + 14);
  }

  function step(e, tx, ty, dt) {
    const dx = tx - e.x;
    const dy = ty - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const sp = e.speed * (e.root > 0 ? 0 : 1);
    e.x += (dx / d) * sp * dt;
    e.y += (dy / d) * sp * dt;
    if (Math.abs(dx) > 1) e.facing = dx < 0 ? "left" : "right";
  }

  function updateEnemy(e, dt) {
    if (e.root > 0) {
      e.root -= dt;
      e.state = "idle";
      e.anim += dt;
      return;
    }
    if (e.burn > 0) {
      e.burn -= dt;
      e.burnAcc += dt;
      if (e.burnAcc > 0.45) {
        e.burnAcc = 0;
        damage(e, e.burnDps || 3, { quiet: true });
        if (e.hp <= 0) return;
      }
    }
    e.cd -= dt;
    e.anim += dt;
    const foes = friends();
    const target = nearest(e, foes, e.ranged ? e.range : 48) || G.hero;
    if (target && dist(e, target) <= e.range) {
      e.state = "attack";
      if (e.cd <= 0) {
        e.cd = e.atkCd;
        e.anim = 0;
        if (e.ranged) {
          const ang = Math.atan2(target.y - e.y, target.x - e.x);
          shoot(e, ang, { speed: 90, dmg: e.dmg, color: "#ff5a3c", life: 1.1, trail: true, g: 20 });
        } else damage(target, e.dmg, { from: e });
      }
    } else {
      const home = target || { x: HERO_X, y: e.y };
      step(e, home.x, home.y, dt);
      e.state = "move";
      e.facing = "left";
    }
    const band = playBand();
    e.y = clamp(e.y, band.top, band.bottom);
    e.x = clamp(e.x, -8, VW + 20);
  }

  function updateShots(dt) {
    const trace = G.trace;
    for (const p of G.shots) {
      const x0 = trace ? p.x : 0;
      const y0 = trace ? p.y : 0;
      p.life -= dt;
      if (p.g) p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // E5-S02 测试钩子：G.trace 为数组时记录本子步的位移段（默认 null，不分配）。
      if (trace) trace.push({ team: p.team, x0, y0, x1: p.x, y1: p.y, r: p.r });
      if (p.trail) {
        G.sparks.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.28, color: p.color, s: 1 });
      }
      const list = p.team === "enemy" ? friends() : enemies();
      for (const e of list) {
        if (p.hit.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - 6 - p.y) < e.r + p.r) {
          damage(e, p.dmg, { burn: p.burn, from: p });
          p.hit.add(e);
          if (p.pierce > 0) p.pierce -= 1;
          else p.life = 0;
          if (p.life <= 0) break;
        }
      }
    }
    G.shots = G.shots.filter((p) => p.life > 0 && p.x > -20 && p.x < VW + 30 && p.y > -30 && p.y < VH + 30);
  }

  // E5-S01：复用同一块缓冲做「可分离单位」列表，避免每帧一次 filter 分配。
  const separateList = [];
  const drawOrderList = [];

  function separate() {
    separateList.length = 0;
    for (const e of G.entities) if (e.hp > 0 && !e.hold && !e.hero) separateList.push(e);
    // E5-S02：按 y 分桶筛近邻（separatePass），比较次数记入 G.sepStats 供 bench / 测试采集。
    separatePass(separateList, G.sepStats);
    if (G.hero) { G.hero.x = HERO_X; G.hero.y = HERO_Y; }
  }

  function finish(win, reason) {
    if (G.mode === "result") return;
    // E2-S03 定序兜底：「妖王先死则胜」——只要胜利计时还挂着，失败结算不得抢跑。
    if (!win && G.winT > 0) return;
    G.mode = "result";
    // 结算对账口径：本局仙缘 G.runXian = 击杀所得 G.killXian + 通关奖励 bonus（失败局 bonus = 0），
    // 且 save.xian 的增量与 G.runXian 完全一致（见 tests/flow-closure.test.mjs）。
    // E2-S05：奖励系数收进 TUNING.bonus（base 10 / perLevel 6，值未改）。
    const bonus = win ? Math.round((TUNING.bonus.base + G.level.id * TUNING.bonus.perLevel) * G.level.xianMul) : 0;
    if (bonus) {
      save.xian += bonus;
      G.runXian += bonus;
    }
    if (win) {
      save.cleared[G.level.id] = true;
      save.stats.clears += 1;
    }
    // 结算一定落盘：把 pending 的击杀增量连同通关奖励一起写掉。
    flushSave(true);
    ui.showResult({
      win, reason, bonus,
      kills: G.kills,
      xian: G.runXian,
      killXian: G.killXian,
      time: G.time,
      level: G.level,
      hp: Math.max(0, Math.round(G.hero.hp)),
    });
    audio.play(win ? "ui" : "soft", 0.4);
  }

  function update(dt) {
    if (G.mode !== "battle") return;
    G.time += dt;
    if (!G.bossOut) {
      G.left -= dt;
      if (G.left <= 0) {
        G.left = 0;
        G.bossOut = true;
        spawnEnemy("boss");
        G.shake = 5;
        audio.play("boss", 0.5);
      }
    }
    for (const k of Object.keys(G.cd)) G.cd[k] = Math.max(0, G.cd[k] - dt);
    const m = mods();
    // 校准 v2 M1（2026-12-21）：妖气只守到妖王登场，登场即止（不再累积、不再扣血）
    if (!G.bossOut) G.blight += dt * G.level.blight;
    if (G.hero && G.hero.hp > 0 && !G.bossOut) {
      const n = Math.floor(G.blight);
      // 每关可调的妖气伤害系数（E2-S07）：缺省回退 TUNING.blightDmgFallback（0.42）保留旧行为。
      const dps = n * (G.level.blightDmg ?? TUNING.blightDmgFallback) * (1 - m.resist);
      if (dps > 0) G.hero.hp -= dps * dt;
      if (G.hero.hp <= 0) killHero();
    }
    heroAttack(dt);
    autoCast();
    for (const e of G.entities) {
      if (e.hp <= 0 || e.hero) continue;
      if (e.flash > 0) e.flash -= dt;
      if (e.team === "ally") updateAlly(e, dt);
      else updateEnemy(e, dt);
    }
    if (G.hero && G.hero.flash > 0) G.hero.flash -= dt;
    for (const q of G.queue) {
      q.t -= dt;
      if (q.t <= 0 && !q.done) {
        q.done = true;
        q.run();
      }
    }
    G.queue = G.queue.filter((q) => !q.done);
    updateShots(dt);
    if (!G.bossOut) {
      const prog = 1 - G.left / G.level.duration;
      G.spawnAcc = (G.spawnAcc || 0) + dt;
      // E2-S05 / 校准 v2：刷怪节奏与批次档位收进 TUNING.spawn（every / ramp / everyMin / batch*，当前值见 data.js TUNING.spawn）。
      const sp = TUNING.spawn;
      const interval = Math.max(sp.everyMin, sp.every - prog * sp.ramp);
      if (G.spawnAcc >= interval) {
        G.spawnAcc = 0;
        const batch = sp.batchBase + (prog > sp.batchAt1 ? sp.batchAdd1 : 0) + (prog > sp.batchAt2 ? sp.batchAdd2 : 0);
        for (let i = 0; i < batch; i++) spawnEnemy(pickKind());
      }
    }
    separate();
    G.entities = G.entities.filter((e) => e.hero || e.hp > 0);
    bumpEntities();
    G.marks.forEach((mk) => { mk.life -= dt; });
    G.marks = G.marks.filter((mk) => mk.life > 0);
    G.sparks.forEach((s) => {
      s.life -= dt;
      s.x += (s.vx || 0) * dt;
      s.y += (s.vy || 0) * dt;
    });
    G.sparks = G.sparks.filter((s) => s.life > 0);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 14);
    // E2-S03 同帧定序「妖王先死则胜」：killHero 在 winT 挂起时不置 downT；
    // 即便两者都归零同帧到达，finish 也会拒绝 winT>0 时的失败结算，随后由胜利分支收尾。
    if (G.downT > 0) {
      G.downT -= dt;
      if (G.downT <= 0) finish(false, "小圣被妖气和妖怪压倒了");
    }
    if (G.winT > 0) {
      G.winT -= dt;
      if (G.winT <= 0) finish(true, `${G.level.boss.name}退了`);
    }
  }

  function tintOf(img, tint) {
    const key = (img.src || img.width) + tint;
    if (tintCache.has(key)) return tintCache.get(key);
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-atop";
    const color = tint === "bone" ? "rgba(255,220,140,0.45)" : tint === "pale" ? "rgba(180,210,255,0.5)" : tint === "demon" ? "rgba(255,80,40,0.4)" : "rgba(120,220,255,0.35)";
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    tintCache.set(key, c);
    return c;
  }

  function drawHeroFrame(e) {
    const clip = heroAnims[e.clip] || heroAnims.idle;
    const img = clip.frames[frameIndex(clip, e.clipMs)];
    if (!img) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(e.x - clip.anchor[0]), Math.round(e.y - clip.anchor[1]));
  }

  // S3-CLONE-WIRE-01（2026-12-22）：毫毛分身按 72×64 大画格 1:1 绘制，锚点 [36, 57]（脚底落在 e.y）。
  // 锚点列 x=36 正好是 72 宽的一半 → 朝向 left 时原地水平镜像（scale(-1,1)）落点不变。
  // 受击闪白 e.flash 与其它单位一致（叠一层 lighter 重绘）。
  function drawCloneFrame(e) {
    const clip = cAnims[e.clip] || cAnims.idle;
    const img = clip.frames[frameIndex(clip, e.clipMs)];
    if (!img) return;
    ctx.imageSmoothingEnabled = false;
    const dx = Math.round(e.x - clip.anchor[0]);
    const dy = Math.round(e.y - clip.anchor[1]);
    if (e.facing === "left") {
      ctx.save();
      ctx.translate(dx + img.width, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      if (e.flash > 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.55;
        ctx.drawImage(img, 0, 0);
      }
      ctx.restore();
      return;
    }
    ctx.drawImage(img, dx, dy);
    if (e.flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.55;
      ctx.drawImage(img, dx, dy);
      ctx.restore();
    }
  }

  function drawUnit(e) {
    let img;
    let sx = 0;
    let sy = 0;
    let sw = 16;
    let sh = 16;
    let flip = false;
    // 脚底对齐偏移：48px 原件脚底在帧内第 41 行（原 24px 副本在第 20 行），下移 3px 保持与旧版同一落地点。
    let foot = 2;
    const state = e.state === "attack" ? "attack" : e.state === "move" ? "move" : "idle";
    // S3-CLONE-WIRE-01：毫毛分身有自己的 12 帧挥棍动作（sheet 仍是 hero），必须排在小圣分支前面。
    if (e.clone) {
      drawCloneFrame(e);
      return;
    } else if (e.sheet === "hero") {
      drawHeroFrame(e);
      return;
    } else if (e.sheet === "ally") {
      img = images[e.sprite];
      sw = 24; sh = 24;
      const frame = Math.floor(e.anim * 10) % 4;
      sx = frame * 24;
      sy = (state === "attack" ? 1 : 0) * 24;
    } else if (e.sheet === "boss") {
      img = images.boss48;
      sw = 48; sh = 48;
      const frame = Math.floor(e.anim * 8) % 4;
      sx = frame * 48;
      sy = (state === "attack" ? 1 : 0) * 48;
      flip = true;
      if (e.tint) img = tintOf(img, e.tint);
    } else if (e.sheet === "pix16" || e.sheet === "pix32") {
      img = images[e.sprite];
      sw = e.sheet === "pix16" ? 16 : 32;
      sh = sw;
      const frames = PIX_FRAMES[state] || 4;
      const frame = Math.floor(e.anim * 8) % frames;
      sx = frame * sw;
      sy = (PIX_ROW[state] || 0) * sh;
      flip = e.facing !== "right";
    } else if (e.sheet === "tiny") {
      const book = anims[e.sprite];
      const face = e.facing === "right" ? "right" : "left";
      const key = `${state === "attack" ? "attack1" : state}_${face}`;
      const rects = (book && (book[key] || book[`${state}_left`] || book.idle_left)) || [[0, 0, 16, 16, 120]];
      const frame = Math.floor(e.anim * 8) % rects.length;
      const r = rects[frame];
      img = images[e.sprite === "slime" ? "slime32" : "spore32"];
      sx = r[0]; sy = r[1]; sw = r[2]; sh = r[3];
    } else if (e.sheet === "foozle") {
      const who = e.sprite;
      const face = e.facing === "right" ? "right" : "left";
      img = images[`${who}-${face}-${state}`] || images[`${who}-left-idle`];
      // E2-S09（Q8-C）：回到 48×48 原件 1:1，不再用 24px 降采样副本。
      sw = 48; sh = 48;
      foot = 5;
      const frames = (FOO_FRAMES[who] && FOO_FRAMES[who][state]) || 6;
      const frame = Math.floor(e.anim * 10) % frames;
      sx = frame * 48;
    }
    if (!img) return;
    const dw = sw;
    const dh = sh;
    const dx = Math.round(e.x - dw / 2);
    const dy = Math.round(e.y - dh + foot);
    ctx.save();
    if (e.flash > 0) ctx.globalAlpha = 1;
    if (flip) {
      ctx.translate(Math.round(e.x), dy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, sw, sh, Math.round(-dw / 2), 0, dw, dh);
      if (e.flash > 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.55;
        ctx.drawImage(img, sx, sy, sw, sh, Math.round(-dw / 2), 0, dw, dh);
      }
    } else {
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      if (e.flash > 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.55;
        ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      }
    }
    ctx.restore();
    if (e.boss && e.hp > 0) {
      /* boss hp is in the corner HUD */
    } else if (e.elite && e.hp < e.hpMax) {
      ctx.fillStyle = "#22080c";
      ctx.fillRect(e.x - 7, e.y - sh - 2, 14, 2);
      ctx.fillStyle = "#e23b3b";
      ctx.fillRect(e.x - 7, e.y - sh - 2, 14 * (e.hp / e.hpMax), 2);
    }
  }

  function drawHourglass(x, y) {
    ctx.fillStyle = "#f2f2f2";
    ctx.fillRect(x, y, 7, 1);
    ctx.fillRect(x, y + 8, 7, 1);
    ctx.fillRect(x + 1, y + 1, 1, 2);
    ctx.fillRect(x + 5, y + 1, 1, 2);
    ctx.fillRect(x + 2, y + 3, 1, 1);
    ctx.fillRect(x + 4, y + 3, 1, 1);
    ctx.fillRect(x + 3, y + 4, 1, 1);
    ctx.fillRect(x + 2, y + 5, 1, 2);
    ctx.fillRect(x + 4, y + 5, 1, 2);
    ctx.fillRect(x + 1, y + 7, 5, 1);
  }

  // E2-S05（2026-12-20）双重输入入口收口：**DOM 为唯一主入口**。
  // 原先画布内还画着一套倍速/调试按钮（SPEED_BTN / DEBUG_BTN + drawPixelButton + drawBattleTools，
  // 其中 drawBattleTools 早已没有任何调用点）并在 canvas pointerdown 里用 hitBox 抢点击；
  // 现在这两块画布按钮与热区整体删除，界面入口只剩 DOM 按钮 #btn-speed / #btn-debug（E5-S04 门禁不变：
  // 正式模式按钮带 hidden + disabled，CSS 再兜一层）。下面两个函数只保留为调试 API（DOM 按钮与 __xs 调用）。
  function cycleSpeed() {
    if (!ALLOW_DEBUG) return;
    if (G.mode !== "battle") return;
    const order = [1, 2, 3];
    const i = order.indexOf(G.speed || 1);
    G.speed = order[(i + 1) % order.length];
    audio.play("click", 0.25);
    ui.syncBattleHud?.();
  }

  function toggleDebug() {
    if (!ALLOW_DEBUG) return;
    if (G.mode !== "battle") return;
    G.debug = !G.debug;
    audio.play("click", 0.25);
    ui.syncBattleHud?.();
  }

  function drawHud() {
    const h = G.hero;
    if (!h) return;
    const oy = Math.round(viewCrop().top);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#111";
    ctx.fillRect(40, 3 + oy, 18, 18);
    const portrait = heroAnims.idle.frames[0];
    ctx.drawImage(portrait, 14, 4, 16, 16, 41, 4 + oy, 16, 16);
    ctx.strokeStyle = "#eee";
    ctx.strokeRect(40.5, 3.5 + oy, 17, 17);

    const ratio = clamp(h.hp / h.hpMax, 0, 1);
    ctx.fillStyle = "#14080c";
    ctx.fillRect(61, 5 + oy, 54, 8);
    ctx.fillStyle = "#d42828";
    ctx.fillRect(61, 5 + oy, Math.round(54 * ratio), 8);
    ctx.strokeStyle = "#f4f4f4";
    ctx.strokeRect(61.5, 5.5 + oy, 53, 7);
    ctx.font = FONT8;
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(String(Math.max(0, Math.ceil(h.hp))), 119, 5 + oy);

    const n = Math.floor(G.blight);
    ctx.fillStyle = n >= 6 ? "#e6e25a" : "#d5e07a";
    ctx.fillText(`妖气 ${n}`, 41, 24 + oy);
    ctx.fillStyle = "#1a1408";
    ctx.fillRect(41, 34 + oy, 62, 3);
    ctx.fillStyle = "#f0c14a";
    ctx.fillRect(41, 34 + oy, Math.round(62 * ((G.kills % 8) / 8)), 3);

    if (!G.boss || G.boss.hp <= 0) {
      ctx.fillStyle = "#0c0c0c";
      ctx.fillRect(VW - 52, 4 + oy, 46, 16);
      ctx.strokeStyle = "#f2f2f2";
      ctx.strokeRect(VW - 51.5, 4.5 + oy, 45, 15);
      ctx.fillStyle = "#fff";
      ctx.font = FONT8;
      ctx.textAlign = "right";
      ctx.fillText(String(Math.max(0, Math.ceil(G.left))), VW - 20, 7 + oy);
      drawHourglass(VW - 16, 7 + oy);
    } else {
      ctx.fillStyle = "#0c0c0c";
      ctx.fillRect(VW - 118, 4 + oy, 112, 18);
      ctx.strokeStyle = "#f2f2f2";
      ctx.strokeRect(VW - 117.5, 4.5 + oy, 111, 17);
      const bimg = tintOf(images.boss48, G.boss.tint || "demon");
      ctx.drawImage(bimg, 0, 0, 48, 48, VW - 114, 5 + oy, 16, 16);
      const br = clamp(G.boss.hp / G.boss.hpMax, 0, 1);
      ctx.fillStyle = "#2a080c";
      ctx.fillRect(VW - 94, 8 + oy, 80, 7);
      ctx.fillStyle = "#e23b3b";
      ctx.fillRect(VW - 94, 8 + oy, Math.round(80 * br), 7);
      ctx.strokeStyle = "#fff";
      ctx.strokeRect(VW - 94.5, 8.5 + oy, 79, 6);
    }
    // E2-S05：画布上不再画暂停/倍速/调试按钮（改前右上角那套画布按钮已删除）。
    // DOM 为唯一主入口：#btn-pause / #btn-speed / #btn-debug（热区按触屏尺寸 44px，见 css/game.css）。
  }

  function icon(id, x, y, g = ctx) {
    const box = (dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect(x + dx, y + dy, w, h); };
    if (id === "eye") {
      box(3, 6, 10, 4, "#ff5530");
      box(7, 7, 2, 2, "#fff");
    } else if (id === "burn") {
      box(6, 3, 4, 6, "#ff8a1e");
      box(5, 8, 6, 4, "#ffd060");
    } else if (id === "archers" || id === "volley") {
      box(4, 3, 1, 10, "#d5e4f4");
      box(8, 6, 5, 1, "#fff");
      if (id === "volley") box(8, 4, 5, 1, "#9ad7ff");
    } else if (id === "hp") {
      box(4, 5, 3, 3, "#e23b3b");
      box(9, 5, 3, 3, "#e23b3b");
      box(5, 8, 6, 4, "#e23b3b");
    } else if (id === "resist") {
      box(4, 4, 8, 8, "#203018");
      box(7, 5, 2, 6, "#b7e07a");
    } else if (id === "root" || id === "root2") {
      g.strokeStyle = "#67d0ff";
      g.strokeRect(x + 3.5, y + 3.5, 9, 9);
      if (id === "root2") box(7, 7, 2, 2, "#67d0ff");
    } else if (id === "giant") {
      box(3, 3, 10, 10, "#ffb020");
      box(6, 6, 4, 4, "#fff4c4");
    } else if (id === "cloud") {
      box(3, 8, 10, 3, "#fff4c4");
      box(5, 6, 6, 2, "#fff");
    } else if (id === "clone") {
      box(3, 4, 4, 8, "#9ad7ff");
      box(9, 6, 4, 6, "#dff4ff");
    } else if (id === "monkeys" || id === "line") {
      box(5, 4, 6, 5, "#e0b070");
      box(6, 10, 4, 4, "#8a4e28");
      if (id === "line") box(2, 8, 2, 4, "#c48848");
    } else if (id === "sweep") {
      box(3, 8, 4, 1, "#9af6ff");
      box(5, 6, 4, 1, "#9af6ff");
      box(7, 4, 5, 1, "#fff");
    } else if (id === "bolt") {
      box(4, 8, 8, 2, "#7ef6ff");
      box(10, 7, 2, 4, "#fff");
    } else if (id === "gold") {
      box(7, 2, 2, 12, "#ffe56a");
      box(5, 3, 6, 2, "#fff4c4");
    } else if (id === "atk" || id === "aspd") {
      box(7, 2, 2, 12, "#ffd36a");
      box(4, 6, 8, 2, id === "aspd" ? "#fff" : "#ffd36a");
    } else if (id === "pierce") {
      box(2, 8, 8, 2, "#ffe56a");
      box(10, 7, 3, 4, "#fff");
    } else if (id === "shot") {
      box(4, 3, 1, 10, "#d5e4f4");
      box(8, 5, 5, 1, "#ffe56a");
      box(8, 8, 5, 1, "#fff");
    } else if (id === "brave") {
      box(5, 4, 6, 5, "#e0b070");
      box(6, 10, 4, 4, "#8a4e28");
      box(2, 3, 2, 2, "#ff5a3c");
    } else if (id === "regen") {
      box(7, 3, 2, 10, "#7ddea0");
      box(3, 7, 10, 2, "#7ddea0");
    } else {
      box(7, 3, 2, 10, "#c48848");
      box(4, 11, 8, 2, "#8a5528");
    }
  }

  function drawNodeFace(g, node, x = node.x, y = node.y) {
    g.imageSmoothingEnabled = false;
    if (node.art && images[node.art]) {
      g.drawImage(images[node.art], x, y);
      return;
    }
    icon(node.icon, x + 4, y + 4, g);
  }

  // 未开放节点（E1-S06 / Q3=C）的「置灰 + 角标」画法，树画布和详情小图标共用一份。
  // 返回 true 表示这个节点已经画完，调用方不用再画正常图标或前置问号。
  // 注意：drawNodeFace 用传进来的 g 画，所以这里可以放到任何 2D 上下文上（树 / 详情图标）。
  function drawPlannedFace(g, node, ox, oy) {
    if (!isPlanned(node)) return false;
    g.save();
    g.globalAlpha = 0.28;
    drawNodeFace(g, node, ox, oy);
    g.restore();
    const bx = ox + NODE_SIZE - 9;
    const by = oy + NODE_SIZE - 9;
    g.fillStyle = "#08090c";
    g.fillRect(bx, by, 9, 9);
    g.fillStyle = "#6d6d6d";
    g.font = FONT8;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("未", bx + 4.5, by + 4);
    return true;
  }

  function throughNode(x1, y1, x2, y2, skip) {
    let n = 0;
    for (const node of NODES) {
      if (skip.has(node)) continue;
      const cx = node.x + NODE_SIZE / 2;
      const cy = node.y + NODE_SIZE / 2;
      if (x1 === x2 && cx === x1 && cy > Math.min(y1, y2) && cy < Math.max(y1, y2)) n += 1;
      if (y1 === y2 && cy === y1 && cx > Math.min(x1, x2) && cx < Math.max(x1, x2)) n += 1;
    }
    return n;
  }

  function orthoLink(parent, node) {
    const ax = parent.x + NODE_SIZE / 2;
    const ay = parent.y + NODE_SIZE / 2;
    const bx = node.x + NODE_SIZE / 2;
    const by = node.y + NODE_SIZE / 2;
    if (ax === bx || ay === by) return [[ax, ay, bx, by]];
    const skip = new Set([parent, node]);
    const viaParent = [[bx, by, ax, by], [ax, by, ax, ay]];
    const viaChild = [[bx, by, bx, ay], [bx, ay, ax, ay]];
    const cost = (segs) => segs.reduce((sum, seg) => sum + throughNode(seg[0], seg[1], seg[2], seg[3], skip), 0);
    return cost(viaParent) <= cost(viaChild) ? viaParent : viaChild;
  }

  function drawTree() {
    ctx.fillStyle = "#07080d";
    ctx.fillRect(0, 0, VW, VH);
    ctx.save();
    ctx.translate(Math.round(G.panX), Math.round(treePanY()));
    ctx.scale(G.treeZoom, G.treeZoom);
    // 线宽按缩放反比，屏幕上的描边粗细始终约等于 1 个逻辑像素（与缩放前一致）。
    ctx.lineWidth = 1 / G.treeZoom;
    for (const node of NODES) {
      const planned = isPlanned(node);
      const col = factionColor(node);
      for (const pid of node.requires || []) {
        const parent = NODES.find((n) => n.id === pid);
        if (!parent) continue;
        ctx.beginPath();
        for (const [x1, y1, x2, y2] of orthoLink(parent, node)) {
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        const on = rank(node.id) > 0;
        // 连线取子节点的派系色：已点亮亮、未点亮中暗、未开放更暗，三层亮度就能读出进度。
        ctx.strokeStyle = planned ? tint(col, 0.8) : on ? tint(col, 0.3) : tint(col, 0.55);
        ctx.stroke();
      }
    }
    for (const node of NODES) {
      const planned = isPlanned(node);
      const col = factionColor(node);
      const owned = rank(node.id) >= maxRank(node);
      const partial = rank(node.id) > 0 && !owned;
      const ready = !planned && prereqMet(node) && !owned;
      const locked = !planned && !prereqMet(node) && rank(node.id) <= 0;
      // 派系色进底色与描边：已点亮最满、可购买略浅、前置未满足/未开放压暗。
      ctx.fillStyle = planned ? tint(col, 0.9, "#08090c")
        : owned || partial ? tint(col, 0.74)
          : ready ? tint(col, 0.86) : tint(col, 0.9);
      ctx.fillRect(node.x, node.y, NODE_SIZE, NODE_SIZE);
      if (planned) {
        // 未开放（Q3=C）：图标压暗 + 灰色「未」角标，和「前置未满足」的问号区分开。
        drawPlannedFace(ctx, node, node.x, node.y);
      } else if (locked) {
        ctx.fillStyle = tint(col, 0.32);
        ctx.font = FONT8;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", node.x + NODE_SIZE / 2, node.y + NODE_SIZE / 2 + 1);
      } else drawNodeFace(ctx, node);
      ctx.strokeStyle = G.selected === node.id ? "#ffffff"
        : planned ? tint(col, 0.72)
          : locked ? tint(col, 0.56)
            : col;
      // 描边画在 24px 格子外侧，不盖住图标自己的像素。
      ctx.strokeRect(node.x - 0.5, node.y - 0.5, NODE_SIZE + 1, NODE_SIZE + 1);
      // 可购买：外圈脉动金色描边（金=可行动，色=派系，两层不抢）。
      if (ready) {
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(G.time * 4.5 + (node.x + node.y) * 0.015));
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = "#ffe27a";
        ctx.strokeRect(node.x - 2.5, node.y - 2.5, NODE_SIZE + 5, NODE_SIZE + 5);
        ctx.restore();
      }
      if ((node.max || 1) > 1 && rank(node.id) > 0) {
        ctx.fillStyle = "#e6c15a";
        for (let i = 0; i < rank(node.id); i++) ctx.fillRect(node.x + 2 + i * 3, node.y + NODE_SIZE - 2, 2, 1);
      }
    }
    ctx.restore();
    // 调试时只把余额显示成无限。save.xian 仍是真实数字，关闭调试后照常扣费。
    // S3-T1（v0.8.1 热修）：余额框按 measureText 实宽 + 左右内边距定宽、行高定高、垂直居中；
    // 旧实现用 label.length*10 估宽 + 固定 16 高 + textBaseline=top，真机缩放 / 中文像素字下文字会溢出框外。
    const label = ALLOW_DEBUG && G.debug ? "无限仙缘" : `${save.xian} 仙缘`;
    ctx.font = FONT12;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const textW = ctx.measureText(label).width;
    const boxPadX = 12;
    const boxH = 22;
    const boxW = Math.max(88, Math.ceil(textW + boxPadX * 2));
    const x = Math.round((VW - boxW) / 2);
    const labelY = Math.round(VH - 12 - boxH - viewCrop().bottom);
    ctx.fillStyle = "#0c0c0c";
    ctx.fillRect(x, labelY, boxW, boxH);
    ctx.strokeStyle = "#e6c15a";
    ctx.strokeRect(x + 0.5, labelY + 0.5, boxW - 1, boxH - 1);
    ctx.fillStyle = "#f0c14a";
    ctx.fillText(label, VW / 2, labelY + boxH / 2);
  }

  function drawBattle() {
    ctx.save();
    if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    if (images.battlefield) drawMap();
    else { ctx.fillStyle = "#121614"; ctx.fillRect(0, 0, VW, VH); }
    drawLevelTint();
    for (const mk of G.marks) {
      ctx.beginPath();
      ctx.arc(mk.x, mk.y, mk.r, 0, Math.PI * 2);
      ctx.strokeStyle = mk.color;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // E5-S01：阴影层/绘制层共用的绘制顺序表改成复用缓冲（原来每帧 filter+slice+sort 两次分配）。
    drawOrderList.length = 0;
    for (const e of G.entities) if (e.hp > 0 || e.hero) drawOrderList.push(e);
    const list = drawOrderList.sort((a, b) => a.y - b.y);
    for (const e of list) {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.beginPath();
      ctx.ellipse(e.x, e.y, Math.max(3, e.r * 0.8), Math.max(2, e.r * 0.35), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const e of list) drawUnit(e);
    for (const s of G.sparks) {
      if (s.bolt) {
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = clamp(s.life * 5, 0, 1);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = clamp(s.life * 4, 0, 1);
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
        ctx.globalAlpha = 1;
      }
    }
    for (const p of G.shots) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 2);
    }
    // S3-T1（v0.8.1 热修）：删除攻击时敌人身上的蓝色虚线圈（focus = nearest(..., 200) 的 #7ef6ff 圈，
    // 用户明确不需要）；技能落点预告 mark()（G.marks 的虚线圈）按 PRD 口径保留，画在 drawBattle 开头。
    ctx.restore();
    drawHud();
  }

  function draw() {
    syncView();
    if (G.mode === "tree") drawTree();
    else {
      if (!bgs[1]) ensureBgs();
      if (G.mode === "levels" || G.mode === "start") drawMap();
      else drawBattle();
    }
  }

  function pt(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * VW,
      y: ((e.clientY - rect.top) / rect.height) * VH,
    };
  }

  // 神通树视角（2026-12-20）：单指拖拽平移、双指捏合缩放、滚轮/触控板缩放。
  // 屏幕逻辑坐标 p 与世界坐标的关系：p = world * zoom + pan；节点仍用 24px 逻辑网格。
  const TREE_ZOOM_MIN = 0.6;
  const TREE_ZOOM_MAX = 2.6;
  const TREE_BOUNDS = (() => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of NODES) {
      x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y);
      x1 = Math.max(x1, n.x + NODE_SIZE); y1 = Math.max(y1, n.y + NODE_SIZE);
    }
    return { x0, y0, x1, y1 };
  })();
  const pointers = new Map();
  let drag = null;
  let pinch = null;

  // 保证树至少留 72 逻辑像素在屏内，缩放/拖拽都不会把树完全推出视野。
  function clampTreePan() {
    const z = G.treeZoom;
    const keep = 72;
    G.panX = clamp(G.panX, keep - TREE_BOUNDS.x1 * z, VW - keep - TREE_BOUNDS.x0 * z);
    // 纵向按「实际可视偏移」（treePanY）夹紧，保证底部安全带不会把树推出视野判据。
    const shift = treeShiftY();
    G.panY = clamp(G.panY - shift, keep - TREE_BOUNDS.y1 * z, VH - keep - TREE_BOUNDS.y0 * z) + shift;
  }
  function treeWorld(p) {
    return { x: (p.x - G.panX) / G.treeZoom, y: (p.y - treePanY()) / G.treeZoom };
  }
  function pinchInfo(ids) {
    const a = pointers.get(ids[0]);
    const b = pointers.get(ids[1]);
    if (!a || !b) return null;
    const pa = pt(a);
    const pb = pt(b);
    return {
      dist: Math.hypot(pa.x - pb.x, pa.y - pb.y),
      mid: { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 },
    };
  }
  function beginPinch() {
    const ids = [...pointers.keys()].slice(0, 2);
    const info = pinchInfo(ids);
    if (!info || info.dist < 1) return;
    // 记录双指中点对应的世界点：缩放全程让这个点跟着手指中点走，视觉不跑偏。
    pinch = { ids, dist0: info.dist, zoom0: G.treeZoom, world: treeWorld(info.mid) };
    drag = null;
  }
  function handOffToSinglePointer() {
    pinch = null;
    if (pointers.size === 1) {
      const [id, pos] = pointers.entries().next().value;
      // 从捏合过渡到单指拖拽：标记 moved，抬指时不误触节点。
      drag = { x: pos.clientX, y: pos.clientY, panX: G.panX, panY: G.panY, moved: true, pointerId: id };
    } else drag = null;
  }
  function nodeHitPad() {
    const rect = canvas.getBoundingClientRect();
    const cssPad = 22;
    return Math.max(0, (cssPad * (VW / Math.max(1, rect.width))) / G.treeZoom - NODE_SIZE / 2);
  }

  // 手势监听统一挂在 document（捕获阶段）：双指操作时经常有一根手指落在详情浮窗、图例或
  // 底部 dock 上，只监听 canvas 会漏掉那根手指、导致捏合失效。树界面内所有 pointer 都计入。
  let suppressTreeClickUntil = 0;

  // E2-S05 双重输入入口收口：**DOM 为唯一主入口**。
  // 改前这里还有（a）画布左上 16×16 逻辑像素的暂停热区（调 ui.pause）与（b）画布内倍速/调试按钮的 hitBox 判定。
  // 现在暂停只由 DOM 按钮 #btn-pause（以及 Esc / 切后台）触发，倍速与调试只由 #btn-speed / #btn-debug 触发；
  // canvas 上的指针事件只用于瞄准点（G.pointer），不再承担任何按钮语义。
  canvas.addEventListener("pointerdown", (e) => {
    const p = pt(e);
    G.pointer = p;
    G.pointerIn = true;
  });
  canvas.addEventListener("pointermove", (e) => {
    G.pointer = pt(e);
    G.pointerIn = true;
  });
  document.addEventListener("pointerdown", (e) => {
    if (G.mode !== "tree") return;
    pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    if (pointers.size === 1) {
      drag = {
        x: e.clientX, y: e.clientY, panX: G.panX, panY: G.panY,
        moved: false, pointerId: e.pointerId,
        // 只有从画布上起手的单指才参与节点点击；按在按钮/浮窗上仍按 UI 处理。
        onCanvas: e.target === canvas,
      };
      pinch = null;
    } else if (pointers.size >= 2) {
      beginPinch();
      // 捏合后短时间内吞掉 click，避免手指落点恰好是「点亮」等按钮时误触。
      suppressTreeClickUntil = performance.now() + 350;
    }
  }, true);
  document.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    if (G.mode !== "tree") return;
    // 兜底：如果已有两指在屏上而还没进入捏合，立刻开始。
    if (!pinch && pointers.size >= 2) beginPinch();
    if (pinch) {
      const info = pinchInfo(pinch.ids);
      if (!info) return;
      const zoom = clamp(pinch.zoom0 * (info.dist / pinch.dist0), TREE_ZOOM_MIN, TREE_ZOOM_MAX);
      G.treeZoom = zoom;
      // 以双指中点为锚：该中点对应的世界点始终跟着手指中点走。
      G.panX = info.mid.x - pinch.world.x * zoom;
      G.panY = info.mid.y - pinch.world.y * zoom + treeShiftY();
      clampTreePan();
      ui.followDetail();
      return;
    }
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    const dx = ((e.clientX - drag.x) / rect.width) * VW;
    const dy = ((e.clientY - drag.y) / rect.height) * VH;
    if (Math.hypot(dx, dy) > 8) drag.moved = true;
    G.panX = drag.panX + dx;
    G.panY = drag.panY + dy;
    clampTreePan();
    ui.followDetail();
  }, true);
  function finishTreePointer(e, cancelled) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (G.mode !== "tree") { pinch = null; drag = null; return; }
    if (pinch) {
      // 捏合中抬起一指：结束缩放，剩余一指转为拖拽（不触发点击）。
      if (pinch.ids.includes(e.pointerId) || pointers.size < 2) {
        suppressTreeClickUntil = Math.max(suppressTreeClickUntil, performance.now() + 300);
        handOffToSinglePointer();
      }
      return;
    }
    if (!drag || drag.pointerId !== e.pointerId) return;
    const wasTap = !cancelled && !drag.moved && drag.onCanvas;
    drag = null;
    if (!wasTap) return;
    const p = pt(e);
    const w = treeWorld(p);
    const pad = nodeHitPad();
    let best = null;
    let bestD = Infinity;
    for (const node of NODES) {
      if (w.x >= node.x - pad && w.x < node.x + NODE_SIZE + pad && w.y >= node.y - pad && w.y < node.y + NODE_SIZE + pad) {
        const d = Math.hypot(w.x - (node.x + NODE_SIZE / 2), w.y - (node.y + NODE_SIZE / 2));
        if (d < bestD) {
          best = node;
          bestD = d;
        }
      }
    }
    if (best) {
      G.selected = best.id;
      ui.showDetail(best);
      audio.play("click", 0.3);
    } else {
      // S3-T1（v0.8.1 热修）：点空白处收起详情浮窗（只有 wasTap 才走到这里，不与拖拽/捏合/suppressTreeClickUntil 冲突）
      G.selected = null;
      ui.hideDetail();
    }
  }
  document.addEventListener("pointerup", (e) => finishTreePointer(e, false), true);
  document.addEventListener("pointercancel", (e) => finishTreePointer(e, true), true);
  // 捏合结束后的短窗口内吞掉 click（捕获阶段、先于按钮自己的监听注册）。
  document.addEventListener("click", (e) => {
    if (performance.now() >= suppressTreeClickUntil) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);
  // 桌面预览/触控板：滚轮或双指捏合（浏览器以 ctrl+wheel 上报）以指针为中心缩放。
  document.addEventListener("wheel", (e) => {
    if (G.mode !== "tree") return;
    e.preventDefault();
    const p = pt(e);
    const world = treeWorld(p);
    const zoom = clamp(G.treeZoom * Math.exp(-e.deltaY * 0.0015), TREE_ZOOM_MIN, TREE_ZOOM_MAX);
    G.treeZoom = zoom;
    G.panX = p.x - world.x * zoom;
    G.panY = p.y - world.y * zoom + treeShiftY();
    clampTreePan();
    ui.followDetail();
  }, { passive: false });
  canvas.addEventListener("pointerleave", () => { G.pointerIn = false; });
  // S3-T1（v0.8.1 热修）：触屏 / 笔（pointerType !== "mouse"）在 pointerup / pointercancel 后视为离开战场，
  // G.pointerIn 回落 false → aimPoint() 自动锁定最近敌人（PRD「指针离开战场后自动锁定最近的妖兵」）。
  // 鼠标保持悬停语义（pointerleave 才回落）；按住不放期间仍以按点为瞄点（允许手动瞄准）。
  const releasePointerAim = (e) => {
    if (e && e.pointerType === "mouse") return;
    G.pointerIn = false;
  };
  window.addEventListener("pointerup", releasePointerAim);
  window.addEventListener("pointercancel", releasePointerAim);
  window.addEventListener("keydown", (e) => {
    // E2-S04：Esc 统一走 togglePause（battle↔paused），其它模式 no-op。
    if (e.key === "Escape") togglePause();
    if (e.key.toLowerCase() === "m") ui.mute();
  });

  let last = 0;
  function frame(ts) {
    // raw：rAF 时间戳的真实间隔（秒）；wall：模拟步长，钳到 ≤0.034s 防跳帧。
    const raw = last ? (ts - last) / 1000 : 0.016;
    const wall = Math.min(0.034, raw > 0 ? raw : 0.016);
    const real = raw > 0 ? raw : 0.016;
    last = ts;
    // 每帧开头放掉 viewCrop/playBand 缓存：一帧最多量一次布局（E5-S01）。
    invalidateView();
    if (G.mode === "tree") G.time += wall;
    // 正式模式恒按 1× 走；只有 ?debug=1 时 G.speed 才生效（E5-S04）。
    const speed = ALLOW_DEBUG ? (G.speed || 1) : 1;
    const dt = G.mode === "battle" ? wall * speed : wall;
    // E5-S02：倍速按固定子步推进（每子步 ≤ FRAME_STEP_MAX）；1× 时 substepsFor 恒为 1，
    // 仍是 update(dt / steps) 走一次、步长与改前完全相同。
    const steps = substepsFor(dt);
    for (let s = 0; s < steps; s += 1) {
      update(dt / steps);
      if (G.mode !== "battle") break; // 本帧内已结算（result）/切走 → 不再推进后续子步
    }
    draw();
    // 落盘节流用真实墙上时钟，不受 dt 钳制与倍速影响（E5-S03 / DEF-S1-02）。
    tickSave(real);
    requestAnimationFrame(frame);
  }

  function boot() {
    ensureBgs();
    G.mode = "start";
    G.bg = bgs[1];
    ui.showStart();
    requestAnimationFrame(frame);
  }

  function openTree(from) {
    G.treeReturn = from || (G.mode === "start" ? "start" : "levels");
    G.mode = "tree";
    G.treeZoom = 1;
    G.panX = 0;
    // 单根树从下往上（E-008 / 方案 §7）：根 sweep 在 y=316（底部居中），默认 panY=0 时在 270 屏外。
    // 初始下移 110 让根部入屏（可视 y≈110–380），向上拖可看顶部树冠。
    G.panY = -110;
    pointers.clear();
    drag = null;
    pinch = null;
    suppressTreeClickUntil = 0;
    // DEF-S2-QA-03：进入树默认收起详情（selected=null），根节点与底部仙缘条不被遮挡；
    // 玩家点节点后由树点击处理写 G.selected 并 showDetail，动线不变。
    G.selected = null;
    G.pointerIn = false;
    ui.showTree();
    ui.hideDetail?.();
  }

  function buy(id) {
    // free 只在调试模式生效，而且 tryBuy 对未开放节点仍然一律拒绝。
    const res = tryBuy(id, { free: ALLOW_DEBUG && !!G.debug });
    if (res.ok) {
      // tryBuy 已经 persist 过（含 pending 的击杀仙缘），清掉脏标记免得再写一次。
      saveDirty = false;
      saveAcc = 0;
    }
    audio.play(res.ok ? "ui" : "ui2", 0.4);
    const node = NODES.find((n) => n.id === id);
    if (node) ui.showDetail(node);
    return res;
  }

  return {
    boot, startLevel, openTree, buy, cycleSpeed, toggleDebug, pause, resume, togglePause, G,
    // S3-T1 补遗：详情浮窗锚点与树渲染共用同一纵向偏移（G.panY - viewCrop().bottom）。
    treePanY,
    // 给 ui.js 判断要不要显示调试/倍速按钮（E5-S04）。
    debugAllowed: ALLOW_DEBUG,
    paintNodeIcon(canvasEl, node) {
      const g = canvasEl.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, canvasEl.width, canvasEl.height);
      const planned = isPlanned(node);
      const col = factionColor(node);
      g.fillStyle = planned ? tint(col, 0.9, "#08090c") : tint(col, 0.82);
      g.fillRect(0, 0, NODE_SIZE, NODE_SIZE);
      const locked = !planned && !prereqMet(node) && rank(node.id) <= 0;
      if (drawPlannedFace(g, node, 0, 0)) {
        // 未开放：图标压暗 + 右下角灰色「未」
      } else if (locked) {
        g.fillStyle = "#888";
        g.font = FONT8;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("?", NODE_SIZE / 2, NODE_SIZE / 2 + 1);
      } else drawNodeFace(g, node, 0, 0);
    },
    toLevels() { flushSave(false); audio.setPaused?.(false); G.mode = "levels"; G.pointerIn = false; ui.showLevels(); },
    toStart() { flushSave(false); audio.setPaused?.(false); G.mode = "start"; G.pointerIn = false; ui.showStart(); },
    // 调试入口。enabled 为真时按钮高亮，点神通不扣仙缘；不改存档里的仙缘数字。
    // E2-S05 注：当前没有调用方（DOM 按钮走 ui.js 的 syncBattleHud / game.debug 状态），
    // 保留为只读查询 API（不动玩法、不写存档）；如需彻底删掉，建议与 E1-S02 的死分支清理一并处理。
    debugEntry() {
      return { enabled: ALLOW_DEBUG && !!G.debug, speed: ALLOW_DEBUG ? (G.speed || 1) : 1 };
    },
  };
}
