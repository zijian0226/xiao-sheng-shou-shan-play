import { save } from "./data.js";
import { createAudio } from "./audio.js";
import { createGame } from "./game.js";
import { createUI } from "./ui.js";

const DIRS = ["down", "up", "left", "right"];
const STATES = ["idle", "move", "attack", "hurt", "death"];

// E5-S04 / Q7=A 发布门禁：只有 URL 带 ?debug=1 才打开调试与倍速，并且才挂 window.__xs。
// 正式模式（默认，无参数）下：不显示调试/倍速按钮、不能免费点亮、不能切倍速、不暴露调试对象。
const DEBUG_ALLOWED = new URLSearchParams(window.location.search).get("debug") === "1";
if (DEBUG_ALLOWED) document.body.classList.add("debug-mode");

const files = {
  battlefield: "assets/maps/battlefield.png",
  monkey24: "assets/sprites/custom/monkey24.png",
  archer24: "assets/sprites/custom/archer24.png",
  boss48: "assets/sprites/custom/boss48.png",
  skeleton: "assets/sprites/px/skeleton.png",
  zombie: "assets/sprites/px/zombie.png",
  goblin: "assets/sprites/px/goblin.png",
  bat: "assets/sprites/px/bat.png",
  // E2-S10（Q8-C）：黏液/孢子回 32×32 原版 1:1（原 px/ 16×16 降采样版停用）
  slime32: "assets/sprites/slime.png",
  spore32: "assets/sprites/sporeling.png",
  imp: "assets/sprites/px/imp.png",
  cultist: "assets/sprites/px/cultist.png",
  ogre: "assets/sprites/px/ogre.png",
};
for (const name of [
  "01_jingangbuhuai", "04_lingmingxinxing", "05_bangsaoqianjun", "06_dangtoubanghe",
  "07_chuanxindingbang", "08_bangyingmantian", "13_fatianxiangdi", "18_huoyanjinjing",
  "19_shihouzhenzhen", "25_hufengjuanguai", "26_wuyinzhen", "27_dingshenfa",
  "28_tengyunfenglu", "30_yibangdingshanhe", "31_qianbangweishan", "32_fengleizhenyao",
  "yuan_cheng_hao_mao_fen_shen", "jin_zhan_hao_mao_fen_shen", "ba_hao_mao", "chi_bang_fen_shen",
  "bai_hou_xun_shan", "lei_gong", "dian_mu", "tu_di_shan_shen",
  "tang_seng", "zhu_ba_jie", "sha_wu_jing", "bai_long_ma", "er_lang_shen",
  "da_sheng_dian_bing", "feng_lei_he_bi", "shi_tu_tong_xin",
]) {
  files[name] = `assets/icons/skills/${name}.png`;
}

// E2-S09（Q8-C）：精英骷髅/弓手回 48×48 原件 1:1（旧 elite-skel/、elite-bow/ 24px 副本停用）
for (const [who, dir] of [["esk", "grunt"], ["ebow", "hunter"]]) {
  for (const face of DIRS) {
    for (const state of STATES) {
      files[`${who}-${face}-${state}`] = `assets/sprites/${dir}/${face}-${state}.png`;
    }
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadVideo(video) {
  if (video.readyState >= 2) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      video.removeEventListener("loadeddata", done);
      video.removeEventListener("error", done);
      resolve();
    };
    video.addEventListener("loadeddata", done);
    video.addEventListener("error", done);
  });
}

