/* Everything you read on the site is in this file and in games.mjs.
   Change it, then run:  node tools/build.mjs
   {games} {visits} are filled in with the live totals. */

export const me = {
  name: "16k_Caden",
  title: "Roblox scripter, UI designer and trailer maker",
  headline: "I script it, design it and cut the trailer.",
  intro: "I'm Caden. {games} Roblox games, {visits} visits, eight years of making them.",
  available: true,
  discord: "16k_Caden",
  x: { label: "@Caden__Pro", url: "https://x.com/Caden__Pro" },
  talent: { label: "Talent Hub", url: "https://create.roblox.com/talent/creators/867951875" },
  roblox: { label: "Roblox profile", url: "https://www.roblox.com/users/867951875/profile" },
  url: "https://16k-caden.vercel.app",
};

/* The three things you can be hired for. Their colours run through the site. */
export const services = [
  { key: "script", name: "Scripting", link: "/games/", linkText: "See the games",
    lead: "The Luau that runs your game, checked on the server and saved properly.",
    items: ["Core loops: combat, vehicles, racing, tower defense", "Upgrades, rebirths, pets and hatching", "Shops, gamepasses and dev products", "Saving with ProfileStore, plus offline income", "Enemy AI, bosses and in-game cutscenes", "Server checks that keep exploiters out"] },
  { key: "ui", name: "UI design", link: "/ui/", linkText: "See the UI",
    lead: "Screens drawn in Photoshop, built in Studio and wired to the real code.",
    items: ["HUDs, shops, inventories and codes", "Reward, victory and hatching screens", "Tutorials that point at the next step", "Hover, press and open animation", "Layouts checked on ten screen sizes", "Icons and game thumbnails"] },
  { key: "trailer", name: "Trailers", link: "/trailers/", linkText: "Watch the trailers",
    lead: "Game trailers and promos at 1080p and 60 FPS, cut to the beat.",
    items: ["Gameplay trailers with captions", "Motion graphics promos in After Effects", "3D logos and characters in Blender", "Recorded sound effects on every hit", "In-game cutscenes, filmed and edited"] },
];

/* The clips of the opening reel, 3 seconds each, in order. track = which lane it sits on. */
export const reel = [
  { name: "Hospital Tower Defense", what: "Trailer, the Virus King walks in", track: "trailer", to: "/work/hospital-tower-defense/" },
  { name: "Hospital Tower Defense", what: "Wave 12, five doctor types firing", track: "script", to: "/work/hospital-tower-defense/" },
  { name: "Roller of Hell", what: "Race over lava, first place", track: "script", to: "/work/roller-of-hell/" },
  { name: "Roller of Hell", what: "Wheel garage, 12 wheels", track: "ui", to: "/work/roller-of-hell/" },
  { name: "SDR Fight Night", what: "Face-off, played inside Roblox", track: "trailer", to: "/work/sdr-weigh-in/" },
  { name: "Build a Monster Army!", what: "Fight HUD", track: "ui", to: "/work/build-a-monster-army/" },
  { name: "Chop a Lucky Nest", what: "Chop the tree, catch the egg", track: "script", to: "/work/chop-a-lucky-nest/" },
];

/* The project pages. world = page colour, ink = text on it, pop = highlight.
   trailer.scenes = [second, name]. */
