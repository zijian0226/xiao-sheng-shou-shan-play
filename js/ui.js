import { LEVELS, NODES, NODE_SIZE, FACTIONS, save, resetSave, clearTreeResetNotice, rank, prereqMet, nextCost, maxRank, suggestedLevel, isPlanned, isPath, levelOpen, levelCleared, nextLevelId, groundLabel } from "./data.js";

// 旧档整体回档后的一次性提示（方案 §8.1 / SV-05）：复用现有文本元素显示，不新造 DOM/CSS。
const TREE_RESET_NOTICE = "神通树已改版为单根树，存档已回档";

// S3-T2（v0.8.2 热修 · 真机试玩反馈「暂停不适合放在下面，可以放在倒计时左边」）：
// 右上 HUD 基准（与 js/game.js drawHud() 同一套逻辑坐标，单位 = 480×270 逻辑像素）：
//   top=4      倒计时框 / 妖王血条的上沿 y=4（+oy，oy = 顶部被裁掉的逻辑高度 = Math.round(viewCrop().top)）
//   rightLimit=362 = VW-118，妖王血条最左缘（VW-118..VW-6），比倒计时框（VW-52..VW-6）更靠左 → 取它做安全边界
//   gap=8      按钮右缘与 HUD 最左边界留 8 逻辑像素
//   hot=44     热区边长（CSS px，与 #battle-hud .hud-btn 的 min-width/min-height 44px 一致）
export const PAUSE_HUD = { vw: 480, vh: 270, top: 4, rightLimit: 480 - 118, gap: 8, hot: 44 };

// 把「右上 HUD 倒计时框 / 妖王血条左侧」换算成 CSS px（纯函数，便于单测；不碰 DOM）。
// 换算式（与 tools/smoke-browser.mjs 的 PAUSE_OVERLAP_EXPR 同源）：
//   scale     = rect.height / 270                                  // 1 逻辑像素 = 多少 CSS px（= --cover）
//   oy        = Math.round(max(0, viewTop - rect.top) / scale)     // 画布顶部被裁掉的逻辑高度（drawHud 的 oy）
//   hudTop    = rect.top + (4 + oy) * scale                        // HUD 顶（倒计时框 / 妖王血条上沿 y=4+oy）
//   rightEdge = rect.left + ((362 - 8) / 480) * rect.width         // 逻辑 x=354 = 妖王血条左缘 362 - 间隔 8
//   left      = rightEdge - 按钮宽，再夹进 [safe.left, 视口宽 - safe.right - 按钮宽]
//   top       = hudTop，再夹进 [safe.top, 可视底 - 按钮高 - safe.bottom]
// 返回 null 的三种情形（都由 css/game.css 的右上静态兜底接手，不硬算到屏幕外）：
//   ① 画布几何还没就绪（宽/高为 0）；② 竖屏（#rotate-hint 遮罩，is-portrait）；③ 右上 HUD 被裁出视口右缘。
export function pauseBtnPlacement({
  rect,
  vW,
  vH,
  viewTop = 0,
  bw = PAUSE_HUD.hot,
  bh = PAUSE_HUD.hot,
  safe = { top: 0, right: 0, bottom: 0, left: 0 },
  portrait = false,
} = {}) {
  if (!rect || !(rect.width > 0) || !(rect.height > 0) || !(vW > 0) || !(vH > 0)) return null;
  if (portrait) return null;
  const scale = rect.height / PAUSE_HUD.vh || 1;
  const oy = Math.round(Math.max(0, viewTop - rect.top) / scale);
  const hudTop = rect.top + (PAUSE_HUD.top + oy) * scale;
  const rightEdge = rect.left + ((PAUSE_HUD.rightLimit - PAUSE_HUD.gap) / PAUSE_HUD.vw) * rect.width;
  if (rightEdge > vW - safe.right) return null;
  const maxLeft = Math.max(safe.left, vW - safe.right - bw);
  const maxTop = Math.max(safe.top, viewTop + vH - safe.bottom - bh);
  return {
    left: Math.round(Math.min(maxLeft, Math.max(safe.left, rightEdge - bw))),
    top: Math.round(Math.min(maxTop, Math.max(safe.top, hudTop))),
  };
}

