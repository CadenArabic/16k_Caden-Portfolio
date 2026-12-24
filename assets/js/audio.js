/* ============================================================================
   audio.js — the background music and the small interface sounds.

   Browsers don't let a page make noise until the visitor clicks, taps or
   presses a key, so the music starts on that first action. The speaker button
   turns everything off, and that choice is remembered.
   ========================================================================= */

window.Sound = (function () {
  "use strict";

  const KEY = "caden-sound";
  const PAD = 0.25;                       // extra audio each side of the loop, see tools/make-music.py
  const cfg = (window.CONFIG && window.CONFIG.music) || {};
  const LEVEL = cfg.volume != null ? cfg.volume : 0.3;

  let ctx, master, tone, music, source, loading;
  let wanted = true;
  const listeners = [];
  try { wanted = localStorage.getItem(KEY) !== "off"; } catch (_) { /* private mode */ }

  const playing = () => Boolean(wanted && ctx && ctx.state === "running");
  const notify = () => listeners.forEach((fn) => fn(wanted, playing()));

  function boot() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.connect(ctx.destination);
    tone = ctx.createBiquadFilter();
    tone.type = "lowpass"; tone.frequency.value = 18000; tone.Q.value = 0.4;
    music = ctx.createGain(); music.gain.value = 0;
    music.connect(tone); tone.connect(master);
    ctx.onstatechange = notify;
  }

  function loadMusic() {
    if (loading || !cfg.src) return loading;
    loading = fetch(cfg.src)
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
      .then((b) => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)))
      .then((buf) => {
        source = ctx.createBufferSource();
        source.buffer = buf; source.loop = true;
        source.loopStart = PAD;
        source.loopEnd = PAD + (cfg.loopSeconds || buf.duration - PAD * 2);
        source.connect(music);
        source.start(0, PAD);
        music.gain.setTargetAtTime(LEVEL, ctx.currentTime, 0.7);
      })
      .catch(() => { loading = null; });
    return loading;
  }

  function start() {
    if (!wanted) return;
    boot();
    if (!ctx) return;
    ctx.resume().then(() => { loadMusic(); notify(); }).catch(() => {});
  }

  function set(on) {
    wanted = on;
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (_) { /* fine */ }
    if (on) start();
    else if (ctx) ctx.suspend();
    notify();
  }

  /* Music steps back while a clip with its own sound is open. */
  function duck(on) {
    if (!ctx || !music || !source) return;
    music.gain.setTargetAtTime(on ? 0 : LEVEL, ctx.currentTime, 0.18);
  }

  /* Interface sounds: short synthesised notes, nothing to download. */
  function note(freq, at, len, gain, type, bend) {
    if (!playing()) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (bend) o.frequency.exponentialRampToValueAtTime(freq * bend, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + len + 0.02);
  }
  const fx = {
    press: () => { note(420, 0, 0.09, 0.1, "triangle", 0.6); },
    coin:  () => { note(988, 0, 0.07, 0.035, "sine"); note(1319, 0.06, 0.16, 0.035, "sine"); },
    stage: () => { [587, 740, 880].forEach((f, i) => note(f, i * 0.07, 0.3, 0.05, "triangle")); },
    win:   () => { [587, 740, 880, 1175, 1480].forEach((f, i) => note(f, i * 0.09, 0.5, 0.055, "triangle")); },
  };

  ["pointerup", "keydown", "touchend"].forEach((ev) =>
    window.addEventListener(ev, function first(e) {
      if (e.target && e.target.closest && e.target.closest("[data-sound]")) return;
      if (e.type === "keydown" && (e.key === "Tab" || e.key === "Escape" || e.metaKey || e.ctrlKey)) return;
      if (!wanted || source || loading) return;
      start();
    }, { passive: true }));

  document.addEventListener("visibilitychange", () => {
    if (!ctx || !wanted) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  return { start, set, duck, fx, playing, get wanted() { return wanted; }, onChange: (fn) => { listeners.push(fn); fn(wanted, playing()); } };
})();
