/* Builds every page from content/site.mjs and content/games.mjs.
   node tools/build.mjs            live Roblox numbers, falls back to the saved ones
   node tools/build.mjs --offline  saved numbers only */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { me, services, reel, projects, hire, uiGroups, devices, shots } from "../content/site.mjs";
import { games as list } from "../content/games.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (p) => path.join(root, p);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nice = (n) => n.replace(/\[[^\]]*\]/g, "").replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/!(?=\s*$)/, "!").replace(/\s+/g, " ").trim();
const short = (n) => n >= 1e6 ? (Math.floor(n / 1e5) / 10) + "M" : n >= 1e3 ? Math.floor(n / 1e3) + "K" : String(n);
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* ---- Roblox numbers ---- */
const saveFile = at("content/stats.json");
let stats = fs.existsSync(saveFile) ? JSON.parse(fs.readFileSync(saveFile, "utf8")) : {};
if (!process.argv.includes("--offline")) {
  try {
    const res = await fetch(`https://games.roproxy.com/v1/games?universeIds=${list.map((g) => g.id).join(",")}`, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error("HTTP " + res.status);
    for (const g of (await res.json()).data) if (g.id > 0) stats[g.id] = { name: g.name, visits: g.visits, playing: g.playing };
    fs.writeFileSync(saveFile, JSON.stringify(stats, null, 1));
  } catch (e) { console.warn("Roblox not reachable, using saved numbers:", e.message); }
}
const missing = list.filter((g) => !stats[g.id]);
if (missing.length) throw new Error("No saved numbers for: " + missing.map((g) => g.id).join(", "));
const games = list.map((g) => ({ ...g, ...stats[g.id], name: nice(stats[g.id].name) })).sort((a, b) => a.closed - b.closed || b.visits - a.visits);
const total = games.reduce((n, g) => n + g.visits, 0);
const fill = (s) => s.replaceAll("{games}", games.length).replaceAll("{visits}", (Math.floor(total / 1e5) / 10) + "M");

/* ---- pieces ---- */
/* rough width of a title, so the CSS can fill the line without overflowing */
const wide = (t) => [...t].reduce((n, c) => n + (c === " " ? 0.5 : /[ilj!.,']/.test(c) ? 0.55 : /[A-Z]/.test(c) ? 1.4 : /[mw]/.test(c) ? 1.35 : 1), 0).toFixed(1);
const trackName = Object.fromEntries(services.map((s) => [s.key, s.name]));
const size = (() => { const c = {}; return (f) => c[f] ||= webpSize(at(`assets/img/${f}.webp`)); })();
function webpSize(file) {
  const b = fs.readFileSync(file), t = b.toString("latin1", 12, 16);
  if (t === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}
const img = (f, alt, sizes = "100vw", extra = 'loading="lazy"') => {
  const [w, h] = size(f), s = fs.existsSync(at(`assets/img/${f}-s.webp`));
  return `<img src="/assets/img/${f}.webp"${s ? ` srcset="/assets/img/${f}-s.webp ${Math.min(900, w)}w, /assets/img/${f}.webp ${w}w" sizes="${sizes}"` : ""} width="${w}" height="${h}" alt="${esc(alt)}" ${extra} decoding="async">`;
};
const lanes = (on) => `<ul class="lanes" aria-label="What I did">${services.map((s) => `<li class="${on.includes(s.key) ? "on" : "off"}"><span>${s.name}</span>${on.includes(s.key) ? "" : '<span class="sr">: not on this one</span>'}<i></i></li>`).join("")}</ul>`;
const icon = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.500z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 4.500h4v15h-4zM13.500 4.500h4v15h-4z"/></svg>',
  full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5v2H6v3zM15 4h5v5h-2V6h-3zM4 15h2v3h3v2H4zM18 15h2v5h-5v-2h3z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.200 5.200 20 12l-6.800 6.800-1.500-1.500 4.200-4.200H4v-2.200h11.900l-4.200-4.200z"/></svg>',
};
const loopOf = (p, cls = "") => p.trailer
  ? `<video class="loop ${cls}" muted loop playsinline preload="none" poster="/assets/img/poster-${p.trailer.file}.webp" data-src="/assets/video/loop-${p.trailer.file}.mp4" aria-label="Short clip from ${esc(p.name)}"></video>`
  : img(shots[p.slug].hero, `${p.name} key screen`, "(max-width:800px) 100vw, 62vw", `loading="lazy" class="loop ${cls}"`);
const player = (p, eager) => {
  const t = p.trailer;
  return `<div class="player" data-player data-file="${t.file}" data-length="${t.length}">
  <div class="screen"><video playsinline preload="none" poster="/assets/img/poster-${t.file}.webp" aria-label="${esc(p.name)} video"></video>
    <button class="bigplay" type="button" aria-label="Play the ${esc(p.name)} video">${icon.play}<span>Play, ${clock(t.length)}</span></button></div>
  <div class="ctrl"><button class="pp" type="button" aria-label="Play or pause"><span class="ip">${icon.play}</span><span class="iq">${icon.pause}</span></button>
    <output class="tc">0:00</output>
    <div class="cut" role="slider" tabindex="0" aria-label="Position in the video" aria-valuemin="0" aria-valuemax="${Math.floor(t.length)}" aria-valuenow="0" aria-valuetext="${esc(t.scenes[0][1])}">${t.scenes.map(([s, n], i) => { const e = (t.scenes[i + 1] || [t.length])[0]; return `<span class="seg" data-t="${s}" style="--a:${(s / t.length * 100).toFixed(3)}%;--b:${((e - s) / t.length * 100).toFixed(3)}%"><b>${esc(n)}</b></span>`; }).join("")}<i class="head"></i></div>
    <button class="fs" type="button" aria-label="Full screen">${icon.full}</button></div>
</div>`;
};

/* ---- shell ---- */
const nav = [["/work/", "Work"], ["/trailers/", "Trailers"], ["/ui/", "UI"], ["/games/", "Games"], ["/hire/", "Hire"]];
const page = ({ url, title, desc, body, cls = "", image = "/assets/og.jpg" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${me.url}${url}">
<meta property="og:type" content="website"><meta property="og:url" content="${me.url}${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${me.url}${image}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0b0c">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css">
<script>document.documentElement.classList.add("js")</script>
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Person", name: "Caden", alternateName: me.name, jobTitle: me.title, url: me.url, sameAs: [me.x.url, me.talent.url, me.roblox.url] })}</script>
</head>
<body>
<a class="skip" href="#page">Skip to content</a>
<header class="bar">
  <a class="mark" href="/">${me.name}</a>
  <nav aria-label="Main">${nav.map(([h, n]) => `<a href="${h}"${url.startsWith(h) ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>
  <button class="snd" type="button" aria-pressed="false" aria-label="Background music"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sndt">Music off</span></button>
</header>
<main id="page" class="${cls}" tabindex="-1">
${body}
</main>
<footer class="foot">
  <div class="wrap">
    <h2>Got a game that needs work?</h2>
    <p>Add me on Discord and tell me what you need. ${esc(hire.note)}</p>
    <button class="copy" type="button" data-copy="${me.discord}"><span class="copyname">${me.discord}</span><span class="copyhint" aria-live="polite">Copy Discord name</span></button>
    <div class="ends"><p class="links"><a href="${me.x.url}" rel="me noopener" target="_blank">${me.x.label} on X</a><a href="${me.talent.url}" rel="me noopener" target="_blank">${me.talent.label}</a><a href="${me.roblox.url}" rel="me noopener" target="_blank">${me.roblox.label}</a></p>
    <p class="credit">Music: "Luxury Life" by Kulakovka</p></div>
  </div>
</footer>
<div class="wipe" aria-hidden="true"><i></i><i></i><i></i></div>
<script src="/assets/vendor/gsap.min.js" defer></script>
<script src="/assets/vendor/ScrollTrigger.min.js" defer></script>
<script src="/assets/vendor/SplitText.min.js" defer></script>
<script src="/assets/vendor/lenis.min.js" defer></script>
<script src="/assets/js/site.js" defer></script>
</body>
</html>
`;

/* ---- home ---- */
const clip = 100 / reel.length;
const home = `
<section class="hero" data-reel>
  <div class="view"><video class="reel" muted loop playsinline preload="metadata" poster="/assets/img/reel-poster.webp" aria-label="Reel of recent work"></video><div class="shade"></div>
    <div class="say"><h1>${esc(me.headline)}</h1><p>${esc(fill(me.intro))}</p><p class="acts"><a class="btn solid" href="/hire/">Hire me</a><a class="btn" href="/work/">See the work</a></p></div>
  </div>
  <div class="edit">
    <div class="now"><button class="rp" type="button" aria-label="Pause or play the reel"><span class="ip">${icon.play}</span><span class="iq">${icon.pause}</span></button><output class="rtc">00:00</output><a class="nowt" href="${reel[0].to}"><b>${esc(reel[0].name)}</b> <span>${esc(reel[0].what)}</span></a></div>
    <div class="tl"><div class="names" aria-hidden="true">${services.map((s) => `<span>${s.name}</span>`).join("")}</div>
      <div class="lanesbox">${reel.map((c, i) => `<button type="button" class="clip ${c.track}" data-i="${i}" data-to="${c.to}" data-name="${esc(c.name)}" data-what="${esc(c.what)}" style="--x:${i * clip}%;--w:${clip}%" aria-label="Jump to ${esc(c.name)}: ${esc(c.what)} (${trackName[c.track]})"><span>${esc(c.name)}</span></button>`).join("")}<i class="ph" aria-hidden="true"></i></div></div>
  </div>
</section>
<section class="scenes" aria-label="Latest projects">
${projects.slice(0, 5).map((p, i) => `<article class="scene${i % 2 ? " flip" : ""}" style="--world:${p.world};--ink:${p.ink};--pop:${p.pop};--n:${wide(p.name)}">
  <div class="in"><h2><a href="/work/${p.slug}/">${esc(p.name)}</a></h2>
  <a class="media" href="/work/${p.slug}/" tabindex="-1" aria-hidden="true">${loopOf(p)}</a>
  <div class="txt"><p class="lead">${esc(p.line)}</p>${lanes(p.tracks)}<p><a class="btn" href="/work/${p.slug}/">Open project ${icon.arrow}</a></p></div></div>
</article>`).join("\n")}
</section>
<section class="wall">
  <div class="wrap"><h2><span data-count="${games.length}">${games.length}</span> games on Roblox. <span data-live="visits">${total.toLocaleString("en-US")}</span> visits.</h2><p><a class="btn dark" href="/games/">See every game ${icon.arrow}</a></p></div>
  <div class="rows" aria-hidden="true">${[0, 1, 2].map((r) => `<div class="row">${games.filter((_, i) => i % 3 === r).map((g) => `<img src="/assets/thumbs/${g.id}.webp" width="576" height="324" alt="" loading="lazy" decoding="async">`).join("")}</div>`).join("")}</div>
</section>
<section class="serv"><div class="wrap"><h2>Three jobs, one person</h2></div>
${services.map((s, i) => `<div class="job ${s.key}" style="--i:${i}"><div class="blk"><h3>${s.name}</h3></div><div class="jt"><p class="lead">${esc(s.lead)}</p><ul>${s.items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul><p><a class="btn dark" href="${s.link}">${s.linkText} ${icon.arrow}</a></p></div></div>`).join("\n")}
</section>`;

/* ---- work ---- */
const work = `
<section class="top"><div class="wrap"><h1>Work</h1><p class="lead">The latest games, cutscenes and promos I've built.</p></div></section>
<section class="index">${projects.map((p) => `<a class="item" href="/work/${p.slug}/" style="--world:${p.world};--ink:${p.ink}"><span class="iname">${esc(p.name)}</span><span class="iinfo"><span>${p.status}</span><span>${p.tracks.map((t) => trackName[t]).join(", ")}</span></span><span class="ishot">${loopOf(p)}</span></a>`).join("\n")}</section>`;

const projectPage = (p, i) => {
  const s = shots[p.slug] || {}, next = projects[(i + 1) % projects.length], live = p.universe && stats[p.universe];
  return `
<div class="proj" style="--world:${p.world};--ink:${p.ink};--pop:${p.pop};--n:${wide(p.name)}">
<section class="phead"><div class="wrap"><h1>${esc(p.name)}</h1><div class="pmeta"><p class="lead">${esc(p.line)}</p>${lanes(p.tracks)}</div></div></section>
<section class="pmain"><div class="wrap">${p.trailer ? player(p) : `<div class="still">${img(s.hero, `${p.name} key screen`, "92vw", "")}</div>`}</div></section>
<section class="facts"><div class="wrap"><dl>${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}<div><dt>Status</dt><dd>${live ? `${p.status}, <span data-game="${p.universe}">${live.visits.toLocaleString("en-US")}</span> visits` : p.status}</dd></div></dl>${p.place ? `<p><a class="btn solid" href="https://www.roblox.com/games/${p.place}" target="_blank" rel="noopener">Play it on Roblox ${icon.arrow}</a></p>` : ""}</div></section>
</div>
${services.filter((x) => p.parts[x.key]).map((x) => `<section class="part ${x.key}"><div class="wrap"><div class="ptxt"><h2>${x.name}</h2><ul>${p.parts[x.key].map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>${(s[x.key] || []).length ? `<div class="pics n${s[x.key].length}">${s[x.key].map((f, k) => `<button type="button" class="pic" data-full="/assets/img/${f}.webp" aria-label="Open picture ${k + 1} of ${esc(p.name)}, ${x.name}">${img(f, `${p.name}, ${x.name}, picture ${k + 1}`, "(max-width:800px) 92vw, 46vw")}</button>`).join("")}</div>` : ""}</div></section>`).join("\n")}
<a class="next" href="/work/${next.slug}/" style="--world:${next.world};--ink:${next.ink};--n:${wide(next.name)}"><span>Next project</span><b>${esc(next.name)}</b></a>`;
};

/* ---- trailers ---- */
const films = projects.filter((p) => p.trailer);
const trailers = `
<section class="top"><div class="wrap"><h1>Trailers</h1><p class="lead">Game trailers, promos and in-game cutscenes. Turn the sound up, then jump between scenes on the strip.</p></div></section>
<section class="theatre">${films.map((p) => `<article class="film" id="${p.slug}"><div class="wrap">${player(p)}<div class="ftxt"><h2>${esc(p.name)}</h2><p>${esc(p.parts.trailer[0])}</p><p><a class="btn" href="/work/${p.slug}/">About this project ${icon.arrow}</a></p></div></div></article>`).join("\n")}</section>
<section class="ask"><div class="wrap"><h2>Need one for your game?</h2><p class="lead">${esc(hire.prices[1].text)}</p><p><a class="btn dark" href="/hire/">Ask for a trailer ${icon.arrow}</a></p></div></section>`;

/* ---- ui ---- */
const ui = `
<section class="top"><div class="wrap"><h1>UI</h1><p class="lead">HUDs, shops, menus and reward screens, drawn in Photoshop and built in Studio. Click any screen to see it full size.</p></div></section>
<section class="device" data-device="pc"><div class="wrap"><div class="dtxt"><h2>${esc(devices.title)}</h2><p>${esc(devices.text)}</p><div class="sw" role="group" aria-label="Device"><button type="button" data-set="pc" aria-pressed="true">PC</button><button type="button" data-set="phone" aria-pressed="false">Phone</button></div></div>
<div class="stage"><div class="dev">${img(devices.pc, "Match setup screen on a PC", "(max-width:800px) 92vw, 60vw", 'class="dpc" loading="eager"')}${img(devices.phone, "Match setup screen on a phone", "(max-width:800px) 92vw, 60vw", 'class="dph" ')}</div></div></div></section>
${uiGroups.map((g) => `<section class="uig" style="--world:${g.world};--ink:${g.ink}"><div class="wrap"><div class="uih"><h2>${esc(g.name)}</h2>${g.to ? `<a class="btn" href="${g.to}">Open project ${icon.arrow}</a>` : ""}</div><div class="shots c${g.shots.length}">${g.shots.map(([f, t, d]) => `<figure><button type="button" class="pic" data-full="/assets/img/${f}.webp" aria-label="Open ${esc(t)} full size">${img(f, `${g.name}: ${t}`, "(max-width:800px) 92vw, 60vw")}</button><figcaption><b>${esc(t)}</b> ${esc(d)}</figcaption></figure>`).join("")}</div></div></section>`).join("\n")}`;

/* ---- games ---- */
const gamesPage = `
<section class="top"><div class="wrap"><h1>Games</h1><p class="lead">${games.length} Roblox games I scripted, with <span data-live="visits">${total.toLocaleString("en-US")}</span> visits between them. Numbers come straight from Roblox.</p>
<div class="sort" role="group" aria-label="Sort the games"><button type="button" data-sort="visits" aria-pressed="true">Most visits</button><button type="button" data-sort="playing" aria-pressed="false">Playing now</button><button type="button" data-sort="name" aria-pressed="false">A to Z</button><button type="button" data-only="ui" aria-pressed="false">Scripting and UI only</button></div></div></section>
<section class="list"><ul class="wrap">${games.map((g) => `<li data-id="${g.id}" data-visits="${g.visits}" data-playing="${g.playing}" data-name="${esc(g.name)}" data-ui="${g.ui ? 1 : 0}"><img src="/assets/thumbs/${g.id}.webp" width="576" height="324" alt="" loading="lazy" decoding="async"><div class="gt"><h2>${g.closed ? esc(g.name) : `<a href="https://www.roblox.com/games/${g.place}" target="_blank" rel="noopener">${esc(g.name)}</a>`}</h2><p>${esc(g.did)}</p></div><p class="gr">${g.ui ? "Scripting and UI" : "Scripting"}</p><p class="gv"><b data-game="${g.id}" data-short>${short(g.visits)}</b> visits<span class="gp">${g.closed ? "Closed" : g.playing ? `${g.playing} playing` : ""}</span></p></li>`).join("\n")}</ul></section>`;

/* ---- hire ---- */
const hirePage = `
<section class="top"><div class="wrap"><h1>Hire me</h1><p class="lead">${me.available ? "I'm open for work right now." : "I'm fully booked right now, but you can still ask."} Scripting, UI, trailers, or all three for one game.</p></div></section>
<section class="prices"><div class="wrap">${hire.prices.map((p) => `<div class="price ${p.track}"><h2>${esc(p.name)}</h2><p class="num">${esc(p.price)} <span>${esc(p.per)}</span></p><p>${esc(p.text)}</p></div>`).join("")}</div></section>
<section class="brief"><div class="wrap"><div><h2>Write me a message</h2><p>Fill this in and I'll know what you need straight away. Nothing is sent from here: copy it, then paste it to <b>${me.discord}</b> on Discord.</p></div>
<form class="bf" onsubmit="return false"><fieldset><legend>I need</legend>${services.map((s) => `<label class="tick ${s.key}"><input type="checkbox" name="need" id="need-${s.key}" value="${s.name}"><span>${s.name}</span></label>`).join("")}</fieldset>
<label for="b-game">Your game (name or link)<input id="b-game" name="game" type="text" autocomplete="off"></label>
<label for="b-what">What should I make?<textarea id="b-what" name="what" rows="4"></textarea></label>
<label for="b-when">When do you need it?<input id="b-when" name="when" type="text" autocomplete="off"></label>
<p class="bfa"><button class="btn dark" type="button" data-brief>Copy the message</button><output aria-live="polite"></output></p><textarea class="byhand" rows="6" readonly hidden aria-label="Your message"></textarea></form></div></section>
<section class="steps"><div class="wrap"><h2>How it goes</h2><ol>${hire.steps.map(([a, b]) => `<li><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join("")}</ol></div></section>`;

/* ---- write ---- */
const out = [
  { url: "/", file: "index.html", title: `${me.name} | ${me.title}`, desc: fill(`Roblox scripting, UI design and trailers by Caden. {games} games, {visits} visits. Open for work.`), body: home, cls: "home" },
  { url: "/work/", title: `Work | ${me.name}`, desc: "Recent Roblox games, cutscenes and promos by Caden: Hospital Tower Defense, Build a Monster Army, Roller of Hell and more.", body: work, cls: "light" },
  { url: "/trailers/", title: `Trailers | ${me.name}`, desc: "Roblox game trailers, promos and in-game cutscenes made by Caden.", body: trailers, cls: "night" },
  { url: "/ui/", title: `UI design | ${me.name}`, desc: "Roblox UI by Caden: HUDs, shops, inventories, upgrade trees and reward screens.", body: ui, cls: "light" },
  { url: "/games/", title: `Games | ${me.name}`, desc: fill("{games} Roblox games scripted by Caden, with live visit counts."), body: gamesPage, cls: "light" },
  { url: "/hire/", title: `Hire | ${me.name}`, desc: "Hire Caden for Roblox scripting, UI design or a game trailer. Prices and how it works.", body: hirePage, cls: "light" },
  ...projects.map((p, i) => ({ url: `/work/${p.slug}/`, title: `${p.name} | ${me.name}`, desc: p.line, body: projectPage(p, i), cls: "light" })),
];
for (const p of out) { const f = at(p.file || p.url.slice(1) + "index.html"); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, page(p)); }
fs.writeFileSync(at("404.html"), page({ url: "/404", title: `Page not found | ${me.name}`, desc: "This page does not exist.", cls: "light", body: `<section class="top lost"><div class="wrap"><h1>That page isn't here</h1><p class="lead">The link may be old. The work moved to a new page.</p><p><a class="btn dark" href="/work/">See the work ${icon.arrow}</a></p></div></section>` }));
fs.writeFileSync(at("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${out.map((p) => `<url><loc>${me.url}${p.url}</loc></url>`).join("")}</urlset>\n`);
fs.writeFileSync(at("robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${me.url}/sitemap.xml\n`);
const thumbs = games.filter((g) => !fs.existsSync(at(`assets/thumbs/${g.id}.webp`)));
if (thumbs.length) console.warn("No thumbnail in assets/thumbs for:", thumbs.map((g) => g.id + " " + g.name).join(", "));
console.log(`Built ${out.length + 1} pages. ${games.length} games, ${total.toLocaleString("en-US")} visits.`);