export function createUI(audio) {
  const $ = (id) => document.getElementById(id);
  let game = null;
  let startMenuReady = false;
  let levelsLeadDefault = null;
  let treeHintDefault = null;

  // 若存档带一次性回档提示：写入现有提示元素并立即清标记 + 落盘（只出现一次）。
  function showTreeResetNotice(el) {
    if (!el || !save.treeResetNotice) return false;
    el.textContent = TREE_RESET_NOTICE;
    clearTreeResetNotice();
    return true;
  }

  // 开始页背景视频播放保障（2026-12-20）：
  // 载入阶段视频尚未缓冲好、或 iOS 省电模式/无手势环境会拒绝首次 play()，且被拒后不会自己恢复，
  // 开始菜单就会停在 poster 静图。这里在菜单出现、数据就绪、回到前台与首次交互时重试。
  let startVideoRetryOnTap = false;
  function ensureStartVideo() {
    const video = $("start-video");
    if (!video) return;
    if (document.body.dataset.screen !== "start") return;
    if ($("screen-start").classList.contains("hidden")) return;
    if (!video.paused && !video.ended) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    const play = video.play();
    if (play && play.catch) {
      play.catch(() => {
        if (startVideoRetryOnTap) return;
        startVideoRetryOnTap = true;
        const retry = () => {
          startVideoRetryOnTap = false;
          document.removeEventListener("pointerdown", retry, true);
          document.removeEventListener("touchstart", retry, true);
          ensureStartVideo();
        };
        document.addEventListener("pointerdown", retry, true);
        document.addEventListener("touchstart", retry, true);
      });
    }
  }

  function hideAll() {
    for (const id of ["screen-start", "screen-levels", "tree-ui", "screen-pause", "screen-result", "loading", "battle-hud"]) {
      $(id).classList.add("hidden");
    }
  }

  // E5-S04：倍速与调试按钮只在 ?debug=1 下存在。正式模式直接隐藏并停止同步。
  function debugAllowed() {
    return !!(game && game.debugAllowed);
  }

  function hideDebugButtons() {
    syncDebugButtons();
  }

  // 调试/倍速按钮唯一的显隐开关：正式模式加 hidden（CSS body:not(.debug-mode) .hud-tools 是第二道保险）并禁用。
  function syncDebugButtons() {
    const allow = debugAllowed();
    for (const id of ["btn-speed", "btn-debug"]) {
      const btn = $(id);
      if (!btn) continue;
      btn.classList.toggle("hidden", !allow);
      btn.disabled = !allow;
    }
  }

  function syncBattleHud() {
    if (!game) return;
    if (!debugAllowed()) {
      hideDebugButtons();
      return;
    }
    syncDebugButtons();
    const speed = game.G.speed || 1;
    const speedBtn = $("btn-speed");
    const debugBtn = $("btn-debug");
    if (speedBtn) {
      speedBtn.textContent = `${speed}×`;
      speedBtn.classList.toggle("on", speed !== 1);
    }
    if (debugBtn) debugBtn.classList.toggle("on", !!game.G.debug);
  }

  // S3-T2（v0.8.2 热修）：把 #btn-pause 放到右上 HUD 倒计时框 / 妖王血条的左侧。
  // 画布是 480×270 逻辑坐标、由 --cover 缩放 + #stage 居中裁切，所以「倒计时左边」只能按当前视口换算成 CSS px。
  // 换算式在 pauseBtnPlacement()（见文件顶部注释与单测 tests/pause-placement.test.mjs）。
  // 触发时机：resize / orientationchange / visualViewport(resize,scroll) / fullscreenchange、
  //   画布尺寸变化（ResizeObserver，覆盖 index.html 里 fitStageSoon 的延迟重算）、以及进入战斗（showBattle）。
  // 拿不到几何 / 竖屏（#rotate-hint 遮罩）/ 右上 HUD 被裁出视口时清掉 inline，回到 css/game.css 的右上静态兜底。
  let safeProbe = null;
  // safe-area 四个内缩量：让浏览器用 env() 解析成 px（iOS 刘海 / 圆角 / 底部横条）。无 getComputedStyle 时按 0 处理。
  function readSafeInsets() {
    const zero = { top: 0, right: 0, bottom: 0, left: 0 };
    if (typeof getComputedStyle !== "function" || !document.body || typeof document.createElement !== "function") return zero;
    if (!safeProbe) {
      safeProbe = document.createElement("div");
      safeProbe.setAttribute("aria-hidden", "true");
      safeProbe.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:0;height:0;visibility:hidden;pointer-events:none;"
        + "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);";
      document.body.append(safeProbe);
    }
    const cs = getComputedStyle(safeProbe);
    const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : 0; };
    return { top: num(cs.paddingTop), right: num(cs.paddingRight), bottom: num(cs.paddingBottom), left: num(cs.paddingLeft) };
  }

  function placePauseBtn() {
    const btn = $("btn-pause");
    const canvas = $("view");
    if (!btn || !canvas || typeof canvas.getBoundingClientRect !== "function") return;
    const vv = window.visualViewport;
    const body = document.body;
    const portrait = !!(body && body.classList && body.classList.contains("is-portrait"));
    const spot = pauseBtnPlacement({
      rect: canvas.getBoundingClientRect(),
      vW: (vv && vv.width) || window.innerWidth || 0,
      vH: (vv && vv.height) || window.innerHeight || 0,
      viewTop: vv && typeof vv.offsetTop === "number" ? vv.offsetTop : 0,
      bw: btn.offsetWidth || PAUSE_HUD.hot,
      bh: btn.offsetHeight || PAUSE_HUD.hot,
      safe: readSafeInsets(),
      portrait,
    });
    if (!spot) {
      // 回 CSS 兜底（css/game.css 的 top + right 静态定位）；非战斗界面按钮本就 hidden，这里清样式也不报错。
      btn.style.left = "";
      btn.style.top = "";
      btn.style.right = "";
      btn.style.bottom = "";
      return;
    }
    btn.style.left = `${spot.left}px`;
    btn.style.top = `${spot.top}px`;
    // 同时设置 left 与 right 会把绝对定位元素拉宽 → 必须把兜底的 right/bottom 显式置 auto。
    btn.style.right = "auto";
    btn.style.bottom = "auto";
  }

  function renderLevels() {
    const box = $("level-list");
    box.replaceChildren();
    const xianEl = $("levels-xian");
    if (xianEl) xianEl.textContent = `仙缘 ${save.xian}`;
    for (const level of LEVELS) {
      // E2-S01：解锁与通关状态走 data.js 单一事实源（levelOpen / levelCleared），UI 不直接读存档标记。
      const open = levelOpen(level.id);
      const cleared = levelCleared(level.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "card" + (cleared ? " cleared" : "");
      btn.disabled = !open;
      const kicker = document.createElement("em");
      kicker.textContent = `第 ${level.id} 关`;
      const name = document.createElement("strong");
      name.classList.add("fit-text");
      fillKeep(name, level.name, 224, '18px "Fusion Pixel 12"');
      // E2-S02（2026-12-20）：选关卡片消费 LEVELS[].ground（地面标签）与 LEVELS[].intro（场景说明），
      // 色块用该关的 tint 叠在固定底色上，让三关在选关页一眼可辨（战斗内同一套 tint 由 game.js 的 drawLevelTint 叠加）。
      const groundText = groundLabel(level.ground);
      const ground = document.createElement("span");
      ground.className = "level-ground";
      const swatch = document.createElement("span");
      swatch.className = "level-swatch";
      swatch.style.backgroundColor = "#232a26";
      swatch.style.backgroundImage = `linear-gradient(${level.tint}, ${level.tint})`;
      const groundName = document.createElement("span");
      groundName.className = "level-ground-name";
      groundName.textContent = groundText;
      ground.append(swatch, groundName);
      const intro = document.createElement("span");
      intro.className = "level-intro";
      intro.textContent = level.intro || "";
      const blight = document.createElement("span");
      blight.className = "keep";
      blight.textContent = `妖气侵蚀 +${level.blight.toFixed(2)}/秒`;
      const mul = document.createElement("span");
      mul.className = "keep";
      mul.textContent = `仙缘 ×${level.xianMul}`;
      const state = document.createElement("i");
      state.textContent = cleared ? "已守住" : open ? "可挑战" : "未开启";
      btn.append(kicker, name);
      if (groundText) btn.append(ground);
      if (intro.textContent) btn.append(intro);
      btn.append(blight, mul, state);
      btn.addEventListener("click", () => {
        if (!levelOpen(level.id)) return;
        audio.unlock();
        game.startLevel(level.id);
      });
      box.append(btn);
    }
  }

  let detailNode = null;

  // 2026-12-21（DEF-S2-QA-03）：收起详情面板（进入神通树默认视图用），清掉浮窗锚点。
  function hideDetail() {
    detailNode = null;
    $("detail").classList.add("hidden");
  }

  function overlaps(a, b) {
    return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
  }

  function placeDetail() {
    const node = detailNode;
    const panel = $("detail");
    if (!node || !game || panel.classList.contains("hidden")) return;
    const layer = document.getElementById("ui-layer") || document.getElementById("stage");
    const canvas = document.getElementById("view");
    const lr = layer.getBoundingClientRect();
    const cr = canvas.getBoundingClientRect();
    const sw = lr.width;
    const sh = lr.height;
    const zoom = game.G.treeZoom || 1;
    const nx = (cr.left - lr.left) + ((node.x * zoom + game.G.panX) / 480) * cr.width;
    // S3-T1 补遗：树渲染的纵向偏移是 G.panY - viewCrop().bottom，锚点必须同源。
    const panY = game.treePanY ? game.treePanY() : game.G.panY;
    const ny = (cr.top - lr.top) + ((node.y * zoom + panY) / 270) * cr.height;
    const nw = ((NODE_SIZE * zoom) / 480) * cr.width;
    const nh = ((NODE_SIZE * zoom) / 270) * cr.height;
    const pw = panel.offsetWidth;
    const ph = panel.offsetHeight;
    const gap = 8;
    const obstacles = ["tree-dock", "btn-reset", "tree-back", "tree-legend", "tree-hint"].map((id) => {
      const el = $(id);
      const r = el.getBoundingClientRect();
      return {
        left: r.left - lr.left,
        top: r.top - lr.top,
        right: r.right - lr.left,
        bottom: r.bottom - lr.top,
      };
    });
    const dockBox = obstacles[0];
    const preferTop = Math.max(4, Math.min(ny + nh / 2 - ph / 2, sh - ph - 4));
    const spots = [
      { left: nx + nw + gap, top: preferTop },
      { left: nx - gap - pw, top: preferTop },
      { left: nx + nw + gap, top: dockBox.top - ph - 8 },
      { left: nx - gap - pw, top: dockBox.top - ph - 8 },
    ];
    const box = (spot) => ({ left: spot.left, top: spot.top, right: spot.left + pw, bottom: spot.top + ph });
    const inside = (spot) => spot.left >= 4 && spot.top >= 4 && spot.left + pw <= sw - 4 && spot.top + ph <= sh - 4;
    const clearOf = (spot) => obstacles.every((obstacle) => !overlaps(box(spot), obstacle));
    let chosen = spots.find((spot) => inside(spot) && clearOf(spot));
    if (!chosen) {
      chosen = spots.find(inside) || { left: 4, top: 4 };
      if (!clearOf(chosen)) chosen = { left: Math.max(4, chosen.left), top: Math.max(4, dockBox.top - ph - 8) };
    }
    panel.style.left = `${Math.round(chosen.left)}px`;
    panel.style.top = `${Math.round(chosen.top)}px`;
  }

  function showDetail(node) {
    detailNode = node;
    const panel = $("detail");
    panel.classList.remove("hidden");
    const have = rank(node.id);
    const cost = nextCost(node);
    const buy = $("detail-buy");
    // 未开放（Q3=C）：节点还在树里占位，详情照常给名字和说明，但只能看不能买。
    const planned = isPlanned(node);
    // 前置通路（C1）：可买但自身无独立效果，代价行必须明示「前置」与解锁关系。
    const path = !planned && isPath(node);
    const locked = !planned && !prereqMet(node) && have <= 0;
    const owned = have >= maxRank(node);
    panel.classList.toggle("planned", planned);
    $("detail-name").textContent = locked ? "？" : node.name;
    const fac = FACTIONS[node.faction] || FACTIONS.cross;
    const chip = $("detail-faction");
    if (chip) {
      chip.textContent = fac.name;
      chip.style.background = fac.color;
    }
    $("detail-desc").classList.add("fit-text");
    fillKeep($("detail-desc"), locked ? "点亮前置之后才会显形。" : node.desc, 216, '12px "Fusion Pixel 12"');
    const costEl = $("detail-cost");
    costEl.classList.add("fit-text", "keep-gap");
    if (planned) {
      // 旧存档里已经买过的未开放节点：保留、不退款、也不再扣费。
      fillKeep(costEl, have > 0 ? "已购 · 未开放" : "未开放", 216, '12px "Fusion Pixel 12"');
      buy.classList.add("hidden");
      buy.disabled = true;
    } else if (locked) {
      fillKeep(costEl, "前置未点亮", 216, '12px "Fusion Pixel 12"');
      buy.classList.add("hidden");
      buy.disabled = true;
    } else if (owned) {
      fillKeep(costEl, path ? "已点亮 · 前置" : "已点亮", 216, '12px "Fusion Pixel 12"');
      buy.classList.add("hidden");
      buy.disabled = true;
    } else {
      const label = path
        ? `前置 · 消耗 ${cost} 仙缘（点亮后解锁后续）`
        : `可点亮 · 消耗 ${cost} 仙缘`;
      fillKeep(costEl, label, 216, '12px "Fusion Pixel 12"');
      buy.classList.remove("hidden");
      buy.disabled = false;
      buy.textContent = "点亮";
    }
    if (game) game.paintNodeIcon($("detail-icon"), node);
    buy.onclick = () => {
      if (planned) return;
      const res = game.buy(node.id);
      showDetail(node);
      if (!res.ok) fillKeep($("detail-cost"), res.reason, 216, '12px "Fusion Pixel 12"');
    };
    placeDetail();
  }

  function textWidth(text, font) {
    const canvas = textWidth.canvas || (textWidth.canvas = document.createElement("canvas"));
    const g = canvas.getContext("2d");
    g.font = font;
    return g.measureText(text).width;
  }

  function breakClause(text, maxWidth, font) {
    const out = [];
    let rest = text.trim();
    while (rest) {
      if (textWidth(rest, font) <= maxWidth) {
        out.push(rest);
        break;
      }
      let cut = rest.length;
      while (cut > 1 && textWidth(rest.slice(0, cut), font) > maxWidth) cut -= 1;
      const head = rest.slice(0, cut);
      let mark = -1;
      for (const punct of ["。", "！", "？", "；", "，", "、"]) {
        mark = Math.max(mark, head.lastIndexOf(punct));
      }
      if (mark >= 3) cut = mark + 1;
      const tail = rest.length - cut;
      if (tail > 0 && tail <= 2 && cut > 6) cut -= 2;
      if (cut < 1) cut = 1;
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut).trim();
    }
    return out.filter(Boolean);
  }

  function fillKeep(el, text, maxWidth, font) {
    const clauses = text.split(/\s*·\s*/).map((part) => part.trim()).filter(Boolean);
    const pieces = clauses.flatMap((clause) => breakClause(clause, maxWidth, font));
    const sep = text.includes("·") ? " · " : "";
    el.replaceChildren();
    let group = [];
    let width = 0;
    const flush = () => {
      if (!group.length) return;
      const span = document.createElement("span");
      span.className = "keep";
      span.textContent = group.join(sep);
      el.append(span);
      group = [];
      width = 0;
    };
    for (const piece of pieces) {
      const gap = group.length ? textWidth(sep, font) : 0;
      const w = textWidth(piece, font);
      if (group.length && width + gap + w > maxWidth) flush();
      group.push(piece);
      width += (group.length > 1 ? gap : 0) + w;
    }
    flush();
  }

  function refreshDock() {
    const level = suggestedLevel();
    $("dock-name").textContent = level.name;
    const note = $("dock-note");
    note.classList.add("dock-note", "fit-text", "keep-gap");
    fillKeep(note, `妖气 +${level.blight.toFixed(2)}/秒 · 仙缘 ×${level.xianMul}`, 210, '12px "Fusion Pixel 12"');
  }

  function button(text, fn) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn";
    b.textContent = text;
    b.addEventListener("click", () => {
      audio.play("click", 0.3);
      fn();
    });
    return b;
  }

  function fullscreenEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  // E3-S02 全屏入口策略：开始页 + 暂停面板都可切全屏；DOM 按钮 #btn-fullscreen 是唯一主入口
  // （不新增画布/手势入口）。不支持全屏的浏览器（如 iOS Safari 的 iPhone）直接隐藏按钮且不报错。
  function canFullscreen() {
    const root = document.documentElement;
    const hasRequest = typeof root.requestFullscreen === "function"
      || typeof root.webkitRequestFullscreen === "function";
    if (!hasRequest) return false;
    if (document.fullscreenEnabled === false) return false;
    if (document.webkitFullscreenEnabled === false) return false;
    return true;
  }

  function fullscreenScreenAllowed() {
    const screen = document.body.dataset.screen;
    return screen === "start" || screen === "pause";
  }

  function syncFullscreenBtn() {
    const btn = $("btn-fullscreen");
    if (!btn) return;
    if (!canFullscreen()) {
      btn.classList.add("hidden");
      btn.disabled = true;
      return;
    }
    btn.disabled = false;
    btn.classList.toggle("hidden", !fullscreenScreenAllowed());
    btn.textContent = fullscreenEl() ? "退出" : "全屏";
    btn.setAttribute("aria-pressed", fullscreenEl() ? "true" : "false");
  }

  async function enterFullscreen() {
    if (!canFullscreen() || fullscreenEl()) return;
    const root = document.documentElement;
    try {
      if (root.requestFullscreen) await root.requestFullscreen();
      else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
    } catch {
      /* 部分浏览器会拒绝非手势全屏，页面仍按可视区域铺满。 */
    }
    syncFullscreenBtn();
    if (window.fitStage) window.fitStage();
  }

  async function toggleFullscreen() {
    if (!canFullscreen()) return;
    try {
      if (fullscreenEl()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        await enterFullscreen();
        return;
      }
    } catch {
      /* ignore */
    }
    syncFullscreenBtn();
    if (window.fitStage) window.fitStage();
  }

  function bindTapCompat() {
    let down = null;
    let suppressNativeClick = false;
    document.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY, id: e.pointerId };
    }, true);
    document.addEventListener("pointerup", (e) => {
      if (e.pointerType === "mouse") return;
      if (!down || down.id !== e.pointerId) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) return;
      const btn = e.target.closest && e.target.closest("button");
      if (!btn || btn.disabled) return;
      suppressNativeClick = true;
      btn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      setTimeout(() => { suppressNativeClick = false; }, 450);
    }, true);
    document.addEventListener("click", (e) => {
      if (!suppressNativeClick || !e.isTrusted) return;
      if (!e.target.closest || !e.target.closest("button")) return;
      e.stopImmediatePropagation();
      e.preventDefault();
    }, true);
  }

  // 派系图例（2026-12-20）：从 FACTIONS 统一生成，颜色只表示派系。
  function buildLegend() {
    const box = $("tree-legend");
    if (!box || box.childElementCount) return;
    for (const fac of Object.values(FACTIONS)) {
      const row = document.createElement("span");
      row.className = "legend-row";
      const dot = document.createElement("i");
      dot.className = "legend-dot";
      dot.style.background = fac.color;
      const label = document.createElement("span");
      label.textContent = fac.name;
      row.append(dot, label);
      box.append(row);
    }
  }

  function bind(api) {
    game = api;
    buildLegend();
    // 正式模式（无 ?debug=1）：按钮直接隐藏并禁用，浏览器里也不绑可用入口。
    syncDebugButtons();
    bindTapCompat();
    const video = $("start-video");
    if (video) {
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      // 数据/首帧就绪后各重试一次；切回前台也重试（后台会暂停视频）。
      video.addEventListener("loadeddata", ensureStartVideo);
      video.addEventListener("canplay", ensureStartVideo);
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) ensureStartVideo();
    });
    syncFullscreenBtn();
    document.addEventListener("fullscreenchange", syncFullscreenBtn);
    document.addEventListener("webkitfullscreenchange", syncFullscreenBtn);
    $("btn-fullscreen").addEventListener("click", () => {
      audio.unlock();
      toggleFullscreen();
    });
    $("btn-start-game").addEventListener("click", () => {
      audio.unlock();
      if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) enterFullscreen();
      api.toLevels();
    });
    $("btn-start-tree").addEventListener("click", () => {
      audio.unlock();
      if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) enterFullscreen();
      api.openTree("start");
    });
    $("levels-back").addEventListener("click", () => api.toStart());
    $("btn-tree").addEventListener("click", () => {
      audio.unlock();
      api.openTree("levels");
    });
    $("tree-back").addEventListener("click", () => {
      if (api.G.treeReturn === "start") api.toStart();
      else api.toLevels();
    });
    $("btn-reset").addEventListener("click", () => {
      if (!confirm("清除本机的仙缘、神通和通关记录？")) return;
      resetSave();
      refreshDock();
      showDetail(NODES.find((n) => n.id === "vajra"));
    });
    $("dock-go").addEventListener("click", () => {
      audio.unlock();
      const level = suggestedLevel();
      api.startLevel(level.id);
    });
    $("fail-back").addEventListener("click", () => api.toLevels());
    $("fail-again").addEventListener("click", () => api.startLevel(api.G.level.id));
    $("btn-resume").addEventListener("click", () => api.resume());
    $("btn-retreat").addEventListener("click", () => api.toLevels());
    $("btn-pause").addEventListener("click", () => {
      audio.unlock();
      if (api.G.mode === "battle") api.pause();
    });
    // S3-T2（v0.8.2 热修）：暂停按钮的定位触发时机（视口 / 旋屏 / 全屏 / 可视视口 / 画布尺寸变化）。
    window.addEventListener("resize", placePauseBtn);
    window.addEventListener("orientationchange", placePauseBtn);
    document.addEventListener("fullscreenchange", placePauseBtn);
    document.addEventListener("webkitfullscreenchange", placePauseBtn);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", placePauseBtn);
      window.visualViewport.addEventListener("scroll", placePauseBtn);
    }
    // 画布尺寸变化 = --cover 变了（含 index.html 里 fitStageSoon 的 100/300/600ms 延迟重算）→ 定位跟着走。
    if (typeof ResizeObserver === "function") {
      const viewEl = $("view");
      if (viewEl) new ResizeObserver(placePauseBtn).observe(viewEl);
    }
    placePauseBtn();
    $("btn-speed").addEventListener("click", () => {
      if (!api.debugAllowed) return;
      audio.unlock();
      api.cycleSpeed();
      syncBattleHud();
    });
    $("btn-debug").addEventListener("click", () => {
      if (!api.debugAllowed) return;
      audio.unlock();
      api.toggleDebug();
      syncBattleHud();
    });
  }

  return {
    bind,
    showDetail,
    hideDetail,
    followDetail() { placeDetail(); },
    setStartProgress(done, total) {
      const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0;
      $("start-load-fill").style.width = `${pct}%`;
      $("start-load-text").textContent = `加载中 ${pct}%`;
    },
    revealStartMenu() {
      startMenuReady = true;
      $("start-load").classList.add("hidden");
      $("start-menu").classList.remove("hidden");
      ensureStartVideo();
    },
    showStart() {
      hideAll();
      document.body.dataset.screen = "start";
      syncFullscreenBtn();
      $("screen-start").classList.remove("hidden");
      $("loading").classList.add("hidden");
      if (startMenuReady) {
        $("start-load").classList.add("hidden");
        $("start-menu").classList.remove("hidden");
      } else {
        $("start-load").classList.remove("hidden");
        $("start-menu").classList.add("hidden");
      }
      ensureStartVideo();
    },
    showLevels() {
      hideAll();
      document.body.dataset.screen = "levels";
      syncFullscreenBtn();
      const video = $("start-video");
      if (video) video.pause();
      renderLevels();
      // 选关页顶部现有说明文案：旧档回档后首次展示在这里提示一次（SV-05）。
      const lead = document.querySelector("#screen-levels .lead");
      if (lead) {
        if (levelsLeadDefault === null) levelsLeadDefault = lead.textContent;
        lead.textContent = levelsLeadDefault;
        showTreeResetNotice(lead);
      }
      $("screen-levels").classList.remove("hidden");
      $("loading").classList.add("hidden");
    },
    showTree() {
      hideAll();
      hideDetail();
      document.body.dataset.screen = "tree";
      syncFullscreenBtn();
      const video = $("start-video");
      if (video) video.pause();
      refreshDock();
      // 神通树左下角现有提示行：若还没在选关页展示过回档提示，则在这里提示一次（SV-05）。
      const hint = $("tree-hint");
      if (hint) {
        if (treeHintDefault === null) treeHintDefault = hint.textContent;
        hint.textContent = treeHintDefault;
        showTreeResetNotice(hint);
      }
      $("tree-ui").classList.remove("hidden");
    },
    showBattle() {
      hideAll();
      document.body.dataset.screen = "battle";
      syncFullscreenBtn();
      $("battle-hud").classList.remove("hidden");
      syncBattleHud();
      // S3-T2（v0.8.2 热修）：进战斗（含暂停恢复 startLevel→showBattle / resume→showBattle）时按当前视口重算暂停按钮位置。
      placePauseBtn();
    },
    syncBattleHud,
    placePauseBtn,
    showPause() {
      document.body.dataset.screen = "pause";
      syncFullscreenBtn();
      $("battle-hud").classList.add("hidden");
      $("screen-pause").classList.remove("hidden");
    },
    showResult(r) {
      hideAll();
      const screen = $("screen-result");
      screen.classList.remove("win", "fail");
      if (r.win) {
        screen.classList.add("win");
        $("result-win").classList.remove("hidden");
        $("result-fail").classList.add("hidden");
        $("result-kicker").textContent = r.level.name;
        $("result-title").textContent = "守住了";
        $("result-reason").textContent = r.reason;
        const stats = $("result-stats");
        stats.replaceChildren();
        for (const [k, v] of [["击破", String(r.kills)], ["本局仙缘", `+${r.xian}`], ["剩余生命", String(r.hp)], ["鏖战", `${Math.round(r.time)} 秒`]]) {
          const li = document.createElement("li");
          const a = document.createElement("span");
          a.textContent = k;
          const b = document.createElement("b");
          b.textContent = v;
          li.append(a, b);
          stats.append(li);
        }
        const actions = $("result-actions");
        actions.replaceChildren();
        actions.append(button("再守一次", () => game.startLevel(r.level.id)));
        // E2-S01：下一关由 nextLevelId 决定（无数字关卡号；不存在/未解锁都不显示按钮）。
        const nextId = nextLevelId(r.level.id);
        if (nextId !== null) actions.append(button("下一关", () => game.startLevel(nextId)));
        actions.append(button("神通修行", () => game.openTree()));
        actions.append(button("返回选关", () => game.toLevels()));
      } else {
        screen.classList.add("fail");
        $("result-win").classList.add("hidden");
        $("result-fail").classList.remove("hidden");
        for (const [id, text, font, width] of [
          ["fail-end", "此战已终", '18px "Fusion Pixel 12"', 240],
          ["fail-line", "山门仍未守住", '12px "Fusion Pixel 12"', 240],
          ["fail-xian", `获得仙缘：${r.xian}`, '18px "Fusion Pixel 12"', 240],
        ]) {
          const el = $(id);
          el.classList.add("fit-text");
          fillKeep(el, text, width, font);
        }
      }
      document.body.dataset.screen = "result";
      syncFullscreenBtn();
      screen.classList.remove("hidden");
    },
    pause() {
      if (!game) return;
      // E2-S04：Esc / 画布热区统一走 game.togglePause：battle↔paused 互切，
      // result / tree / levels / start 一律不产生状态变更（不产生非法状态）。
      // E2-S05 收口注记：**DOM 为唯一主入口**——界面上的暂停入口只有 #btn-pause（与 Esc / 切后台），
      // 画布内的 16×16 暂停热区已删除；这里保留 ui.pause 作为统一委托入口（外部调用 / 既有静态断言钉住），
      // 不再新增任何画布内入口。
      if (game.togglePause) game.togglePause();
      else if (game.G.mode === "battle") game.pause();
      else if (game.G.mode === "paused") game.resume();
    },
    mute() {
      const muted = audio.toggleMute();
      return muted;
    },
    fail(msg) {
      // E2-S03：加载失败不只给一段文本——补「重试」按钮与一句提示（需通过静态服务器打开）。
      const box = $("loading");
      box.classList.remove("hidden");
      box.replaceChildren();
      const wrap = document.createElement("div");
      wrap.className = "load-fail";
      const title = document.createElement("p");
      title.className = "load-fail-msg";
      title.textContent = msg;
      const hint = document.createElement("p");
      hint.className = "load-fail-hint";
      hint.textContent = "请确认是通过 HTTP 静态服务器打开页面（直接双击 index.html 会被浏览器拦掉模块加载），然后重试。";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "btn";
      retry.id = "btn-retry-load";
      retry.textContent = "重试";
      retry.addEventListener("click", () => location.reload());
      wrap.append(title, hint, retry);
      box.append(wrap);
    },
  };
}
