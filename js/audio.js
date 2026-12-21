const FILES = ["hit1", "hit2", "hit3", "punch", "punch2", "boss", "soft", "wood", "step", "chop", "slice", "slice2", "draw", "coin", "ui", "ui2", "click", "cloth", "creak"];

export function createAudio() {
  const buffers = {};
  let ctx = null;
  let muted = false;
  // E2-S04：暂停态（战斗暂停 / 切后台）。暂停时整体静音：环境音循环停掉（定时器清掉），
  // 音效/提示音也不播；恢复或离开暂停后环境音按原状态重启。与用户静音开关互不影响。
  let paused = false;
  let lastHit = 0;
  let musicTimer = null;
  let musicWanted = false;
  const scale = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3];
  let step = 0;

  function context() {
    if (!ctx) ctx = new AudioContext();
    return ctx;
  }

  function unlock() {
    const c = context();
    if (c.state === "suspended") {
      return c.resume().then(() => {
        if (musicWanted && !paused && c.state === "running") startMusic();
      }).catch(() => {});
    }
    if (c.state === "running" && musicWanted && !paused) startMusic();
    return Promise.resolve();
  }

  async function load() {
    const c = context();
    await Promise.all(FILES.map(async (name) => {
      const res = await fetch(`assets/audio/${name}.ogg`);
      const data = await res.arrayBuffer();
      buffers[name] = await c.decodeAudioData(data.slice(0));
    }));
  }

  function play(name, volume = 0.32) {
    if (muted || paused || !buffers[name] || !ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    if ((name.startsWith("hit") || name === "chop" || name === "punch") && now - lastHit < 0.04) return;
    if (name.startsWith("hit") || name === "chop" || name === "punch") lastHit = now;
    const source = ctx.createBufferSource();
    source.buffer = buffers[name];
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(ctx.destination);
    source.start();
  }

  function blip(freq, dur, type, volume) {
    if (muted || paused || !ctx || ctx.state !== "running") return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function startMusic() {
    musicWanted = true;
    if (muted || paused) return;
    if (!ctx || ctx.state !== "running") {
      unlock();
      return;
    }
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (muted || paused) return;
      const freq = scale[step % scale.length] / (step % 8 === 0 ? 2 : 1);
      blip(freq, 0.18, "triangle", 0.018);
      if (step % 4 === 0) blip(freq / 2, 0.22, "sine", 0.02);
      step += 1;
    }, 280);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  // 暂停/恢复音频（E2-S04）：pause 时停掉环境音定时器并屏蔽音效；resume 时按 musicWanted 重启。
  function setPaused(on) {
    paused = !!on;
    if (paused) {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      return;
    }
    if (musicWanted) startMusic();
  }

  function isPaused() {
    return paused;
  }

  return { load, play, blip, startMusic, toggleMute, isMuted, setPaused, isPaused, context, unlock };
}
