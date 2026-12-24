/* ============================================================================
   app.js — fills the page from config.js, keeps the live numbers fresh and
   runs the interface motion. The 3D course is world.js; the two only meet
   through the page's own layout and a few window events:
     stage   (app → world, app → sound)  a section was reached
     coin    (world → app)               the runner picked up a coin
   ========================================================================= */

(function () {
  "use strict";

  const C = window.CONFIG;
  const R = window.Render;
  const S = window.Sound;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const bind = (key) => $$(`[data-bind="${key}"]`);
  const setBind = (key, text) => bind(key).forEach((el) => (el.textContent = text));

  const FEATURED = 5;
  let stats = null, statsSeen = false, lastUpdate = 0, gameOrder = "";

  const vars = () => R.tokens(C, stats && stats.totals);
  const rows = () => R.sortRows(R.gameRows(C, stats && stats.games));

  /* ---- Content (the same markup tools/prerender.mjs bakes in) ------------ */

  function renderIdentity() {
    const id = C.identity, v = vars();
    setBind("name", id.name);
    setBind("role", id.role);
    setBind("location", id.location);
    setBind("proof-scripting", String(id.yearsScripting));
    setBind("availability", id.available ? id.availableText : id.unavailableText);
    setBind("subline", R.fill(id.subline, v));
    setBind("response-time", C.contact.responseTime || "");
    setBind("contact-lede", C.contact.lede || "");
    setBind("games-count", String((C.games || []).length));
    const head = $("#headline");
    if (!head.dataset.split) head.innerHTML = R.emphasise(R.fill(id.headline, v));
    document.title = `${id.name} | ${id.role}`;
  }

  function renderStatic() {
    $("#about-bio").innerHTML = R.bio(C.about.bio, vars());
    $("#about-facts").innerHTML = R.facts(C.about.facts, vars());
    $("#services-grid").innerHTML = R.services(C.services);
    $("#about-process").innerHTML = R.process(C.about.process);
    $("#media-grid").innerHTML = R.media(C.media);
    $("#gallery-grid").innerHTML = R.gallery(C.gallery);
    $("#reel").innerHTML = R.reel(C.ui);
    $("#ui-grid").innerHTML = R.uiShots(C.ui);
    $("#ui-tweet").innerHTML = R.tweet(C.ui);
    $("#ui-video").hidden = !(C.ui && C.ui.tweet);
    $("#contact-pricing").innerHTML = R.pricing(C.pricing);
    $("#contact-channels").innerHTML = R.channels(R.channelItems(C.contact));
  }

  /* The cards follow the live order, so they rebuild only when it changes.
     Otherwise a refresh patches the numbers in place and nothing jumps. */
  function renderGames(first) {
    const all = rows();
    const order = all.map((g) => g.id).join(",");
    if (!first && order === gameOrder) {
      all.forEach((g) => {
        $$(`[data-visits="${g.id}"]`).forEach((el) => (el.textContent = R.compact(g.visits) + " visits"));
        $$(`[data-ccu="${g.id}"]`).forEach((el) => {
          el.textContent = R.compact(g.playing) + " playing";
          el.hidden = !(g.playing > 0);
        });
      });
      return;
    }
    gameOrder = order;
    $("#games-featured").innerHTML = all.slice(0, FEATURED).map(R.featuredCard).join("");
    $("#games-grid").innerHTML = all.slice(FEATURED).map(R.gameCard).join("");
    if (!first) { $$("#games-featured [data-pop]").forEach((el) => el.removeAttribute("data-pop")); initTilt(); }
  }

  /* ---- Live numbers ------------------------------------------------------ */

  function setPill(status) {
    const map = { live: ["live", "Live"], cached: ["live", "Live"], loading: ["loading", "Connecting"], fallback: ["offline", "Last saved numbers"], empty: ["offline", "No games"] };
    const [state, label] = map[status] || map.loading;
    $("#livepill").dataset.state = state;
    $("#livepill-text").textContent = label;
  }

  function countUp(el, to, fmt) {
    const from = Number(el.dataset.value || 0);
    el.dataset.value = to;
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), run = (el._run = {});
    (function tick(now) {
      if (el._run !== run) return;
      const k = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt(k === 1 ? to : Math.round(from + (to - from) * e));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }

  function paintNumbers() {
    if (!stats) return;
    const t = stats.totals;
    const put = (key, value, fmt) => bind(key).forEach((el) => countUp(el, value, fmt));
    put("stat-visits", t.visits, R.short);
    put("stat-ccu", t.playing, R.full);
    put("stat-favs", t.favorites, R.short);
    put("stat-games", (C.games || []).length, String);
    put("proof-years", C.identity.yearsExperience, String);
  }

  function paintStats(result) {
    stats = result;
    setPill(result.status);
    renderIdentity();
    $("#about-bio").innerHTML = R.bio(C.about.bio, vars());
    renderGames(false);
    if (statsSeen) paintNumbers();
    /* Saved numbers carry their own date; only a live answer is "just now". */
    lastUpdate = /fallback|loading/.test(result.status) && window.SNAPSHOT ? Date.parse(window.SNAPSHOT.at) : Date.now();
    setBind("updated", relTime(lastUpdate));
  }

  function relTime(ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 30) return "just now";
    if (s < 3600) return Math.max(1, Math.floor(s / 60)) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " h ago";
    return new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }

  function initStats() {
    const cached = window.RobloxStats.peekCache();
    if (cached) paintStats(cached); else setPill("loading");
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect(); statsSeen = true; paintNumbers();
    }, { threshold: 0.2 });
    io.observe($("#hud"));
    const load = () => window.RobloxStats.load().then(paintStats);
    load();
    setInterval(() => { if (!document.hidden) load(); }, (C.api.refreshSeconds || 120) * 1000);
    setInterval(() => { if (lastUpdate) setBind("updated", relTime(lastUpdate)); }, 20000);
  }

  /* ---- Lettering: words drop into the headline, letters into the titles --- */

  function splitWords(el) {
    let i = 0;
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType !== 3) { walk(n); return; }
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((w) => {
        if (!w.trim()) { f.append(w); return; }
        const s = document.createElement("span");
        s.className = "w"; s.style.setProperty("--i", i++); s.textContent = w; f.append(s);
      });
      n.replaceWith(f);
    });
    walk(el);
    el.dataset.split = "1";
    el.classList.add("is-dropping");
  }

  function splitLetters(el) {
    const text = el.textContent; let i = 0;
    el.innerHTML = `<span class="sr-only">${R.esc(text)}</span><span aria-hidden="true">` + text.split(" ").map((w) =>
      `<span style="white-space:nowrap">${[...w].map((c) => `<span class="l" style="--i:${i++}">${R.esc(c)}</span>`).join("")}</span>`).join(" ") + "</span>";
  }

  /* ---- Things that pop in ------------------------------------------------- */

  function initReveal() {
    const pops = $$("[data-pop]"), titles = $$("[data-title]");
    if (reduce) { pops.concat(titles).forEach((el) => el.classList.add("is-in")); return; }
    titles.forEach(splitLetters);
    const seen = (entries, self) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      self.unobserve(e.target);
      e.target.classList.add("is-in");
      if (e.target.dataset.title !== undefined) {
        const id = e.target.closest("[data-stop]").id;
        if (id === "contact") S.fx.win(); else S.fx.stage();
        window.dispatchEvent(new CustomEvent("stage", { detail: id }));
      }
    });
    const io = new IntersectionObserver(seen, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    const ioTitles = new IntersectionObserver(seen, { rootMargin: "0px 0px -44% 0px" });
    pops.forEach((el) => io.observe(el));
    titles.forEach((el) => ioTitles.observe(el));
  }

  /* Featured cards lean toward the pointer. */
  function initTilt() {
    if (reduce || !finePointer) return;
    $$("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const b = el.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
        el.style.transition = "transform .1s, translate .3s, box-shadow .2s";
        el.style.transform = `perspective(900px) rotateX(${-y * 7}deg) rotateY(${x * 9}deg)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transition = ""; el.style.transform = ""; });
    });
  }

  /* ---- Navigation, progress rail, sound button ---------------------------- */

  function initNav() {
    const bar = $("#top-bar"), menu = $("#nav-menu");
    const toggle = (open) => {
      bar.classList.toggle("is-open", open);
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    menu.addEventListener("click", () => toggle(!bar.classList.contains("is-open")));
    document.addEventListener("click", (e) => { if (!bar.contains(e.target) || e.target.closest("#nav-links a")) toggle(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });

    /* A stage's title sits in the sky above its panels, so links land there. */
    const land = (id) => {
      const el = document.getElementById(id);
      if (!el) return 0;
      const sky = $(".stage__sky", el);
      return sky ? el.offsetTop + sky.offsetHeight - innerHeight * 0.99 : 0;
    };
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey) return;
      const id = a.getAttribute("href").slice(1), el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      history.pushState(null, "", "#" + id);
      window.scrollTo({ top: land(id), behavior: reduce ? "auto" : "smooth" });
      const h = $("h1, h2", el);
      if (h) { h.tabIndex = -1; h.style.outline = "none"; h.style.boxShadow = "none"; h.focus({ preventScroll: true }); }
    });
    const jump = () => { const id = location.hash.slice(1); if (id && document.getElementById(id)) window.scrollTo({ top: land(id), behavior: "auto" }); };
    if (location.hash) requestAnimationFrame(jump);
    window.addEventListener("popstate", jump);

    const stops = $$("[data-stop]"), track = $(".rail__track"), rail = $("#rail");
    const links = $$("[data-nav]");
    stops.slice(1).forEach(() => track.append(document.createElement("s")));
    const marks = $$(".rail__track s");
    let max = 1, tops = [];
    const measure = () => {
      max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      tops = stops.map((s) => land(s.id));
      marks.forEach((m, i) => (m.style.top = Math.min(100, (tops[i + 1] / max) * 100) + "%"));
      paint();
    };
    let now = null;
    const titles = $$(".stage__sky .wrap");          // each title fades before it runs under the top bar
    const paint = () => {
      titles.forEach((t) => {
        const y = t.getBoundingClientRect().top;
        if (y < innerHeight && y > -400) t.style.setProperty("--seen", Math.min(1, Math.max(0, (y - 30) / 60)).toFixed(2));
      });
      rail.style.setProperty("--p", Math.min(1, scrollY / max).toFixed(4));
      let k = 0;
      tops.forEach((t, i) => { if (scrollY >= t - innerHeight * 0.35) k = i; });
      const id = stops[k].id;
      if (id === now) return;
      now = id;
      links.forEach((a) => (a.dataset.nav === id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    };
    window.addEventListener("scroll", paint, { passive: true });
    new ResizeObserver(measure).observe($("#main"));
    window.addEventListener("resize", measure);
    measure();
  }

  function initSound() {
    const btn = $("#sound");
    btn.hidden = !(C.music && C.music.src);
    S.onChange((wanted) => {
      btn.innerHTML = R.icon(wanted ? "ic-sound" : "ic-mute");
      btn.setAttribute("aria-pressed", String(wanted));
    });
    btn.addEventListener("click", () => S.set(!S.wanted || !S.playing()));
    document.addEventListener("pointerdown", (e) => { if (e.target.closest && e.target.closest(".btn, .shot, .reel__tab, a.level")) S.fx.press(); });
    let coins = 0;
    window.addEventListener("coin", () => {
      $("#coins").textContent = ++coins;
      S.fx.coin();
      const box = $(".rail__coins");
      box.classList.remove("is-hit"); void box.offsetWidth; box.classList.add("is-hit");
    });
  }

  function initMore() {
    const btn = $("#games-more"), grid = $("#games-grid"), total = (C.games || []).length;
    if (total <= FEATURED + 8) { btn.parentElement.hidden = true; grid.classList.remove("is-collapsed"); return; }
    btn.addEventListener("click", () => {
      const open = grid.classList.toggle("is-collapsed") === false;
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Show fewer games" : `Show all ${total} games`;
      if (!open) btn.scrollIntoView({ block: "center", behavior: "auto" });
    });
  }

  /* ---- Showreel: a camera that moves over the UI screens ------------------ */

  function initReel() {
    const box = $("#reel"), films = (C.ui && C.ui.reel) || [];
    if (!films.length) { box.hidden = true; return; }
    const screen = $("#reel-screen"), say = $("#reel-say"), btn = $("#reel-toggle");
    const imgs = $$("[data-reel]", box), tabs = $$("[data-reel-tab]", box);
    const HOLD = 3400;
    let film = 0, step = 0, left = HOLD, paused = reduce, seen = false, last = 0;

    const aim = (i, shot) => {
      const w = screen.clientWidth, h = screen.clientHeight, z = shot.zoom;
      const clamp = (v, lo) => Math.min(0, Math.max(lo, v));
      imgs[i].style.transform = `translate(${clamp(w / 2 - shot.x * w * z, w - w * z)}px, ${clamp(h / 2 - shot.y * h * z, h - h * z)}px) scale(${z})`;
    };
    const show = () => {
      const shot = films[film].shots[step];
      imgs.forEach((im, i) => im.classList.toggle("is-on", i === film));
      tabs.forEach((t, i) => { t.setAttribute("aria-pressed", String(i === film)); if (i !== film) t.style.setProperty("--p", 0); });
      aim(film, shot);
      if (say.textContent !== shot.say) { say.textContent = shot.say; say.classList.remove("is-new"); void say.offsetWidth; say.classList.add("is-new"); }
      left = HOLD;
    };
    const cut = (i) => {
      film = i; step = 0;
      imgs[i].style.transition = "opacity .35s"; aim(i, { ...films[i].shots[0], zoom: films[i].shots[0].zoom + 0.12 });
      void imgs[i].offsetWidth; imgs[i].style.transition = "";
      show();
    };
    const next = () => { if (step < films[film].shots.length - 1) { step++; show(); } else cut((film + 1) % films.length); };
    const paintBtn = () => { btn.innerHTML = R.icon(paused ? "ic-play" : "ic-pause"); btn.setAttribute("aria-label", paused ? "Play the showreel" : "Pause the showreel"); };

    btn.addEventListener("click", () => { paused = !paused; paintBtn(); });
    tabs.forEach((t, i) => t.addEventListener("click", () => cut(i)));
    screen.addEventListener("click", next);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.35 }).observe(screen);
    new ResizeObserver(() => aim(film, films[film].shots[step])).observe(screen);
    paintBtn(); show();

    (function tick(now) {
      const dt = Math.min(100, now - last || 0); last = now;
      if (seen && !paused && !document.hidden) {
        left -= dt;
        const n = films[film].shots.length;
        tabs[film].style.setProperty("--p", Math.min(1, (step + 1 - Math.max(0, left) / HOLD) / n).toFixed(3));
        if (left <= 0) next();
      }
      requestAnimationFrame(tick);
    })(0);
  }

  /* Clip tiles play a short silent loop while they are on screen. */
  function initPreviews() {
    if (reduce || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { if (!v.src) v.src = v.dataset.preview; v.play().catch(() => {}); } else v.pause();
    }), { threshold: 0.3 });
    $$("video[data-preview]").forEach((v) => io.observe(v));
  }

  /* ---- Copy, toast, lightbox ---------------------------------------------- */

  function toast(msg) {
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `${R.icon("ic-check")}<span>${R.esc(msg)}</span>`;
    $("#toasts").appendChild(el);
    setTimeout(() => { el.classList.add("is-out"); setTimeout(() => el.remove(), 260); }, 2600);
  }

  function initCopy() {
    document.addEventListener("click", async (e) => {
      const btn = e.target.closest && e.target.closest("[data-copy]");
      if (!btn) return;
      try { await navigator.clipboard.writeText(btn.dataset.copy); toast(`Copied ${btn.dataset.copy}. Add me on Discord.`); }
      catch (_) { toast(`Add ${btn.dataset.copy} on Discord`); }
    });
  }

  let lbIndex = 0, lbLastFocus = null, lbItems = [];
  function openLightbox(items, i) {
    lbItems = items || [];
    if (!lbItems.length) return;
    lbIndex = i;
    lbLastFocus = document.activeElement;
    const lb = $("#lightbox");
    lb.hidden = false; void lb.offsetWidth; lb.classList.add("is-open");
    paintLightbox();
    $("#lightbox-close").focus();
  }
  function paintLightbox() {
    const m = lbItems[lbIndex], frame = $("#lightbox-frame"), moving = m.type === "video" || m.type === "youtube";
    S.duck(moving);
    frame.innerHTML = m.type === "youtube"
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${R.esc(m.src)}?autoplay=1&rel=0" title="${R.esc(m.title || "Video")}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
      : m.type === "video"
        ? `<video src="${R.esc(m.src)}" ${m.poster ? `poster="${R.esc(m.poster)}"` : ""} controls autoplay playsinline></video>`
        : `<img src="${R.esc(m.src)}" alt="${R.esc(m.title || "Work sample")}">`;
    $("#lightbox-title").textContent = m.title || "";
    $("#lightbox-caption").textContent = m.caption || "";
    $("#lightbox-prev").hidden = $("#lightbox-next").hidden = lbItems.length < 2;
  }
  function closeLightbox() {
    const lb = $("#lightbox");
    lb.classList.remove("is-open");
    $("#lightbox-frame").innerHTML = "";
    S.duck(false);
    setTimeout(() => { lb.hidden = true; }, 220);
    if (lbLastFocus) lbLastFocus.focus({ preventScroll: true });
  }
  function initLightbox() {
    const lb = $("#lightbox");
    const step = (d) => { const n = lbItems.length; if (n) { lbIndex = (lbIndex + d + n) % n; paintLightbox(); } };
    const asImages = (list) => (list || []).map((g) => ({ type: "image", src: g.src, title: g.title, caption: g.caption }));
    document.addEventListener("click", (e) => {
      const hit = (k) => e.target.closest && e.target.closest(`[data-${k}]`);
      const clip = hit("media"), shot = hit("gallery"), ui = hit("ui");
      if (clip) openLightbox(C.media, Number(clip.dataset.media));
      else if (shot) openLightbox(asImages(C.gallery), Number(shot.dataset.gallery));
      else if (ui) openLightbox(asImages(C.ui.shots), Number(ui.dataset.ui));
    });
    $("#lightbox-close").addEventListener("click", closeLightbox);
    $("#lightbox-prev").addEventListener("click", () => step(-1));
    $("#lightbox-next").addEventListener("click", () => step(1));
    lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") { e.preventDefault(); closeLightbox(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "Tab") {
        const f = $$("#lightbox button:not([hidden]), #lightbox video, #lightbox iframe");
        const first = f[0], end = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
        else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* A thumbnail that fails gets one retry, then a placeholder. */
  function initImgFallback() {
    document.addEventListener("error", (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || !img.dataset.thumb) return;
      if (!img.dataset.retried) {
        img.dataset.retried = "1";
        const src = img.getAttribute("src");
        setTimeout(() => { img.src = src; }, 1500);
        return;
      }
      img.insertAdjacentHTML("afterend", `<span class="thumb-fallback">${R.icon("ic-cube")}</span>`);
      img.remove();
    }, true);
  }

  /* X's player loads only when its panel is about to be seen. */
  function initTweet() {
    const box = $("#ui-tweet");
    if (!$(".twitter-tweet", box)) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const s = document.createElement("script");
      s.src = "https://platform.twitter.com/widgets.js"; s.async = true;
      document.body.appendChild(s);
    }, { rootMargin: "600px 0px" });
    io.observe(box);
  }

  /* ---- Boot ---------------------------------------------------------------- */

  stats = window.RobloxStats.peekCache() || null;
  renderIdentity();
  renderStatic();
  renderGames(true);
  if (!reduce) splitWords($("#headline"));
  initReveal();
  initTilt();
  initNav();
  initSound();
  initMore();
  initReel();
  initPreviews();
  initCopy();
  initLightbox();
  initImgFallback();
  initTweet();
  initStats();
})();