export const projects = [
  { slug: "hospital-tower-defense", name: "Hospital Tower Defense", short: "Hospital TD",
    status: "In development", year: "2026", tracks: ["script", "ui", "trailer"],
    world: "#05352f", ink: "#eafff9", pop: "#2fe3c6",
    line: "Co-op tower defense for one to four players. Doctors are the towers, infected patients are the wave.",
    facts: [["Waves", "13 solo, 19 with four players"], ["Doctors", "5, with 4 tiers each"], ["Enemies", "15, plus 2 boss entrances"], ["Trailer", "49 s, 1080p, 60 FPS"]],
    parts: {
      script: ["Waves, targeting and free placement for one to four players, across four difficulties.", "Boss cutscenes for Patient Zero and the Virus King, played inside the match.", "ProfileStore saving, weekly and all-time leaderboards, team votes for speed and replay."],
      ui: ["A paper cut-out look across the lobby, the match HUD and 13 windows.", "20 doctor portraits, one for each doctor and tier."],
      trailer: ["Blender characters, real gameplay and motion graphics, joined in After Effects.", "Cut at 120 BPM, so every hit lands on a beat."],
    },
    trailer: { file: "hospital", length: 49, scenes: [[0, "Monitor"], [4, "Outbreak"], [8, "Landing"], [10, "The doctors"], [20, "Tiers"], [24, "Gameplay"], [28, "Lights out"], [34, "Virus King"], [36, "Co-op"], [41, "Silence"], [43, "Logo"]] },
  },
  { slug: "build-a-monster-army", name: "Build a Monster Army!", short: "Monster Army",
    status: "In development", year: "2026", tracks: ["script", "ui"],
    world: "#1557e6", ink: "#ffffff", pop: "#ffd23d",
    line: "Roll a monster, place it on your plot, then send the whole army down the road to earn cash.",
    facts: [["Road", "15 zones, boss every 4th wave"], ["Monsters", "15, five animations each"], ["Mutations", "15 skins"], ["Upgrade tree", "43 nodes"]],
    parts: {
      script: ["The server runs each fight and pays the cash. Players' devices only draw it.", "Rolling, placing, rebirths, offline cash and a 43-node upgrade tree, saved with ProfileStore.", "Rare rolls get their own cutscenes: a meteor, a chest, a rainbow tunnel, a black hole."],
      ui: ["HUD, fight screen, store, abilities, index and upgrade tree from one kit.", "62 icons on one sheet, and titles measured at ten screen sizes."],
    },
  },
  { slug: "roller-of-hell", name: "Roller of Hell", short: "Roller of Hell",
    status: "In development", year: "2026", tracks: ["script", "ui", "trailer"],
    world: "#cf3507", ink: "#ffffff", pop: "#ffd23d",
    line: "A monowheel race over lava. Drive inside the tyre, dodge everything, reach the portal first.",
    facts: [["Levels", "24, with 14 in every round"], ["Wheels", "12, each with its own ability"], ["Checkpoints", "13 a round"], ["Trailer", "55 s, 1080p, 60 FPS"]],
    parts: {
      script: ["Monowheel driving, obstacles and checkpoints, with 14 of 24 levels picked for each round.", "Quests, daily rewards, gifts, a lucky spin and two leaderboards.", "Saving with ProfileStore."],
      ui: ["Drawn in Photoshop, with wheel icons rendered in Blender.", "Checked at ten sizes, from a 568 by 320 phone to an ultrawide monitor."],
      trailer: ["Recorded in the game, then cut and captioned on the beat.", "Shows the wheels, menus, race and finish in under a minute."],
    },
    trailer: { file: "roller", length: 55, scenes: [[0, "Title"], [2.8, "Coins"], [5.6, "12 wheels"], [11, "Trails"], [13.9, "Lucky spin"], [16.7, "Dailies"], [22, "Start gate"], [27.2, "Lava"], [29.5, "Jumps"], [33, "Obstacles"], [36.6, "Checkpoints"], [40, "The leap"], [42.4, "Finish"], [50, "Logo"]] },
  },
  { slug: "sdr-weigh-in", name: "SDR Fight Night", short: "SDR Fight Night",
    status: "Cutscene", year: "2026", tracks: ["script", "trailer"],
    world: "#f5b80a", ink: "#120d02", pop: "#120d02",
    line: "A 58 second weigh-in that plays live inside Roblox: two fighters, one scale, one belt.",
    facts: [["Length", "58 s"], ["Cast", "6 characters, 356 fans"], ["Belt", "240,936 triangles"], ["Cost", "about 4.7 ms of script a frame"]],
    parts: {
      script: ["One timeline module drives every shot, light, pose and sound.", "Poses are blended in code, with foot placement so nobody slides.", "Working LED screens, a live scale readout and a reacting crowd."],
      trailer: ["Directed like a broadcast: entrances, close-ups, the face-off and the shove.", "Everything on screen is the game engine, recorded in Studio."],
    },
    trailer: { file: "weighin", length: 58, scenes: [[0, "Arena"], [6, "Host"], [9, "Kraven"], [14, "First weigh-in"], [18.5, "SDR"], [25, "Second weigh-in"], [29, "The belt"], [34, "Face-off"], [44, "The shove"], [47, "Champion"]] },
  },
  { slug: "chop-a-lucky-nest", name: "Chop a Lucky Nest", short: "Lucky Nest",
    status: "Released", year: "2026", tracks: ["script", "ui", "trailer"], universe: 10770035099, place: 102399059182565,
    world: "#12752e", ink: "#ffffff", pop: "#ffe14a",
    line: "Chop the tree, catch the egg, get home before the guard wakes up. Then hatch it.",
    facts: [["Zones", "9"], ["Servers", "6 players"], ["Axes", "10"], ["Trailer", "32 s, 1080p, 60 FPS"]],
    parts: {
      script: ["All of the scripting: chopping, egg catching, guard chases, hatching and rebirths.", "Every remote checks its arguments and has a rate limit for each player.", "A 12-shot opening cutscene and a server-wide Golden Nest event."],
      ui: ["All of the UI: HUD, trail shop, index, rebirth and store."],
      trailer: ["Gameplay trailer edited in After Effects."],
    },
    trailer: { file: "lucky", length: 32, scenes: [[0, "Title"], [3.6, "Chop"], [6.4, "The guard"], [8.6, "Chase"], [11.2, "Hatch"], [14, "Axes"], [17.8, "Night"], [20.2, "Training"], [21.5, "Menus"], [27, "Logo"]] },
  },
  { slug: "flex-to-impress", name: "Flex To Impress", short: "Flex To Impress",
    status: "Released", year: "2026", tracks: ["script", "ui"], universe: 10777262917, place: 73737267359246,
    world: "#6a1fd0", ink: "#ffffff", pop: "#ffe14a",
    line: "Train on gym machines, watch your character grow, then flex on stage against the bosses.",
    facts: [["Machines", "8"], ["Bosses", "12 tiers"], ["Contest", "6 rounds, scored by the server"], ["Physique index", "8 tiers"]],
    parts: {
      script: ["Eight machines with plates you load yourself, and muscles that grow with training.", "Stage contests with bots, judged on the server.", "Rebirths, saving and analytics."],
      ui: ["One HUD that fits every device, simulated on ten screens."],
    },
  },
];

