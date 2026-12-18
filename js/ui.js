import { LEVELS, save, resetSave, rank, prereqMet, nextCost, maxRank } from "./data.js";

export function createUI(audio) {
  const $ = (id) => document.getElementById(id);
  let game = null;

  function hideAll() {
    for (const id of ["screen-levels", "tree-ui", "screen-pause", "screen-result", "loading"]) {
      $(id).classList.add("hidden");
    }
  }

  function renderLevels() {
    const box = $("level-list");
    box.replaceChildren();
    for (const level of LEVELS) {
      const open = level.id === 1 || save.cleared[level.id - 1];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "card" + (save.cleared[level.id] ? " cleared" : "");
      btn.disabled = !open;
      const kicker = document.createElement("em");
      kicker.textContent = `第 ${level.id} 关`;
      const name = document.createElement("strong");
      name.textContent = level.name;
      const blight = document.createElement("span");
      blight.textContent = `妖气侵蚀 +${level.blight.toFixed(2)}/秒`;
      const mul = document.createElement("span");
      mul.textContent = `仙缘 ×${level.xianMul}`;
      const state = document.createElement("i");
      state.textContent = save.cleared[level.id] ? "已守住" : open ? "可挑战" : "未开启";
      btn.append(kicker, name, blight, mul, state);
      btn.addEventListener("click", () => {
        if (!open) return;
        audio.unlock();
        game.startLevel(level.id);
      });
      box.append(btn);
    }
  }

  function showDetail(node) {
    const panel = $("detail");
    panel.classList.remove("hidden");
    const have = rank(node.id);
    const cost = nextCost(node);
    const buy = $("detail-buy");
    const locked = !prereqMet(node) && have <= 0;
    $("detail-name").textContent = locked ? "？" : node.name;
    $("detail-desc").textContent = locked ? "点亮前置之后才会显形。" : node.desc;
    if (locked) {
      $("detail-cost").textContent = "尚未点亮前置";
      buy.disabled = true;
      buy.textContent = "未开启";
    } else if (have >= maxRank(node)) {
      $("detail-cost").textContent = have > 1 ? `已点 ${have}/${maxRank(node)} · 圆满` : "已领悟";
      buy.disabled = true;
      buy.textContent = "圆满";
    } else {
      $("detail-cost").textContent = `消耗 ${cost} 仙缘 · ${have}/${maxRank(node)}`;
      buy.disabled = false;
      buy.textContent = have > 0 ? "再点一层" : "点亮";
    }
    buy.onclick = () => {
      const res = game.buy(node.id);
      if (!res.ok) $("detail-cost").textContent = res.reason;
      showDetail(node);
    };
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

  function bind(api) {
    game = api;
    $("btn-tree").addEventListener("click", () => {
      audio.unlock();
      api.openTree();
    });
    $("tree-back").addEventListener("click", () => api.toLevels());
    $("btn-reset").addEventListener("click", () => {
      if (!confirm("清除本机的仙缘、神通和通关记录？")) return;
      resetSave();
      const node = { id: "bolt", name: "棒气弹", desc: "朝鼠标连续射出棒气。指针离开战场时锁定最近的敌人。", requires: ["staff"], cost: 0, start: true };
      showDetail(node);
    });
    $("btn-resume").addEventListener("click", () => api.resume());
    $("btn-retreat").addEventListener("click", () => api.toLevels());
  }

  return {
    bind,
    showDetail,
    showLevels() {
      hideAll();
      renderLevels();
      $("screen-levels").classList.remove("hidden");
      $("loading").classList.add("hidden");
    },
    showTree() {
      hideAll();
      $("tree-ui").classList.remove("hidden");
    },
    showBattle() {
      hideAll();
    },
    showPause() {
      $("screen-pause").classList.remove("hidden");
    },
    showResult(r) {
      hideAll();
      $("screen-result").classList.remove("hidden");
      $("result-kicker").textContent = r.level.name;
      $("result-title").textContent = r.win ? "守住了" : "没守住";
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
      actions.append(button(r.win ? "再守一次" : "重修本关", () => game.startLevel(r.level.id)));
      if (r.win && r.level.id < 3) actions.append(button("下一关", () => game.startLevel(r.level.id + 1)));
      actions.append(button("神通修行", () => game.openTree()));
      actions.append(button("返回选关", () => game.toLevels()));
    },
    pause() {
      if (!game) return;
      if (game.G.mode === "battle") game.pause();
      else if (game.G.mode === "paused") game.resume();
    },
    mute() {
      const muted = audio.toggleMute();
      return muted;
    },
    fail(msg) {
      $("loading").classList.remove("hidden");
      $("loading").textContent = msg;
    },
  };
}
