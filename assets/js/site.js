/* Motion, music, video players and page changes. Text lives in content/site.mjs. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = () => innerWidth <= 800 || innerHeight <= 600;
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const thrifty = !!(navigator.connection && navigator.connection.saveData);
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: "expo.out" });

  /* ---- smooth scroll ---- */
  let lenis = null;
  if (!calm) {
    lenis = new Lenis({ lerp: 0.11 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const jump = (y) => { lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); };

  /* ---- background music ---- */
  const music = (() => {
    const btn = $(".snd"), label = $(".sndt"), bars = $$(".eq i");
    let ctx, gain, low, meter, el, data, ready = false, on = false, busy = 0;
    const clips = {};
    const level = () => (on && !busy && !document.hidden ? 0.55 : 0);
    function make() {
      if (ready) return;
      ready = true;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      el = new Audio("/assets/audio/bed.m4a"); el.loop = true;
      gain = ctx.createGain(); gain.gain.value = 0;
      low = ctx.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 18000;
      meter = ctx.createAnalyser(); meter.fftSize = 64; meter.smoothingTimeConstant = 0.7; data = new Uint8Array(meter.frequencyBinCount);
      ctx.createMediaElementSource(el).connect(low).connect(gain).connect(meter).connect(ctx.destination);
      for (const n of ["ui_click", "whoosh_fast"]) fetch(`/assets/audio/${n}.m4a`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { clips[n] = b; }).catch(() => {});
    }
    function ramp(sec = 1.2) {
      if (!ready) return;
      const v = level(), t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(v, t + sec);
      if (v) el.play().catch(() => {}); else setTimeout(() => { if (!level()) el.pause(); }, sec * 1000 + 60);
    }
    function show() { btn.setAttribute("aria-pressed", on); label.textContent = on ? "Music on" : "Music off"; }
    function set(v, save) {
      on = v; if (on) { make(); ctx.resume(); }
      show(); ramp(v ? 2 : 0.4); if (save) store.set("music", v ? "on" : "off");
    }
    function sfx(name, vol = 0.3) {
      if (!on || busy || !clips[name]) return;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clips[name]; g.gain.value = vol; s.connect(g).connect(ctx.destination); s.start();
    }
    function muffle() {
      if (!on || !ready) return;
      const t = ctx.currentTime, f = low.frequency; f.cancelScheduledValues(t); f.setValueAtTime(f.value, t); f.exponentialRampToValueAtTime(420, t + 0.35); f.exponentialRampToValueAtTime(18000, t + 1.5);
    }
    btn.addEventListener("click", () => set(!on, true));
    /* Browsers only allow sound after a click or a key, so the music starts with the first one. */
    const first = (e) => {
      if (e.type === "keydown" && ["Tab", "Shift", "Control", "Alt", "Meta", "Escape"].includes(e.key)) return;
      removeEventListener("pointerup", first); removeEventListener("keydown", first);
      if (store.get("music") === "off" || on || (e.target.closest && e.target.closest(".snd"))) return;
      set(true, false);
    };
    addEventListener("pointerup", first); addEventListener("keydown", first);
    document.addEventListener("visibilitychange", () => ramp(0.5));
    gsap.ticker.add(() => {
      if (!ready || calm) return;
      if (!level()) { if (bars[0].dataset.s !== "0") bars.forEach((b) => { b.style.transform = "scaleY(.15)"; b.dataset.s = "0"; }); return; }
      meter.getByteFrequencyData(data);
      bars.forEach((b, i) => { b.style.transform = `scaleY(${(0.15 + data[[1, 3, 7, 12][i]] / 255 * 0.85).toFixed(3)})`; b.dataset.s = "1"; });
    });
    return { sfx, muffle, hold(n) { busy = Math.max(0, busy + n); ramp(0.5); } };
  })();

  /* ---- live Roblox numbers, asked for once per visit ---- */
  let live = null;
  const askLive = () => live ||= fetch("/content/stats.json").then((r) => r.json()).then(async (saved) => {
    const r = await fetch(`https://games.roproxy.com/v1/games?universeIds=${Object.keys(saved).join(",")}`, { signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error(r.status);
    for (const g of (await r.json()).data) if (g.id > 0) saved[g.id] = g;
    return saved;
  }).catch(() => null);
  const short = (n) => n >= 1e6 ? Math.floor(n / 1e5) / 10 + "M" : n >= 1e3 ? Math.floor(n / 1e3) + "K" : String(n);
  function numbers(root) {
    if (!$("[data-live],[data-game]", root)) return;
    askLive().then((s) => {
      if (!s || !root.isConnected) return;
      const sum = Object.values(s).reduce((n, g) => n + (g.visits || 0), 0);
      $$("[data-live=visits]", root).forEach((e) => { e.dataset.to = sum; if (!e.dataset.run) e.textContent = sum.toLocaleString("en-US"); });
      $$("[data-game]", root).forEach((e) => {
        const g = s[e.dataset.game]; if (!g) return;
        e.textContent = "short" in e.dataset ? short(g.visits) : g.visits.toLocaleString("en-US");
        const li = e.closest("li[data-id]"); if (!li) return;
        li.dataset.visits = g.visits; li.dataset.playing = g.playing || 0;
        const p = $(".gp", li); if (p.textContent !== "Closed") p.textContent = g.playing ? `${g.playing} playing` : "";
      });
    });
  }

  /* ---- video players ---- */
  /* Trailers are cut into 2 second pieces (assets/stream), so leaving one wastes one small piece
     and the picture quality follows the visitor's connection. */
  let playing = null, speed = Math.min(8e6, ((navigator.connection && navigator.connection.downlink) || 5) * 7e5), lib = null;
  const getLib = () => lib ||= new Promise((ok) => { const s = document.createElement("script"); s.src = "/assets/vendor/hls.light.min.js"; s.onload = s.onerror = ok; document.head.append(s); });
  /* First pieces already fetched: address -> { data }. The player takes them from here before asking the server. */
  const warm = new Map();
  const measure = (bytes, ms) => { if (bytes > 150000 && ms > 0) speed = speed * 0.6 + (bytes * 8000 / ms) * 0.4; };
  let WarmLoader = null;
  const warmLoader = () => WarmLoader ||= class extends Hls.DefaultConfig.loader {
    load(ctx, cfg, cb) {
      const hit = !ctx.rangeEnd && warm.get(ctx.url);
      if (!hit) { super.load(ctx, cfg, cb); return; }
      const s = this.stats, now = performance.now(), n = hit.data.byteLength;
      s.kept = true; s.loading.start = s.loading.first = s.loading.end = now; s.loaded = s.total = n;
      const data = ctx.responseType === "arraybuffer" ? hit.data.slice(0) : new TextDecoder().decode(hit.data);
      queueMicrotask(() => { if (!s.aborted && !this.gone) cb.onSuccess({ url: ctx.url, data, code: 200 }, s, ctx, null); });
    }
    abort() { this.gone = true; super.abort(); }
    destroy() { this.gone = true; super.destroy(); }
  };
  function players(root, off) {
    const boxes = $$("[data-player]", root);
    if (boxes.length) getLib();
    /* The first piece of each trailer is kept in memory, so pressing play is quick. */
    if (boxes.length && !thrifty) {
      const stop = new AbortController(), wait = setTimeout(async () => {
        for (const b of boxes) for (const f of ["index.m3u8", "720/list.m3u8", "720/init.mp4", "720/000.m4s"]) {
          const u = new URL(`/assets/stream/${b.dataset.file}/${f}`, location.href).href;
          if (!warm.has(u)) try { const t = performance.now(), r = await fetch(u, { signal: stop.signal }); if (r.ok) { warm.set(u, { data: await r.arrayBuffer() }); measure(warm.get(u).data.byteLength, performance.now() - t); } } catch { return; }
        }
      }, 600);
      off.push(() => { clearTimeout(wait); stop.abort(); });
    }
    $$("[data-player]", root).forEach((box) => {
      const v = $("video", box), cut = $(".cut", box), head = $(".head", box), tc = $(".tc", box), pp = $(".pp", box), segs = $$(".seg", box), len = +box.dataset.length;
      let held = false;
      let hls = null, loaded = false;
      const load = () => {
        if (loaded) return; loaded = true;
        const list = `/assets/stream/${box.dataset.file}/index.m3u8`;
        if (window.Hls && Hls.isSupported()) {
          hls = new Hls({ maxBufferLength: 12, maxMaxBufferLength: 20, backBufferLength: 30, startLevel: 0, loader: warmLoader() });
          hls.on(Hls.Events.ERROR, (_, e) => {
            if (!e.fatal) return;
            if (e.type === Hls.ErrorTypes.MEDIA_ERROR && !hls.fixed) { hls.fixed = true; hls.recoverMediaError(); return; }
            const t = v.currentTime, go = !v.paused; hls.destroy(); hls = null; v.src = whole; v.currentTime = t; if (go) v.play().catch(() => {});
          });
          /* Quality is chosen between pieces, never in the middle of one, so nothing is downloaded twice.
             It starts in 720p and uses 1080p once the measured speed and the video loaded ahead can carry it. */
          const big = !thrifty && !small() && innerWidth * devicePixelRatio > 1200, mine = hls;
          hls.on(Hls.Events.MANIFEST_PARSED, () => { mine.loadLevel = 0; });
          hls.on(Hls.Events.FRAG_LOADED, (_, d) => {
            const s = d.frag.stats, top = mine.levels.length - 1;
            if (!s.kept) measure(s.total, s.loading.end - s.loading.start);
            const need = mine.levels[top].averageBitrate || 6e6, ahead = d.frag.start + d.frag.duration - v.currentTime, wait = need * 3 / speed;
            const want = big && speed > need * (mine.loadLevel === top ? 0.95 : 1.2) && ahead > Math.max(mine.loadLevel === top ? 2.5 : 3.5, wait * 2.5) ? top : 0;
            if (want !== mine.loadLevel) mine.loadLevel = want;
          });
          hls.loadSource(list); hls.attachMedia(v);
        } else { v.preload = "auto"; v.src = v.canPlayType("application/vnd.apple.mpegurl") ? list : whole; }
      };
      const whole = `/assets/video/${box.dataset.file}-720.mp4`;
      const unload = () => { if (hls) { hls.destroy(); hls = null; } v.removeAttribute("src"); v.load(); loaded = false; };
      const hold = (x) => { if (x !== held) { held = x; music.hold(x ? 1 : -1); } };
      const play = () => { if (playing && playing !== v) playing.free(); playing = v; box.classList.add("live"); const go = () => { if (playing === v) { load(); v.play().catch(() => {}); } }; window.Hls ? go() : getLib().then(go); };
      /* Unload a trailer when another one starts, so it stops downloading. */
      v.free = () => { v.pause(); hold(false); cancelAnimationFrame(raf); unload(); pp.classList.remove("on"); box.classList.remove("live"); draw(); };
      const toggle = () => (v.paused ? play() : v.pause());
      const draw = () => {
        const t = v.currentTime, p = Math.min(1, t / len);
        head.style.left = p * 100 + "%"; tc.textContent = mmss(t);
        let cur = segs[0]; for (const s of segs) if (+s.dataset.t <= t + 0.05) cur = s;
        if (!cur.classList.contains("cur")) { segs.forEach((s) => s.classList.toggle("cur", s === cur)); cut.setAttribute("aria-valuetext", cur.textContent); }
        cut.setAttribute("aria-valuenow", Math.floor(t));
      };
      const later = (t) => v.addEventListener("loadedmetadata", () => { v.currentTime = t; }, { once: true });
      const seek = (t) => {
        t = Math.max(0, Math.min(len - 0.05, t));
        if (!window.Hls && !loaded) { getLib().then(() => { load(); later(t); }); box.classList.add("live"); return; }
        load();
        if (v.readyState) v.currentTime = t; else later(t);
        box.classList.add("live");
      };
      let raf; const loop = () => { draw(); raf = requestAnimationFrame(loop); };
      v.addEventListener("play", () => { pp.classList.add("on"); hold(true); cancelAnimationFrame(raf); loop(); });
      v.addEventListener("pause", () => { pp.classList.remove("on"); hold(false); cancelAnimationFrame(raf); draw(); });
      v.addEventListener("seeked", draw);
      v.addEventListener("seeking", () => {
        if (!hls || !hls.levels || !hls.levels.length || hls.loadLevel === 0) return;
        const b = v.buffered; for (let i = 0; i < b.length; i++) if (v.currentTime >= b.start(i) - 0.1 && v.currentTime < b.end(i)) return;
        hls.loadLevel = 0;
      });
      v.addEventListener("ended", () => { box.classList.remove("live"); v.currentTime = 0; });
      $(".bigplay", box).addEventListener("click", play); v.addEventListener("click", toggle); pp.addEventListener("click", toggle);
      const where = (e) => { const r = cut.getBoundingClientRect(); return (e.clientX - r.left) / r.width * len; };
      let drag = false;
      cut.addEventListener("pointerdown", (e) => {
        drag = true; cut.setPointerCapture(e.pointerId);
        const s = e.target.closest(".seg"); seek(s ? +s.dataset.t : where(e)); if (v.paused) play();
      });
      cut.addEventListener("pointermove", (e) => { if (drag && Math.abs(e.movementX) > 0) seek(where(e)); });
      ["pointerup", "pointercancel"].forEach((n) => cut.addEventListener(n, () => { drag = false; }));
      cut.addEventListener("keydown", (e) => {
        const d = { ArrowRight: 2, ArrowLeft: -2, PageUp: 8, PageDown: -8 }[e.key];
        if (d) { e.preventDefault(); seek(v.currentTime + d); } else if (e.key === "Home") { e.preventDefault(); seek(0); } else if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); }
      });
      $(".fs", box).addEventListener("click", () => {
        if (document.fullscreenElement) document.exitFullscreen(); else if (box.requestFullscreen) box.requestFullscreen(); else if (v.webkitEnterFullscreen) { play(); v.webkitEnterFullscreen(); }
      });
      draw();
      off.push(() => { v.free(); if (playing === v) playing = null; });
    });
  }

  /* ---- small silent clips play only while you can see them ---- */
  function loops(root, off) {
    const vids = $$("video.loop", root); if (!vids.length || calm || thrifty) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target; if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
    }), { rootMargin: "120px" });
    vids.forEach((v) => io.observe(v)); off.push(() => { io.disconnect(); vids.forEach((v) => { v.pause(); v.removeAttribute("src"); }); });
  }

  /* ---- opening reel with its timeline ---- */
  function reel(root, off) {
    const h = $("[data-reel]", root); if (!h) return;
    const v = $(".reel", h), box = $(".lanesbox", h), ph = $(".ph", h), tc = $(".rtc", h), rp = $(".rp", h), now = $(".nowt", h), clips = $$(".clip", h), LEN = clips.length * 3;
    let width = box.clientWidth, cur = -1;
    const load = () => { if (!v.src) v.src = `/assets/video/reel-${innerWidth * devicePixelRatio > 1100 && !thrifty ? 900 : 540}.mp4`; };
    const draw = () => {
      const t = v.currentTime % LEN, i = Math.min(clips.length - 1, Math.floor(t / 3 + 0.001));
      ph.style.transform = `translateX(${t / LEN * width}px)`; tc.textContent = "00:" + String(Math.floor(t)).padStart(2, "0");
      if (i !== cur) { cur = i; clips.forEach((c, k) => c.classList.toggle("cur", k === i)); const c = clips[i]; now.href = c.dataset.to; now.firstElementChild.textContent = c.dataset.name; now.lastElementChild.textContent = c.dataset.what; }
    };
    const go = (t) => { load(); const f = () => { v.currentTime = Math.max(0, Math.min(LEN - 0.05, t)); draw(); }; v.readyState ? f() : v.addEventListener("loadedmetadata", f, { once: true }); };
    let want = !calm && !thrifty, seen = true;
    const sync = () => { if (want && seen) { load(); v.play().catch(() => {}); } else v.pause(); };
    v.addEventListener("play", () => rp.classList.add("on")); v.addEventListener("pause", () => rp.classList.remove("on")); v.addEventListener("seeked", draw);
    rp.addEventListener("click", () => { want = v.paused; sync(); });
    let start = null, moved = false;
    box.addEventListener("pointerdown", (e) => { start = e.clientX; moved = false; });
    const move = (e) => { if (start === null) return; if (Math.abs(e.clientX - start) > 4) moved = true; if (moved) { const r = box.getBoundingClientRect(); go((e.clientX - r.left) / r.width * LEN); } };
    const up = () => { start = null; };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    box.addEventListener("click", (e) => {
      if (moved) return; const c = e.target.closest(".clip");
      if (c) go(+c.dataset.i * 3 + 0.02); else { const r = box.getBoundingClientRect(); go((e.clientX - r.left) / r.width * LEN); }
    });
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }); io.observe(h);
    const ro = new ResizeObserver(() => { width = box.clientWidth; draw(); }); ro.observe(box);
    const tick = () => { if (!v.paused) draw(); }; gsap.ticker.add(tick);
    off.push(() => { io.disconnect(); ro.disconnect(); gsap.ticker.remove(tick); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); v.pause(); v.removeAttribute("src"); });
    draw();
  }

  /* ---- pictures full size ---- */
  function zoom(root, off) {
    const pics = $$(".pic", root); if (!pics.length) return;
    const d = document.createElement("dialog"); d.className = "box"; d.setAttribute("aria-label", "Picture");
    d.innerHTML = '<div><button class="btn" type="button" data-s="-1">Previous</button><button class="btn" type="button" data-s="1">Next</button><button class="btn solid" type="button" data-x>Close</button></div><img alt="">';
    root.append(d); const im = $("img", d); let at = 0;
    const show = (i) => { at = (i + pics.length) % pics.length; im.src = pics[at].dataset.full; im.alt = $("img", pics[at]).alt; };
    pics.forEach((p, i) => p.addEventListener("click", () => { show(i); d.showModal(); lenis && lenis.stop(); if (!calm) gsap.from(im, { scale: 0.94, opacity: 0, duration: 0.5 }); }));
    d.addEventListener("click", (e) => { const s = e.target.closest("[data-s]"); if (s) show(at + +s.dataset.s); else if (e.target === im || e.target.closest("[data-x]")) d.close(); });
    d.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") show(at + 1); if (e.key === "ArrowLeft") show(at - 1); });
    d.addEventListener("close", () => lenis && lenis.start()); off.push(() => { if (d.open) d.close(); });
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch {} t.remove(); return ok;
    }
  }

  function controls(root) {
    const dev = $(".device", root);
    if (dev) $$("[data-set]", dev).forEach((b) => b.addEventListener("click", () => { dev.dataset.picked = 1; dev.dataset.device = b.dataset.set; $$("[data-set]", dev).forEach((x) => x.setAttribute("aria-pressed", x === b)); music.sfx("ui_click"); }));
    const ul = $(".list ul", root);
    if (ul) {
      const items = $$("li", ul);
      $$("[data-sort]", root).forEach((b) => b.addEventListener("click", () => {
        $$("[data-sort]", root).forEach((x) => x.setAttribute("aria-pressed", x === b)); const k = b.dataset.sort;
        items.sort((a, c) => k === "name" ? a.dataset.name.localeCompare(c.dataset.name) : c.dataset[k] - a.dataset[k] || c.dataset.visits - a.dataset.visits).forEach((i) => ul.append(i)); ScrollTrigger.refresh();
      }));
      const only = $("[data-only]", root); only.addEventListener("click", () => { const v = only.getAttribute("aria-pressed") !== "true"; only.setAttribute("aria-pressed", v); items.forEach((i) => { i.hidden = v && i.dataset.ui !== "1"; }); ScrollTrigger.refresh(); });
    }
    const bf = $(".bf", root);
    if (bf) {
      const want = new URLSearchParams(location.search).get("need"); if (want && $("#need-" + CSS.escape(want), bf)) $("#need-" + CSS.escape(want), bf).checked = true;
      $("[data-brief]", bf).addEventListener("click", async () => {
        const need = $$("[name=need]:checked", bf).map((i) => i.value), out = $("output", bf), g = bf.game.value.trim(), w = bf.what.value.trim(), t = bf.when.value.trim();
        if (!need.length && !w) { out.textContent = "Pick a job or write what you need first."; return; }
        const msg = ["Hi Caden, I saw your site.", need.length && "I need: " + need.join(", "), g && "Game: " + g, w && "Details: " + w, t && "When: " + t].filter(Boolean).join("\n");
        const ok = await copy(msg), hand = $(".byhand", bf);
        hand.hidden = ok; hand.value = msg; if (!ok) hand.select();
        out.textContent = ok ? "Copied. Paste it to 16k_Caden on Discord." : "Couldn't copy it for you. Copy it from the box below.";
      });
    }
  }
  $(".copy").addEventListener("click", async (e) => {
    const b = e.currentTarget, h = $(".copyhint", b); h.textContent = (await copy(b.dataset.copy)) ? "Copied. See you on Discord." : "Couldn't copy. The name is 16k_Caden.";
    clearTimeout(b.t); b.t = setTimeout(() => { h.textContent = "Copy Discord name"; }, 3200);
  });

  /* ---- scroll motion ---- */
  function motion(root) {
    if (calm) return;
    const wide = !small();
    const h1 = $(".say h1, .top h1, .phead h1", root);
    if (h1) {
      const sp = SplitText.create(h1, { type: "words,chars", aria: "auto" });
      gsap.from(sp.chars, { yPercent: 70, opacity: 0, duration: 0.95, stagger: { amount: 0.32 }, delay: 0.1, onComplete: () => sp.revert() });
      const after = $$(".say>p, .top .lead, .top .sort, .pmeta", root); if (after.length) gsap.from(after, { y: 26, opacity: 0, duration: 1, stagger: 0.08, delay: 0.35 });
    }
    if ($(".clip", root)) gsap.from($$(".clip", root), { scaleX: 0, transformOrigin: "left", duration: 0.8, stagger: 0.06, delay: 0.25, clearProps: "transform" });

    $$(".scene", root).forEach((s, i, all) => {
      const t = $("h2", s), m = $(".media", s), bars = $$(".lanes .on i", s);
      if (wide) {
        gsap.fromTo(t, { fontStretch: "62%" }, { fontStretch: "122%", ease: "none", scrollTrigger: { trigger: s, start: "top 92%", end: "top 12%", scrub: true } });
        gsap.fromTo(m, { yPercent: 22 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: s, start: "top bottom", end: "top top+=56", scrub: true } });
        if (all[i + 1]) {
          const d = document.createElement("div"); d.className = "dim"; s.append(d);
          gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: all[i + 1], start: "top bottom", end: "top top+=56", scrub: true } }).to($(".in", s), { yPercent: -9 }, 0).to(d, { opacity: 0.55 }, 0);
        }
      }
      gsap.from(bars, { scaleX: 0, duration: 1.1, stagger: 0.12, scrollTrigger: { trigger: wide ? s : $(".lanes", s), start: wide ? "top 35%" : "top 88%" } });
    });

    $$("[data-count]", root).forEach((e) => { const to = +e.dataset.count, o = { n: 0 }; gsap.to(o, { n: to, duration: 1.6, ease: "power3.out", onUpdate: () => { e.textContent = Math.round(o.n); }, scrollTrigger: { trigger: e, start: "top 88%" } }); });
    $$(".wall [data-live]", root).forEach((e) => {
      const o = { p: 0.6 }; e.dataset.to = e.dataset.to || e.textContent.replace(/\D/g, "");
      gsap.to(o, { p: 1, duration: 1.8, ease: "power3.out", onStart: () => { e.dataset.run = 1; }, onUpdate: () => { e.textContent = Math.round(+e.dataset.to * o.p).toLocaleString("en-US"); }, scrollTrigger: { trigger: e, start: "top 88%" } });
    });
    $$(".row", root).forEach((r, i) => gsap.fromTo(r, { x: i % 2 ? () => -innerWidth * 0.32 : 0 }, { x: i % 2 ? 0 : () => -innerWidth * 0.32, ease: "none", scrollTrigger: { trigger: ".rows", start: "top bottom", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true } }));

    $$(".job", root).forEach((j) => {
      const b = $(".blk", j), n = $("h3", j);
      gsap.fromTo(b, { clipPath: "inset(0% 72% 0% 0% round 0px 6px 6px 0px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px 6px 6px 0px)", ease: "none", scrollTrigger: { trigger: j, start: "top 96%", end: "top 48%", scrub: true } });
      gsap.fromTo(n, { fontStretch: "62%" }, { fontStretch: "122%", ease: "none", scrollTrigger: { trigger: j, start: "top 96%", end: "top 40%", scrub: true } });
    });
    const nx = $(".next b", root); if (nx) gsap.from(nx, { xPercent: 12, ease: "none", scrollTrigger: { trigger: ".next", start: "top bottom", end: "bottom bottom", scrub: true } });
    $$(".pics .pic img, .shots .pic img", root).forEach((im) => gsap.from(im, { scale: 1.14, duration: 1.5, clearProps: "transform", scrollTrigger: { trigger: im, start: "top 92%" } }));
    $$(".film .player, .pmain .player, .pmain .still", root).forEach((p) => gsap.from(p, { y: 70, duration: 1.2, scrollTrigger: { trigger: p, start: "top 98%" } }));
    if ($(".item", root)) gsap.from($$(".iname", root), { yPercent: 60, opacity: 0, duration: 0.9, stagger: 0.06, delay: 0.25, clearProps: "transform,opacity" });
    if ($(".price", root)) gsap.from($$(".price", root), { clipPath: "inset(0% 100% 0% 0%)", duration: 1.1, stagger: 0.12, delay: 0.3, clearProps: "clipPath" });
    const st = $(".dev", root); if (st && $(".device")) ScrollTrigger.create({ trigger: ".device", start: "top 25%", once: true, onEnter: () => setTimeout(() => { const d = $(".device", root); if (d && d.isConnected && !d.dataset.picked) $("[data-set=phone]", d).click(); }, 1400) });
  }

  /* ---- start and leave a page ---- */
  let off = [], gctx = null;
  function enter() {
    const root = $("#page"); off = [];
    reel(root, off); players(root, off); loops(root, off); zoom(root, off); controls(root);
    gctx = gsap.context(() => motion(root)); numbers(root);
    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
  function leave() { off.forEach((f) => f()); gctx && gctx.revert(); }

  const wipe = $(".wipe"), strips = $$("i", wipe); let going = false;
  const cache = new Map();
  const grab = (u) => { if (!cache.has(u)) cache.set(u, fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch((e) => { cache.delete(u); throw e; })); return cache.get(u); };
  async function visit(href, back) {
    if (going) return; going = true;
    const u = new URL(href, location.href);
    try {
      const get = grab(u.pathname); music.sfx("whoosh_fast", 0.16); music.muffle();
      if (!calm) { gsap.set(wipe, { visibility: "visible" }); await gsap.fromTo(strips, { scaleX: 0, transformOrigin: "left" }, { scaleX: 1, duration: 0.5, stagger: 0.07, ease: "expo.inOut" }); }
      const doc = new DOMParser().parseFromString(await get, "text/html"), next = doc.getElementById("page");
      if (!back) history.replaceState({ y: scrollY }, "");
      leave(); $("#page").replaceWith(document.adoptNode(next)); document.title = doc.title;
      if (!back) history.pushState({ y: 0 }, "", u.href);
      $$(".bar nav a").forEach((a) => { if (u.pathname.startsWith(a.getAttribute("href"))) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
      enter(); ScrollTrigger.refresh();
      const spot = u.hash && document.getElementById(u.hash.slice(1)); jump(back ? (history.state && history.state.y) || 0 : spot ? spot.getBoundingClientRect().top + scrollY - 70 : 0);
      $("#page").focus({ preventScroll: true });
      if (!calm) { await gsap.to(strips, { scaleX: 0, transformOrigin: "right", duration: 0.6, stagger: 0.07, ease: "expo.inOut" }); gsap.set(wipe, { visibility: "hidden" }); }
    } catch { location.href = u.href; }
    going = false;
  }
  const inside = (a) => a && a.origin === location.origin && !a.target && !a.hasAttribute("download") && !/\.\w+$/.test(a.pathname);
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a"); if (!inside(a) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.pathname === location.pathname && a.hash) return;
    e.preventDefault(); if (a.pathname === location.pathname && !a.search) { lenis ? lenis.scrollTo(0) : scrollTo(0, 0); return; }
    visit(a.href);
  });
  document.addEventListener("pointerover", (e) => { const a = e.target.closest && e.target.closest("a"); if (inside(a) && a.pathname !== location.pathname) grab(a.pathname).catch(() => {}); }, { passive: true });
  addEventListener("popstate", () => visit(location.href, true));
  history.scrollRestoration = "manual";
  enter();
})();