/* Hire page */
export const hire = {
  prices: [
    { track: "script", name: "Scripting or UI", price: "$500 to $1,500", per: "a month", text: "Scripting, UI or both. The scope sets the price, and we agree on it before I start." },
    { track: "trailer", name: "Trailers and promos", price: "Per video", per: "", text: "Send me the game and the length you want, and I'll give you a price before I start." },
  ],
  steps: [
    ["Scope", "We agree on the features, the deadline and the price."],
    ["Build", "I work 5 to 8 hours a day, 4 to 6 days a week, and send progress clips on Discord."],
    ["Ship", "I test for exploits, data loss and phone screens, then hand over clean code or final files."],
  ],
  note: "I usually reply within a few hours. My time zone is GMT+1.",
};

/* UI page. Each group is one game; the first shot is shown largest.
   [file in assets/img, title, what it shows] */
export const uiGroups = [
  { name: "Hospital Tower Defense", world: "#05352f", ink: "#eafff9", to: "/work/hospital-tower-defense/", shots: [
    ["htd-lobby", "Lobby", "Menus, team tray and one big Play button"],
    ["htd-inventory", "Inventory", "Doctor grid with a full stat sheet"],
    ["htd-victory", "Victory", "Match results, stamp and rewards"],
    ["htd-tutorial", "Tutorial", "Arrows and a hand lead to the first doctor"],
    ["htd-shop", "Shop", "Passes, gems and boosts on one sheet"]] },
  { name: "Build a Monster Army!", world: "#1557e6", ink: "#ffffff", to: "/work/build-a-monster-army/", shots: [
    ["bma-store", "Shop", "Packs, potions and passes in six tabs"],
    ["bma-tree", "Upgrade tree", "Hexagon tree you can drag and zoom"],
    ["bma-hud", "Lobby HUD", "Fight button, menus, packs and cash"],
    ["bma-loading", "Loading screen", "All 15 monsters, tips and progress"],
    ["bma-fight", "Fight HUD", "Boss health, speed and abilities"]] },
  { name: "Roller of Hell", world: "#cf3507", ink: "#ffffff", to: "/work/roller-of-hell/", shots: [
    ["roh-wheels", "Wheels", "12 wheels with speed, boost and jump"],
    ["roh-spin", "Lucky spin", "Seven prizes with the odds shown"],
    ["roh-shop", "Shop", "Starter pack and featured wheels"],
    ["roh-hud", "Race HUD", "Place, progress, timer and cash"]] },
  { name: "More screens", world: "#17181a", ink: "#ffffff", to: "", shots: [
    ["sh-packs", "Soccer Huss, packs", "Starter packs, side by side"],
    ["sh-pass", "Soccer Huss, season pass", "Free and premium rewards"],
    ["ftc-hud", "Feed the Creature, HUD", "Feed bar, stats and cargo"],
    ["ln-axes", "Chop a Lucky Nest, axe shop", "Axes with their luck and cash boosts"]] },
];

/* The same screen on a PC and on a phone, for the switcher on the UI page. */
export const devices = {
  title: "One screen, every device",
  text: "Match setup from Hospital Tower Defense. The phone version is its own layout: the map moves to the left, the buttons get bigger, and nothing drops off the edge.",
  pc: "htd-setup", phone: "htd-setup-phone",
};

/* Pictures on each project page, in order, under the matching part. */
export const shots = {
  "hospital-tower-defense": { script: ["htd-world", "htd-hall"], ui: ["htd-lobby", "htd-inventory", "htd-victory"] },
  "build-a-monster-army": { hero: "bma-loading", script: ["bma-lobby", "bma-fight"], ui: ["bma-store", "bma-tree", "bma-hud"] },
  "roller-of-hell": { script: ["roh-world", "roh-hud"], ui: ["roh-wheels", "roh-spin", "roh-shop"] },
  "sdr-weigh-in": { script: ["still-weighin-1", "still-weighin-2"], trailer: ["still-weighin-3"] },
  "chop-a-lucky-nest": { script: ["still-lucky-1", "still-lucky-2"], ui: ["ln-axes"] },
  "flex-to-impress": { hero: "fti-game", ui: ["fti-store"] },
};