async function main() {
  const audio = createAudio();
  const ui = createUI(audio);
  ui.showStart();
  const started = performance.now();
  let done = 0;
  let total = 1;
  const bump = () => {
    done += 1;
    ui.setStartProgress(done, total);
  };
  const track = (promise) => Promise.resolve(promise).then((value) => {
    bump();
    return value;
  }, (err) => {
    bump();
    throw err;
  });

  // 进度条总数：图片清单 + 字体 + 海报 + 视频 + 2 份图集 json + 小圣 4 套动作 + 分身 2 套动作 + 音频
  total = Object.keys(files).length + 1 + 1 + 1 + 2 + 4 + 2 + 1;
  ui.setStartProgress(0, total);
  const imageJobs = Object.entries(files).map(([key, src]) => track(loadImage(src)).then((img) => [key, img]));
  const fontJob = track(Promise.all([
    // 字体预载样张：与玩家可见文案同源——开始页第二个入口按 DR-21 统一为「神通修行」，
    // 四字必须落在样张里，否则首帧会回退字体（旧术语已从样张移除，见 S2-T7）。
    document.fonts.load('8px "Fusion Pixel 8"', "小圣守山仙缘12×加载中%开始游戏神通修行"),
    document.fonts.load('12px "Fusion Pixel 12"', "小圣守山仙缘12×开始游戏神通修行"),
    document.fonts.ready,
  ]).catch(() => {}));
  const posterJob = track(loadImage("assets/ui/start-bg.jpg"));
  const videoJob = track(loadVideo(document.getElementById("start-video")));
  const jsonJobs = ["assets/sprites/slime.json", "assets/sprites/sporeling.json"].map((src) => (
    track(fetch(src).then((r) => r.json()))
  ));
  const heroJobs = ["idle", "attack", "cast", "death"].map((name) => track((async () => {
    const motion = await fetch(`assets/sprites/hero/${name}/motion.json`).then((r) => r.json());
    const frames = await Promise.all(motion.durationsMs.map((_, i) => (
      loadImage(`assets/sprites/hero/${name}/clean/frame_${String(i).padStart(3, "0")}.png`)
    )));
    return [name, {
      frames,
      durations: motion.durationsMs,
      anchor: motion.anchor,
      total: motion.totalMs,
      loop: motion.loopPolicy === "cycle",
    }];
  })()));
  // S3-CLONE-WIRE-01（2026-12-22）：毫毛分身两套动作（idle 1 帧 / attack 12 帧，72×64，锚点 [36,57]）。
  // 与 heroJobs 同一套写法与结构：{ frames, durations, anchor, total, loop }。
  // 加载失败与 hero 一致——Promise.all 整体 reject，开始页报「素材没能齐」。
  const cloneJobs = ["idle", "attack"].map((name) => track((async () => {
    const motion = await fetch(`assets/sprites/clone/${name}/motion.json`).then((r) => r.json());
    const frames = await Promise.all(motion.durationsMs.map((_, i) => (
      loadImage(`assets/sprites/clone/${name}/clean/frame_${String(i).padStart(3, "0")}.png`)
    )));
    return [name, {
      frames,
      durations: motion.durationsMs,
      anchor: motion.anchor,
      total: motion.totalMs,
      loop: motion.loopPolicy === "cycle",
    }];
  })()));
  const audioJob = track(audio.load().catch(() => {}));
  const timeout = wait(15000).then(() => "timeout");
  try {
    const loaded = Promise.all([
      Promise.all(imageJobs),
      fontJob,
      posterJob,
      videoJob,
      Promise.all(jsonJobs),
      Promise.all(heroJobs),
      Promise.all(cloneJobs),
      audioJob,
    ]);
    const result = await Promise.race([loaded, timeout]);
    if (result === "timeout") throw new Error("加载超时");
    const [entries, , , , [slime, sporeling], heroEntries, cloneEntries] = result;
    const images = Object.fromEntries(entries);
    const heroAnims = Object.fromEntries(heroEntries);
    const cloneAnims = Object.fromEntries(cloneEntries);
    const elapsed = performance.now() - started;
    if (elapsed < 1000) await wait(1000 - elapsed);
    ui.setStartProgress(total, total);
    ui.revealStartMenu();
    const game = createGame({ images, anims: { slime, sporeling }, heroAnims, cloneAnims, audio, ui, debugAllowed: DEBUG_ALLOWED });
    ui.bind(game);
    game.boot();
    if (DEBUG_ALLOWED) {
      window.__xs = game;
      window.__xsSave = save;
    }
  } catch (err) {
    console.error(err);
    ui.fail(`素材没能齐：${err.message || err}`);
  }
}

main();
