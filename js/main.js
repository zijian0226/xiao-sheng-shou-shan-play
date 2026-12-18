import { save } from "./data.js";
import { createAudio } from "./audio.js";
import { createGame } from "./game.js";
import { createUI } from "./ui.js";

const DIRS = ["down", "up", "left", "right"];
const STATES = ["idle", "move", "attack", "hurt", "death"];

const files = {
  battlefield: "assets/maps/battlefield.png",
  monkey24: "assets/sprites/custom/monkey24.png",
  archer24: "assets/sprites/custom/archer24.png",
  boss48: "assets/sprites/custom/boss48.png",
  skeleton: "assets/sprites/px/skeleton.png",
  zombie: "assets/sprites/px/zombie.png",
  goblin: "assets/sprites/px/goblin.png",
  bat: "assets/sprites/px/bat.png",
  slime16: "assets/sprites/px/slime.png",
  spore16: "assets/sprites/px/sporeling.png",
  imp: "assets/sprites/px/imp.png",
  cultist: "assets/sprites/px/cultist.png",
  ogre: "assets/sprites/px/ogre.png",
};
for (const name of [
  "01_jingangbuhuai", "04_lingmingxinxing", "05_bangsaoqianjun", "06_dangtoubanghe",
  "07_chuanxindingbang", "08_bangyingmantian", "13_fatianxiangdi", "18_huoyanjinjing",
  "19_shihouzhenzhen", "25_hufengjuanguai", "26_wuyinzhen", "27_dingshenfa",
  "28_tengyunfenglu", "30_yibangdingshanhe", "31_qianbangweishan", "32_fengleizhenyao",
]) {
  files[name] = `assets/icons/skills/${name}.png`;
}

for (const [who, dir] of [["esk", "elite-skel"], ["ebow", "elite-bow"]]) {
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

async function main() {
  try {
    await Promise.all([
      document.fonts.load('8px "Fusion Pixel 8"', "小圣守山仙缘12×"),
      document.fonts.load('12px "Fusion Pixel 12"', "小圣守山仙缘12×"),
    ]);
  } catch { /* 字体没齐时仍用已声明的像素字体 */ }
  const audio = createAudio();
  const ui = createUI(audio);
  try {
    const entries = await Promise.all(Object.entries(files).map(async ([key, src]) => [key, await loadImage(src)]));
    const images = Object.fromEntries(entries);
    const [slime, sporeling] = await Promise.all([
      fetch("assets/sprites/px/slime.json").then((r) => r.json()),
      fetch("assets/sprites/px/sporeling.json").then((r) => r.json()),
    ]);
    const heroAnims = {};
    await Promise.all(["idle", "attack", "cast", "death"].map(async (name) => {
      const motion = await fetch(`assets/sprites/hero/${name}/motion.json`).then((r) => r.json());
      const frames = await Promise.all(motion.durationsMs.map((_, i) => (
        loadImage(`assets/sprites/hero/${name}/clean/frame_${String(i).padStart(3, "0")}.png`)
      )));
      heroAnims[name] = {
        frames,
        durations: motion.durationsMs,
        anchor: motion.anchor,
        total: motion.totalMs,
        loop: motion.loopPolicy === "cycle",
      };
    }));
    const game = createGame({ images, anims: { slime, sporeling }, heroAnims, audio, ui });
    ui.bind(game);
    try { await audio.load(); } catch (err) { console.warn(err); }
    game.boot();
    window.__xs = game;
    window.__xsSave = save;
  } catch (err) {
    console.error(err);
    ui.fail(`素材没能齐：${err.message || err}`);
  }
}

main();
