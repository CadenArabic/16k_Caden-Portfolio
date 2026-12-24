/* ============================================================================
   render.js — every piece of markup built from config.js lives here.

   The browser uses it through app.js, and tools/prerender.mjs runs the same
   functions in Node to write that markup straight into index.html. That way
   the games, bio, skills and contact details are in the page source even for
   readers that never run JavaScript (portfolio raters, search engines, link
   previews), and the two can never drift apart.
   ========================================================================= */

(function (root) {
  "use strict";

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const icon = (id, cls) =>
    `<svg${cls ? ` class="${cls}"` : ""} aria-hidden="true"><use href="#${id}"/></svg>`;

  function compact(n) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    if (n >= 1e9) return (n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace(/\.0$/, "") + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
    if (n >= 1e4) return (n / 1e3).toFixed(0) + "K";
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return String(n);
  }
  const full = (n) => (n === null || n === undefined || isNaN(n) ? "—" : n.toLocaleString("en-US"));

  /* One decimal at every size: 22.8M, 142.2K. Used for the headline stats. */
  function short(n) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return String(n);
  }

  /* "22.8M" → "22M+": a floor that stays true while the live number grows. */
  function plus(n) {
    if (!n) return "0";
    const mag = n >= 1e6 ? 1e6 : n >= 1e3 ? 1e3 : 1;
    const unit = mag === 1e6 ? "M" : mag === 1e3 ? "K" : "";
    return Math.floor(n / mag) + unit + "+";
  }

  /* {games}, {visits}, {years}, {scripting} and {experience} in any config
     text are filled from real data and the identity block. */
  function fill(text, vars) {
    return String(text == null ? "" : text).replace(/\{(\w+)\}/g, (m, k) =>
      vars && vars[k] != null ? vars[k] : m);
  }

  /* Anything wrapped in *asterisks* gets the accent colour. */
  const emphasise = (text) => esc(text).replace(/\*(.+?)\*/g, "<em>$1</em>");

  function tokens(config, totals) {
    return {
      games: (config.games || []).length,
      visits: totals && totals.visits ? plus(totals.visits) : "",
      years: config.identity.yearsExperience,
      scripting: config.identity.yearsScripting,
      experience: config.identity.experience || "",
    };
  }

  /* ---- About ----------------------------------------------------------- */

  const bio = (paras, vars) => paras.map((p) => `<p>${esc(fill(p, vars))}</p>`).join("");

  const facts = (items, vars) => (items || []).map((f) => `
      <div class="fact">
        <dt>${esc(fill(f.label, vars))}</dt>
        <dd>${esc(fill(f.value, vars))}</dd>
      </div>`).join("");

  /* ---- What I do: one window per service -------------------------------- */

  const services = (items) => (items || []).map((s, i) => `
      <article class="win win--${i % 2 ? "blue" : "green"}" data-pop style="--d:${i}">
        <header class="win__bar"><h3 class="win__title">${icon(s.icon || "ic-code")}<span>${esc(s.title)}</span></h3></header>
        <div class="win__body">
          <p class="win__lead">${esc(s.text)}</p>
          <ul class="ticks">${(s.items || []).map((it) => `<li>${icon("ic-check")}<span>${esc(it)}</span></li>`).join("")}</ul>
          ${s.tools && s.tools.length ? `<ul class="slots" aria-label="Tools">${s.tools.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
        </div>
      </article>`).join("");

  const process = (steps) => steps.map((s) => `
      <li class="quest">
        <span class="quest__box">${icon("ic-check")}</span>
        <div><h4>${esc(s.title)}</h4><p>${esc(s.text)}</p></div>
      </li>`).join("");

  /* ---- Games ----------------------------------------------------------- */

  /* Thumbnails saved by the prerender into assets/thumbs/ are served from this
     site, so they load even when Roblox's image CDN is slow or blocked. */
  const local = (id) => {
    const snap = root.SNAPSHOT;
    return snap && snap.thumbs && snap.thumbs[id] ? snap.thumbs[id] : null;
  };

  function gameRows(config, liveGames) {
    const byId = {};
    (liveGames || []).forEach((g) => (byId[g.universeId] = g));
    return (config.games || []).map((cfg, i) => {
      const l = byId[cfg.universeId] || {};
      const fb = cfg.fallback || {};
      const placeId = l.rootPlaceId || cfg.placeId || null;
      return {
        id: cfg.universeId,
        name: l.name || fb.name || "Game " + (i + 1),
        visits: l.visits != null ? l.visits : fb.visits,
        playing: cfg.closed ? null : (l.playing != null ? l.playing : fb.playing),
        favorites: l.favorites != null ? l.favorites : fb.favorites,
        thumb: local(cfg.universeId) || l.thumb || cfg.thumb || null,
        role: cfg.role || "",
        contribution: cfg.contribution || "",
        closed: Boolean(cfg.closed),
        pin: cfg.pin || 0,
        url: placeId && !cfg.closed ? "https://www.roblox.com/games/" + placeId : null,
      };
    });
  }

  /* Order: pinned games first (pin 1, 2, ...), then games with players online
     (most players on top), then the rest by visits, closed games at the end. */
  function sortRows(rows) {
    const rank = (g) => (g.pin ? g.pin : Infinity);
    return rows.slice().sort((a, b) =>
      (rank(a) === rank(b) ? 0 : rank(a) < rank(b) ? -1 : 1) ||
      (a.closed - b.closed) ||
      ((b.playing || 0) - (a.playing || 0)) ||
      ((b.visits || 0) - (a.visits || 0)));
  }

  const thumb = (g, eager) => g.thumb
    ? `<img src="${esc(g.thumb)}" alt="${esc(g.name)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} width="768" height="432" data-thumb="${g.id}">`
    : `<span class="thumb-fallback">${icon("ic-cube")}</span>`;

  const ccu = (g) => g.closed
    ? `<span class="tag tag--off">Closed</span>`
    : g.playing != null
      ? `<span class="tag tag--live" data-ccu="${g.id}"${g.playing > 0 ? "" : " hidden"}>${compact(g.playing)} playing</span>`
      : "";

  /* A card is one link to the game when it has one, so the whole tile is the
     click target and there is never a link inside a link. */
  const wrapLink = (g, cls, attrs, inner) => g.url
    ? `<a class="${cls}" href="${esc(g.url)}" target="_blank" rel="noopener noreferrer" ${attrs}>${inner}</a>`
    : `<div class="${cls}" ${attrs}>${inner}</div>`;

  const cardBody = (g) => `
        <span class="level__body">
          <span class="level__name">${esc(g.name.trim())}</span>
          ${g.contribution ? `<span class="level__does">${esc(g.contribution)}</span>` : ""}
          <span class="level__meta"><span>${esc(g.role)}</span><span data-visits="${g.id}">${compact(g.visits)} visits</span></span>
        </span>`;

  /* Level select: five featured games, then the grid. */
  const featuredCard = (g, i) => wrapLink(g, `level${i === 0 ? " level--lead" : ""}`,
    `data-pop data-tilt style="--d:${i}"`, `
        <span class="level__media">${thumb(g)}${ccu(g)}</span>${cardBody(g)}`);
  const gameCard = (g, i) => wrapLink(g, "level level--small", `style="--d:${i % 4}"`, `
        <span class="level__media">${thumb(g)}${ccu(g)}</span>${cardBody(g)}`);

  /* ---- Clips and screenshots -------------------------------------------- */

  const mediaTile = (m, i) => {
    const visual = m.type === "video"
      ? `<video ${m.poster ? `poster="${esc(m.poster)}"` : ""} ${m.preview ? `data-preview="${esc(m.preview)}"` : `src="${esc(m.src)}#t=0.5"`} preload="none" muted loop playsinline aria-hidden="true" tabindex="-1"></video>`
      : `<img src="${esc(m.type === "youtube" ? `https://img.youtube.com/vi/${m.src}/hqdefault.jpg` : m.src)}" alt="" loading="lazy">`;
    return `
      <button class="shot shot--clip" data-media="${i}" data-pop style="--d:${i}" aria-label="Play ${esc(m.title || "clip")} with sound">
        <span class="shot__media" style="aspect-ratio:16/9">${visual}<span class="shot__play">${icon("ic-play")}</span></span>
        <span class="shot__body"><span class="shot__title">${esc(m.title || "Untitled")}</span>${m.caption ? `<span class="shot__caption">${esc(m.caption)}</span>` : ""}</span>
      </button>`;
  };
  const media = (items) => (items || []).map(mediaTile).join("");

  const shot = (s, i, key) => `
      <button class="shot${s.size ? " shot--" + esc(s.size) : ""}" data-${key}="${i}" data-pop style="--d:${i % 2}" aria-label="View ${esc(s.title)}">
        <span class="shot__media"${s.ratio ? ` style="aspect-ratio:${esc(s.ratio)}"` : ""}><img src="${esc(s.src)}" alt="${esc(s.title)}" loading="lazy" width="1280" height="720"></span>
        <span class="shot__body"><span class="shot__title">${esc(s.title)}</span>${s.caption ? `<span class="shot__caption">${esc(s.caption)}</span>` : ""}</span>
      </button>`;
  const gallery = (items) => (items || []).map((s, i) => shot(s, i, "gallery")).join("");
  const uiShots = (ui) => ((ui && ui.shots) || []).map((s, i) => shot(s, i, "ui")).join("");

  /* The showreel: app.js moves the camera, this is the set it moves over. */
  const reel = (ui) => {
    const r = (ui && ui.reel) || [];
    if (!r.length) return "";
    return `
      <div class="reel__screen" id="reel-screen">
        ${r.map((f, i) => `<img class="reel__img${i === 0 ? " is-on" : ""}" src="${esc(f.src)}" alt="${esc(f.name)}" loading="lazy" data-reel="${i}">`).join("")}
        <p class="reel__say" id="reel-say">${esc(r[0].shots[0].say)}</p>
      </div>
      <div class="reel__deck">
        <button class="btn btn--square btn--yellow" id="reel-toggle" aria-label="Pause the showreel">${icon("ic-pause")}</button>
        <div class="reel__tabs">${r.map((f, i) => `<button class="reel__tab" data-reel-tab="${i}" aria-pressed="${i === 0}"><span>${esc(f.name)}</span><i></i></button>`).join("")}</div>
      </div>`;
  };

  /* An X post with a video. app.js swaps it for X's player when the section
     comes into view; without that it stays a plain link to the post. */
  const tweet = (ui) => {
    if (!ui || !ui.tweet) return "";
    const url = `https://x.com/${encodeURIComponent(ui.tweetUser || "i")}/status/${encodeURIComponent(ui.tweet)}`;
    return `
      <blockquote class="twitter-tweet" data-dnt="true" data-align="center" data-conversation="none">
        <a class="btn btn--white" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon("ic-play")}<span>Watch the UI clip on X</span></a>
      </blockquote>`;
  };

  /* ---- Contact --------------------------------------------------------- */

  function channelItems(c) {
    const items = [];
    if (c.discord) items.push({
      icon: "ic-discord", label: "Discord", value: c.discord,
      hint: "Click to copy", action: "copy",
    });
    if (c.discordServer) items.push({
      icon: "ic-discord", label: "Server", value: "Join my server",
      hint: c.discordServer.replace(/^https?:\/\//, ""), href: c.discordServer,
    });
    if (c.x) items.push({
      icon: "ic-x", label: "X / Twitter", value: "@" + c.x,
      hint: "DMs open", href: "https://x.com/" + encodeURIComponent(c.x),
    });
    if (c.talentHub) items.push({
      icon: "ic-user", label: "Talent Hub", value: c.talentHub.label,
      hint: "Hire me on Roblox", href: c.talentHub.url,
    });
    if (c.roblox) items.push({
      icon: "ic-cube", label: "Roblox", value: c.roblox.label,
      hint: "My Roblox profile", href: c.roblox.url,
    });
    if (c.email) items.push({
      icon: "ic-envelope", label: "Email", value: c.email,
      hint: "For longer briefs", href: "mailto:" + c.email,
    });
    return items;
  }

  const channels = (items) => items.map((it, i) => {
    const cls = `btn channel ${i === 0 ? "btn--blurple channel--main" : "btn--white"}`;
    const inner = `${icon(it.icon)}<span class="channel__text"><small>${esc(it.action === "copy" ? "Copy my " + it.label : it.label)}</small><b>${esc(it.value)}</b></span>`;
    return it.href
      ? `<a class="${cls}" href="${esc(it.href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`
      : `<button class="${cls}" data-copy="${esc(it.value)}">${inner}</button>`;
  }).join("");

  const pricing = (tiers) => (tiers || []).map((t) => `
      <div class="offer">
        <div class="offer__main">
          <h3 class="offer__name">${esc(t.name)}</h3>
          <p class="offer__price">${esc(t.price)}<small>${esc(t.per || "")}</small></p>
          <p class="offer__text">${esc(t.text)}</p>
        </div>
        ${t.includes ? `<ul class="ticks">${t.includes.map((it) => `<li>${icon("ic-check")}<span>${esc(it)}</span></li>`).join("")}</ul>` : ""}
      </div>`).join("");

  root.Render = {
    esc, icon, compact, full, short, plus, fill, emphasise, tokens,
    bio, facts, services, process, gameRows, sortRows, featuredCard, gameCard,
    media, gallery, uiShots, reel, tweet, channelItems, channels, pricing,
  };
})(typeof window !== "undefined" ? window : globalThis);
