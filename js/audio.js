const FILES = ["hit1", "hit2", "hit3", "punch", "punch2", "boss", "soft", "wood", "step", "chop", "slice", "slice2", "draw", "coin", "ui", "ui2", "click", "cloth", "creak"];

export function createAudio() {
  const buffers = {};
  let ctx = null;
  let muted = false;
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
        if (musicWanted && c.state === "running") startMusic();
      }).catch(() => {});
    }
    if (c.state === "running" && musicWanted) startMusic();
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
    if (muted || !buffers[name] || !ctx || ctx.state !== "running") return;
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
    if (muted || !ctx || ctx.state !== "running") return;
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
    if (muted) return;
    if (!ctx || ctx.state !== "running") {
      unlock();
      return;
    }
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (muted) return;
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

  return { load, play, blip, startMusic, toggleMute, isMuted, context, unlock };
}
