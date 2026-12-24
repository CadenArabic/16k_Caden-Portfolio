# 16k_Caden: Roblox Scripter & UI Designer portfolio

A portfolio you run through. Behind the page is a 3D Roblox-style course: as you
scroll, a character runs and jumps from island to island, one island per
section, collecting coins while the day goes from morning to night. On top of it
sit the panels: services, every game, the UI work, clips, about and contact.
Visit and player counts are pulled live from Roblox.

Plain HTML, CSS and JavaScript, no build step and no npm install. The 3D uses
[three.js](https://threejs.org) (MIT), saved in `assets/vendor/`. One optional
Node script (`tools/prerender.mjs`) bakes the content into `index.html`.

---

## Run it

Double-clicking `index.html` mostly works, but live stats need a real origin.
Serve the folder instead:

```bash
python -m http.server 4321
```

Then open <http://localhost:4321>.

---

## Everything you edit is in one file

`assets/js/config.js`. Nothing else needs touching. Its sections:

| Section | What it controls |
|---|---|
| `identity` | Your name, role, headline, meta description, availability, years of experience and the experience line |
| `contact` | Discord, X, Talent Hub, Roblox profile, optional email — feeds every CTA on the site |
| `pricing` | The monthly plan ($500 – $1,500) and what it includes |
| `music` | The background track: file, loop length and volume |
| `services` | The two "What I do" cards: a line, a checklist and the tools you use |
| `about` | Bio paragraphs, the three quick facts, your 3-step process |
| `games` | Universe IDs, place IDs, your role and what you built on each |
| `ui` | The UI section: the showreel (`reel`), your UI screenshots (in `assets/ui/`) and the X post whose video plays under them |
| `gallery` | Screenshots in the Showcase |
| `media` | Video clips in the Showcase |
| `api` | Refresh rate and cache. You shouldn't need to change it. |

**After every edit, run the prerender** (next section) so the page source matches.

### The headline

Whatever you wrap in `*asterisks*` turns yellow:

```js
headline: "I script Roblox games and *design their UI.*",
```

`{games}`, `{visits}` and `{experience}` in the headline, subline, description
or bio are filled in for you: the number of games, their combined visits
("22M+"), and the experience line ("Eight years making games, five of them
scripting."). The stats row shows `yearsExperience` (8) with `yearsScripting`
(5) in its label, so keep those in step with the line.

---

## Music

`assets/audio/theme.mp3` is an original 80-second loop made by
`tools/make-music.py`, so there is nothing to license. Browsers don't allow sound
before the first click or key press, so it starts then. The speaker button turns
it off and the site remembers that. It gets quieter while a clip plays and stops
when the tab is hidden.

To use your own track, replace the file and set its length in `config.js`:

```js
music: { src: "assets/audio/theme.mp3", loopSeconds: 80, volume: 0.3 },
```

Take `music` out to have no music.

---

## The 3D world

`assets/js/world.js`. Islands, props and colours are plain lists near the top of
each numbered block (`// 1. Services`, `// 2. Games`, ...). The billboards use
your top three game thumbnails and the UI island uses your UI screenshots, so
both follow `config.js` by themselves.

- It draws fewer pixels by itself on slow devices.
- Visitors who ask for reduced motion get a still scene for each section.
- Without WebGL the page keeps a sky-coloured background and everything else works.

---

## The UI showreel

`ui.reel` in `config.js`. Each film is one screenshot and a list of shots; `x`
and `y` are the point to look at (0 to 1 across and down), `zoom` how close, and
`say` the caption.

---

## Prerender (do this after editing config.js)

```bash
node tools/prerender.mjs
```

The site builds itself with JavaScript, so anything that reads the raw HTML —
portfolio raters like Rohire, search engines, Discord and X link previews — used
to see empty boxes. This script runs the same rendering code (`assets/js/render.js`)
in Node, pulls the current numbers from Roblox, and writes the finished markup
between the `<!--pre:name-->` markers in `index.html`. It also saves those
numbers to `assets/js/snapshot.js`, which the site shows instantly on a first
visit and falls back to if Roblox can't be reached. Commit both files.

If Roblox can't be reached from your machine, the script rebuilds the page from
the last saved snapshot instead of failing (force that with `--offline`). The
numbers and thumbnails stay as they were; everything you edited still updates.

---

## Games

Your games are in `config.js`, biggest first. Visits, CCU, favourites, the name
and the thumbnail are fetched live. You write `role` and `contribution` (one line
on what you built — this is the proof clients and raters look for):

```js
{ universeId: 10023401715, placeId: 121627323638824, role: "Scripter",
  contribution: "Bow combat, lucky block rolls, damage and luck upgrades, rebirths." },
```

`placeId` keeps the Play link working even when Roblox is unreachable.

Games are ordered by live players, then visits. To put a game first everywhere
(the top tiles and the billboards in the 3D world), give it `pin: 1`, `pin: 2` and so on. Right now
Scary Pizzeria is pinned first and Secret Obby second. A game
that went private gets `closed: true`: it keeps its visits but shows "Closed"
instead of a Play link.

The list holds every game from your groups with 10K+ visits or 1+ playing.

### Adding a new game

The Universe ID is in the game's URL on the Roblox site — the `universeId=`
parameter. Or open your game → **Configure** and read it from
`.../universes/configure?id=XXXXXXXXX`. The place ID is the number in the
normal game link (`roblox.com/games/<placeId>`). Then run the prerender.

---

## Videos and images

Your two X clips were downloaded into `assets/media/` (`clip-01.mp4`,
`clip-02.mp4`) rather than hotlinked. Twitter's `video.twimg.com` URLs expire and
get rate-limited, so self-hosting means they keep working. Give them real titles
in `config.js` when you get a chance.

To add more, drop files in `assets/media/` and list them:

```js
media: [
  { type: "video",   src: "assets/media/clip-01.mp4", title: "Combat demo",
    preview: "assets/media/preview-01.mp4", poster: "assets/media/poster-01.webp" },
  { type: "image",   src: "assets/media/tycoon-ui.png", title: "Tycoon UI" },
  { type: "youtube", src: "dQw4w9WgXcQ", title: "Full walkthrough" },
],
```

`preview` is a short silent version that loops on the card (optional).

For YouTube use the **video ID only**, not the full URL. An mp4 without a
`poster` shows a frame from half a second in as its thumbnail. See
[assets/media/README.md](assets/media/README.md) for sizing guidance.

---

## Deploying

Any static host works — there's no server code.

**GitHub Pages**
```bash
git init && git add . && git commit -m "Portfolio"
```
Push to a repo, then Settings → Pages → deploy from `main` / root.

**Netlify or Cloudflare Pages** — drag the folder onto their dashboard. Done.

---

## How the live stats work

Roblox's API doesn't send CORS headers, so a browser can't call it directly from
your domain. Requests go through `roproxy.com`, a public read-only mirror of the
Roblox API. No API key, no login, only public game data.

The order of attempts is:

1. `games.roproxy.com` — the mirror
2. `games.roblox.com` — direct, in case you're hosting somewhere it's allowed
3. `localStorage` cache — the last successful reading
4. The `fallback` numbers in your config

The numbers never show a broken state; they degrade through those four steps and
the pill under the stats row says which one is in use.

If roproxy ever goes down, swap the host in `config.js` → `api.hosts`.

---

## Keyboard and accessibility

- Every section is deep-linkable: `yoursite.com/#services`, `#games`, `#ui`, `#showcase`, `#media` (the clips), `#about`, `#contact`
- A skip link, a nav that highlights the section you're reading, real headings
- Focus rings on everything, `Esc` closes the media viewer and the phone menu
- `prefers-reduced-motion` turns off all animation
- Touch targets grow to 44px on touch devices

---

## Device sizes

Checked at 1440×900, 1024×768 and 390×844 with no sideways scrolling. The top 5
games sit in a bento grid (one large tile, four small); the rest are in a grid
that shows 8 until "Show all" is pressed. On phones the bento becomes one column
and the grid two.

---

## Layout

```
index.html                 markup + inline SVG icon sprite (+ prerendered content)
assets/css/styles.css      design tokens, layout, animation
assets/js/config.js        ← the only file you edit
assets/js/render.js        markup for services, bio, games, showcase, pricing, contact (browser + Node)
assets/js/snapshot.js      last numbers saved by the prerender
assets/js/roblox.js        live stats fetching, caching, fallbacks
assets/js/world.js         the 3D course behind the page
assets/js/audio.js         music and sound effects
assets/js/app.js           page wiring, nav, live stats, showreel, lightbox
assets/media/              your images and videos
assets/audio/              the music loop
assets/fonts/              Lilita One and Rubik (both OFL)
assets/vendor/             three.js
assets/og.jpg              the picture shown when the link is shared
tools/make-music.py        makes the music loop
tools/prerender.mjs        bakes content into index.html (node tools/prerender.mjs)
```
