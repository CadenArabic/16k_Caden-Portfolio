/* ============================================================================
   CONFIG — This is the ONLY file you need to edit.
   Everything on the site reads from here. After editing, run
   `node tools/prerender.mjs` so the page source matches (see README).

   {games}, {visits} and {experience} in any text below are filled in for
   you: the number of games listed, their combined visits ("22M+"), and the
   experience line ("Eight years making games, five of them scripting.").
   ========================================================================= */

window.CONFIG = {

  /* ---------------------------------------------------------------------
     1. WHO YOU ARE
     ------------------------------------------------------------------ */
  identity: {
    name:      "16k_Caden",
    handle:    "@16k_Caden",
    role:      "Roblox Scripter & UI Designer",
    // Anything between *asterisks* gets the accent colour.
    headline:  "I script Roblox games and *design their UI.*",
    subline:   "{experience} The {games} games on this site have {visits} visits.",
    description: "Roblox scripter and UI designer for hire: Luau systems, data saving, shops, HUDs and menus. {experience} {games} games with {visits} visits. $500 to $1,500 a month.",
    available: true,
    availableText:   "Open for work",
    unavailableText: "Booked",
    location:  "GMT+1, remote",
    // The stats row shows yearsExperience; {experience} in any text prints
    // the line below. Keep the two in step.
    yearsExperience: 8,
    yearsScripting:  5,
    experience:      "Eight years making games, five of them scripting.",
  },

  /* ---------------------------------------------------------------------
     1b. MUSIC  (starts on the visitor's first click, tap or key press)
     To use your own track, point src at an mp3 and delete loopSeconds.
     volume goes from 0 to 1. src: "" turns the music off for everyone.
     ------------------------------------------------------------------ */
  music: { src: "assets/audio/theme.mp3", loopSeconds: 80, volume: 0.3 },

  /* ---------------------------------------------------------------------
     2. CONTACT  (used by the Contact tab + every CTA on the site)
     ------------------------------------------------------------------ */
  contact: {
    lede:          "Tell me what you need on Discord. I'll say if I can do it and when I can start.",
    discord:       "16k_Caden",
    discordServer: "",                          // optional invite URL
    x:             "Caden__Pro",
    talentHub:     { label: "16k_Caden", url: "https://create.roblox.com/talent/creators/867951875" },
    roblox:        { label: "@16k_Caden", url: "https://www.roblox.com/users/867951875/profile" },
    email:         "",                          // leave "" to hide
    responseTime:  "I usually reply within a few hours. I work 5-8 hours a day, 4-6 days a week.",
  },

  /* ---------------------------------------------------------------------
     3. PRICING  (Contact tab). featured: true highlights a tier.
     ------------------------------------------------------------------ */
  pricing: [
    { name: "Monthly plan", price: "$500 – $1,500", per: "/ month", featured: true,
      text: "Scripting, UI or both. Where you land in the range depends on the scope, and we agree on it before I start.",
      includes: ["Scripting, UI or both", "Price fixed before I start", "5-8 hours a day, 4-6 days a week", "Progress clips on Discord"] },
  ],

  /* ---------------------------------------------------------------------
     3b. WHAT I DO  (the two service cards under the games strip)
     ------------------------------------------------------------------ */
  services: [
    {
      icon: "ic-code",
      title: "Scripting",
      text: "Server-authoritative Luau that holds up with a full server and doesn't lose anyone's data.",
      items: [
        "Core loops: combat, vehicles, physics and racing",
        "Progression: upgrades, rebirths, pets and hatching",
        "Economy: currencies, shops, gamepasses and dev products",
        "Saving with ProfileStore and DataStores, plus offline income",
        "Guard and NPC AI, turn-based games and matchmaking",
        "Server-side checks that keep exploiters out",
      ],
      tools: ["Luau", "Knit", "ProfileStore", "DataStores", "Rojo + Git"],
    },
    {
      icon: "ic-layout",
      title: "UI",
      text: "Interfaces that read in a glance on a phone and feel good to tap, built and scripted by the same person.",
      items: [
        "HUDs: currency, stat bars, timers and boosts",
        "Shops, inventories, codes and gamepass prompts",
        "Menus, settings, popups and notifications",
        "Tweened opening animations, like lucky blocks and crates",
        "Layouts that scale from phone to PC",
        "Wired straight to the game code, no hand-off",
      ],
      tools: ["Roblox UI", "TweenService", "Mobile-first layouts"],
    },
  ],

  /* ---------------------------------------------------------------------
     4. ABOUT TAB
     ------------------------------------------------------------------ */
  about: {
    bio: [
      "I'm Caden, a Roblox scripter and UI designer. {experience} The {games} games on this site have {visits} visits between them: horror, obbies, simulators, tycoons, escape and steal-a games.",
      "I do two things: the Luau that runs the game and the UI players use to play it. Because the same person writes both, buttons, shops and HUDs are hooked up to real data from day one, with nothing lost between a designer and a scripter.",
    ],
    // Short facts shown next to the bio: when and how much you work.
    facts: [
      { value: "5-8h",  label: "of work a day" },
      { value: "4-6",   label: "days a week" },
      { value: "GMT+1", label: "time zone, remote" },
    ],
    process: [
      { n: "01", title: "Scope", text: "We agree on the features, the deadline and the monthly price before I start." },
      { n: "02", title: "Build", text: "In your project, 5-8 hours a day, progress clips on Discord." },
      { n: "03", title: "Ship",  text: "I test for exploits, data loss and phone screens, then hand over clean, organized code." },
    ],
  },

  /* ---------------------------------------------------------------------
     5. GAMES — live stats come from these Universe IDs.
     Name, visits, CCU and thumbnail are fetched automatically.
     You write `role` and `contribution` (one line on what you built).
     `placeId` keeps the Play link working even when Roblox is unreachable.
     `closed: true` is for games that went private: they keep their visits
     but show "Closed" instead of a Play link.
     `pin: 1`, `pin: 2`, ... puts a game first, in that order, everywhere
     (hero deck, strip, top tiles). Unpinned games follow, most players first.
     ------------------------------------------------------------------ */
  games: [
    { universeId: 9160234761, placeId: 78758085598611, role: "Scripter",
      contribution: "Driving physics, world progression, collectible cars and the car shop." },   // Dangerous RV Driving
    { universeId: 8865934317, placeId: 111392584461873, role: "Scripter",
      contribution: "Bubble wrap tower obby with poppable wrap and pick-your-own pop sounds." },   // Bubble Wrap ASMR Tower
    { universeId: 9488122827, placeId: 118638953131946, role: "Scripter",
      contribution: "Two-player Connect 4: turns, win detection and table matchmaking." },   // Four in a Row!
    { universeId: 2576960132, placeId: 6790675778, role: "Scripter", pin: 2,
      contribution: "Obby stages, checkpoints and group-join rewards." },   // Secret Obby
    { universeId: 9508198844, placeId: 124101752948502, role: "Scripter",
      contribution: "Speed-per-step system, treadmills, jetpack upgrades and tsunami waves." },   // Escape Tsunami on Jetpack!
    { universeId: 9825427575, placeId: 93014298159631, role: "Scripter", closed: true,
      contribution: "Brainrot collecting on the tracks, speed upgrades and train hazards." },   // Escape Train for Brainrots! (private now)
    { universeId: 9684216326, placeId: 82573717400450, role: "Scripter",
      contribution: "Minecart physics ride through obstacle tracks." },   // Minecart Ride
    { universeId: 8158669578, placeId: 115768905804211, role: "Scripter",
      contribution: "Katana combat, fling traps and free admin commands." },   // Samurai Troll Tower
    { universeId: 2778824421, placeId: 7161718519, role: "Scripter",
      contribution: "Weapons, destruction effects and admin events." },   // Destroy a Cute Axolotl!
    { universeId: 10143449522, placeId: 101931368733728, role: "Scripter", pin: 1,
      contribution: "Night-by-night survival loop with anomalies that change every day." },   // Scary Pizzeria: ANOMALIES
    { universeId: 8048361149, placeId: 96771164438323, role: "Scripter",
      contribution: "Buy, steal and defend celebrities: bases, income and fame upgrades." },   // Steal a Celebrity
    { universeId: 9889664408, placeId: 97071633125628, role: "Scripter",
      contribution: "Shrink zones, lucky block rolls, guard AI and brainrot upgrades." },   // Shrink for Lucky Blocks
    { universeId: 10154654970, placeId: 71178322219919, role: "Scripter", closed: true,
      fallback: { name: "Roll in a Minecart", visits: 258278, favorites: 564 },
      contribution: "Shopping cart physics with brakes, obstacles and crash effects." },   // Roll in a Minecart (unavailable since 2026-11-07)
    { universeId: 10486990560, placeId: 73834606570962, role: "Scripter", closed: true,
      fallback: { name: "+1 Speed Rock Cave Escape", visits: 233580, favorites: 4115 },
      contribution: "+1 speed per step, multipliers, races and rock smashing." },   // +1 Speed Rock Cave Escape (unavailable since 2026-11-07)
    { universeId: 9715259353, placeId: 116990588746086, role: "Scripter",
      contribution: "Collapsing staircase, brainrot income and the speed shop." },   // Escape Falling Stairs for Brainrot
    { universeId: 9858955445, placeId: 124513042683021, role: "Scripter",
      contribution: "Dealership tycoon: crates, parking lot, customers and expansions." },   // My Car Dealership!
    { universeId: 9856252042, placeId: 74595003236475, role: "Scripter",
      contribution: "Steal brainrots, teacher chase AI and base income." },   // Escape School For Brainrots!
    { universeId: 9958506970, placeId: 110424054961189, role: "Scripter",
      contribution: "Stair-building race, sniper throne, rocket launchers and shields." },   // Build to Become Squid Game Guard!
    { universeId: 9539819854, placeId: 80288638708154, role: "Scripter", closed: true,
      contribution: "Two-player card game: bomb placement, turns and loss rules." },   // Bomb Card (private now)
    { universeId: 10023401715, placeId: 121627323638824, role: "Scripter",
      contribution: "Bow combat, lucky block rolls, damage and luck upgrades, rebirths." },   // Bow for Lucky Blocks
    { universeId: 8471471873, placeId: 93108774146455, role: "Scripter",
      contribution: "Ragdoll launch physics and distance upgrades." },   // Fling a Brainrot
    { universeId: 10770035099, placeId: 102399059182565, role: "Scripting & UI",
      contribution: "All scripting and UI: tree chopping, egg catching, guard chases and hatching." },   // Chop a Lucky Nest
    { universeId: 9855239414, placeId: 71872042924927, role: "Scripter",
      contribution: "Stealth runs past cameras and guards, brainrot income and upgrades." },   // Escape Supermarket for Brainrots!
    { universeId: 5829071530, placeId: 16989186790, role: "Scripter",
      contribution: "Wall climbing, pets, codes and leaderboards." },   // Climb a Wall!
    { universeId: 9986533324, placeId: 125134397398913, role: "Scripter",
      contribution: "Live re-release of Escape Train for Brainrots." },   // Escape Train For Brainrots
    { universeId: 9700383470, placeId: 119317336392339, role: "Scripter",
      contribution: "Speed per step, noob evolutions and unlockable worlds." },   // +1 Speed Noob Escape
    { universeId: 9551152786, placeId: 83830555014105, role: "Scripter",
      contribution: "Tsunami waves, collecting, base slots and upgrades." },   // Escape Tsunami to Steal Waifus
    { universeId: 10768217698, placeId: 97827991493021, role: "Scripting & UI",
      contribution: "All scripting and UI: boats, crate deliveries, training and creature feeding." },   // Feed the Creature
    { universeId: 10766728783, placeId: 105756703188805, role: "Scripter",
      contribution: "Item pickup and sorting across store maps, with auto-save." },   // Sort the Ducks
    { universeId: 9742452738, placeId: 91087372456657, role: "Scripter",
      contribution: "Helicopter flight, brainrot rescues, upgrades and base expansion." },   // Fly HELICOPTER For Brainrots
    { universeId: 9870987151, placeId: 86566121590906, role: "Scripter",
      contribution: "Hoverboards, speed trails and train dodging." },   // +1 Speed Hoverboard Train Escape
    { universeId: 9665201247, placeId: 120040750339058, role: "Scripter",
      contribution: "Egg hatching, pets that fish for you and offline income." },   // My Fishing Pets
    { universeId: 8684640288, placeId: 108449645333426, role: "Scripter",
      contribution: "Mining, ore selling and coin progression." },   // Ore Mine Simulator
    { universeId: 9897477160, placeId: 84640059339046, role: "Scripter",
      contribution: "Lucky block spins, ruler upgrades and rare variants." },   // Teach A Lucky Block!
    { universeId: 10771812020, placeId: 97330213338981, role: "Scripter",
      contribution: "Woodshop crafting: blueprints, bandsaw, lathe, sanding and selling." },   // Woodmaker
    { universeId: 10257555178, placeId: 131907213910555, role: "Scripter",
      contribution: "Aura crate rolls, token stations, islands and rebirths." },   // Roll Crates For Auras
    { universeId: 8878100545, placeId: 131672423006503, role: "Scripter",
      contribution: "Tag and place brainrots, with offline earnings." },   // Tag a Brainrot
    { universeId: 10768184152, placeId: 130237662544324, role: "Scripter",
      contribution: "8-player waterslide racing with momentum and launch physics." },   // Waterslide Race
    { universeId: 10766457988, placeId: 126242985657410, role: "Scripting & UI",
      contribution: "All scripting and UI: boats to 7 islands, egg hooking, jetski guards and hatching." },   // Sail to Steal Eggs
    { universeId: 8770927660, placeId: 140049315593804, role: "Scripter",
      contribution: "Pet feeding and growth loop." },   // Feed Your Pets
  ],

  /* ---------------------------------------------------------------------
     5b. SHOWCASE — screenshots of systems you scripted and UI you made.
     Images live in assets/gallery/. tag is one word (UI, Scripting).
     Tiles sit two per row; size: "full" makes a full-width banner.
     Keep an even number of normal tiles so no row is left half empty.
     ------------------------------------------------------------------ */
  gallery: [
    { src: "assets/gallery/ftc-harbor.webp", tag: "Scripting",
      title: "Feed the Creature: harbor", caption: "Boats, crate deliveries, shops and NPC workers I scripted on the harbor." },
    { src: "assets/gallery/ftc-training-island.webp", tag: "Scripting",
      title: "Feed the Creature: training", caption: "Crane training system with level-ups and strength multipliers." },
  ],

  /* ---------------------------------------------------------------------
     5c. UI WORK — the UI section. Images live in assets/ui/.
     size: "full" makes a full-width tile; keep the others in pairs.
     ratio: "w / h" sets a tile's shape when the image isn't 16:9.
     tweet: the ID of an X post with a video, shown under the images
     (the number at the end of the post's URL). Leave "" to hide it.
     ------------------------------------------------------------------ */
  ui: {
    /* The showreel: a camera that moves over each screen. x and y are where it
       looks (0 to 1 across the image), zoom is how close, say is the caption. */
    reel: [
      { src: "assets/ui/tool-shop.webp", name: "Tool shop", shots: [
        { x: .5,  y: .5,  zoom: 1,    say: "A shop with 21 tools on one screen" },
        { x: .42, y: .45, zoom: 2.1,  say: "Every item shows its rarity before you tap it" },
        { x: .4,  y: .69, zoom: 2.5,  say: "Buy best, sort and the restock timer in one row" },
        { x: .705, y: .5, zoom: 2.2,  say: "Pick an item and its stats and price open beside it" } ] },
      { src: "assets/ui/pepper-shop.webp", name: "Cooking shop", shots: [
        { x: .5,  y: .48, zoom: 1.25, say: "A cooking shop with its own shopkeeper" },
        { x: .43, y: .17, zoom: 2.6,  say: "The chef talks to you while you browse" },
        { x: .57, y: .45, zoom: 2.4,  say: "Details, favourites and search above the grid" },
        { x: .33, y: .73, zoom: 2.7,  say: "The current quest stays pinned to the shop" } ] },
      { src: "assets/ui/victory-hud.webp", name: "Victory and HUD", shots: [
        { x: .5,  y: .5,  zoom: 1,    say: "A full HUD kit in one style" },
        { x: .5,  y: 0.535, zoom: 2.2,  say: "Gold and time first, then one clear way out" },
        { x: .86, y: .5,  zoom: 2.4,  say: "Objectives count up on the right" },
        { x: .13, y: .79, zoom: 2.4,  say: "Backpack, health and energy within thumb reach" } ] },
      { src: "assets/ui/ftc-hud.webp", name: "Feed the Creature", shots: [
        { x: .5,  y: .5,  zoom: 1.2,  say: "Live in Feed the Creature" },
        { x: .5,  y: .08, zoom: 2.6,  say: "The feed bar, with food packs right under it" },
        { x: .1,  y: .4,  zoom: 2.8,  say: "Coins, boat speed, strength and beasts" },
        { x: .92, y: .4,  zoom: 2.8,  say: "Shop and boosts on the other side" } ] },
    ],
    tweet: "2123860164872908900",
    tweetUser: "Caden__Pro",
    shots: [
      { src: "assets/ui/tool-shop.webp", size: "full", tag: "Shop",
        title: "Tool shop", caption: "Item grid with rarity tags, search, sort, a restock timer and a detail panel with stats." },
      { src: "assets/ui/pepper-shop.webp", tag: "Shop",
        title: "Cooking shop", caption: "Item details, search, favourites, a bag and checkout, with a quest note and a shopkeeper." },
      { src: "assets/ui/victory-hud.webp", tag: "HUD",
        title: "Victory screen and HUD", caption: "Victory popup, objectives, backpack, hotbar and health and energy bars." },
      { src: "assets/ui/ftc-hud.webp", size: "full", ratio: "1600 / 743", tag: "HUD",
        title: "Feed the Creature: HUD", caption: "Feed bar, stat rows, food packs, shop and boosts, with the cargo bar. Live in the game." },
    ],
  },

  /* ---------------------------------------------------------------------
     6. MEDIA — videos and images of your work.
     preview: a short silent loop that plays on the page (the full clip, with
     sound, opens when someone presses it). poster: the still shown first.
     type: "image"   → src = path or URL to an image
     type: "youtube" → src = the video ID only (e.g. "dQw4w9WgXcQ")
     type: "video"   → src = path or URL to an .mp4
                       poster is optional; without one the first frame is used
     ------------------------------------------------------------------ */
  media: [
    // Downloaded from your X posts and stored locally, so they can't expire
    // or get rate-limited the way hotlinked twimg.com URLs do.
    { type: "video", src: "assets/media/clip-01.mp4", preview: "assets/media/preview-01.mp4", poster: "assets/media/poster-01.webp", title: "Block countdown timer", caption: "" },
    { type: "video", src: "assets/media/clip-02.mp4", preview: "assets/media/preview-02.mp4", poster: "assets/media/poster-02.webp", title: "Lucky block opening animation", caption: "" },
  ],

  /* ---------------------------------------------------------------------
     7. LIVE STATS — you shouldn't need to touch this.
     ------------------------------------------------------------------ */
  api: {
    hosts: [
      { games: "https://games.roproxy.com",  thumbs: "https://thumbnails.roproxy.com" },
      { games: "https://games.roblox.com",   thumbs: "https://thumbnails.roblox.com"  },
    ],
    refreshSeconds: 120,
    cacheMinutes:   10,
  },
};
