/* =============================================================
   Forage, the rules. No page in here, only the game. forage.js draws it.

   A small turn-based RPG. You walk from one random wood to the next, one
   step at a time. After you act, the weeds act. A weed never hits you
   out of nowhere: it marks the squares it's about to hit, and hits them
   on its next turn, whoever is standing there by then. So you can step
   away, or leave another weed standing in it. The weeds change the woods
   too: vines, burs, poison, seeds and floods. Every plant you pick is
   something to use, and clearing weeds earns experience, more of it the
   fewer turns you take. A level raises a few stats, by luck and by who
   you are, and every third one teaches you a skill.
   Between woods you make camp, then choose which way to go. The woods never
   end: they come in areas, each with a boss, and they get harder until
   they get you. Along the way there are foragers to recruit, keepsakes
   to find, and plants to blend.
   ============================================================= */
var Forage = (function () {
  "use strict";

  var SIZE = 8;
  var CELLS = SIZE * SIZE;
  var STRETCH = 5;     // woods in an area. The last one has the boss
  var PARTY = 2;       // how many foragers can come along
  var STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // up, right, down, left
  var EXTRA = 12;      // turns before another weed comes up
  var CROWD = 9;       // no more come up once there are this many
  var MOST = { pokeweed: 3, hemlock: 2, nightshade: 2 };   // of one kind, so nobody's pinned down

  /* What weeds leave on the ground, and how many turns it lasts. Vines
     block you until you cut them, burs hurt whoever steps on them once,
     poison hurts whoever stays, water drains away, and a seed turns into
     a weed. */
  var LASTS = { vine: 9, burs: 14, poison: 4, water: 9, seed: 5 };

  /* Plants, in the order the page draws them. "often" is how likely each
     is, and "power" is how strong it is at each of its three ranks. */
  var PLANTS = [
    { id: "strawberry", often: 4, power: [2, 3, 5] },
    { id: "raspberry", often: 3, power: [2, 3, 5] },
    { id: "rosehip", often: 3, power: [2, 3, 5] },
    { id: "pear", often: 2, power: [2, 3, 4] },
    { id: "clover", often: 2, power: [3, 5, 7] },
    { id: "nettle", often: 3, power: [2, 3, 4] },
    { id: "leek", often: 2, power: [2, 3, 4] },
    { id: "violet", often: 2, power: [4, 6, 8] },
    { id: "blueberry", often: 3, power: [1, 2, 3] },
    { id: "chicory", often: 2, power: [2, 3, 4] },
    { id: "grape", often: 2, power: [3, 4, 6] },
    { id: "walnut", often: 3, power: [2, 3, 5] },
    { id: "dandelion", often: 1, power: [4, 6, 9] }
  ];
  var RANKS = 3;

  /* The weeds, and how each one fights:
     ivy walks up and grabs, and trails vines. Pokeweed stays put, shoots
     down a line and seeds the end of it. Sandbur rolls down a line and
     sheds burs. Hemlock stays put and floods the ground near you.
     Nightshade is slow, bursts all round and leaves poison. The last three
     are bosses. "worth" is how much experience it brings. */
  var WEEDS = {
    ivy: { hp: 2, hit: 1, speed: 3, worth: 1 },
    pokeweed: { hp: 1, hit: 1, speed: 1, worth: 1 },
    sandbur: { hp: 1, hit: 1, speed: 5, worth: 1 },
    hemlock: { hp: 2, hit: 1, speed: 1, worth: 2 },
    nightshade: { hp: 3, hit: 2, speed: 2, worth: 2 },
    hogweed: { hp: 13, hit: 2, speed: 4, worth: 5, boss: true },
    sumac: { hp: 12, hit: 2, speed: 5, worth: 5, boss: true },
    manchineel: { hp: 15, hit: 2, speed: 3, worth: 5, boss: true }
  };

  /* The areas. Each has its own kinds of map, by their number in MAPS, its
     own weeds and its own boss. You start in the first one, and after a
     boss you choose between two others. */
  var AREAS = [
    { id: "meadow", maps: [0, 3, 5], from: ["ivy", "pokeweed", "sandbur"], boss: "hogweed" },
    { id: "creek", maps: [1, 4], from: ["ivy", "pokeweed", "hemlock"], boss: "sumac" },
    { id: "birches", maps: [0, 2, 3], from: ["ivy", "pokeweed", "nightshade"], boss: "hogweed" },
    { id: "bog", maps: [0, 1, 4], from: ["ivy", "sandbur", "hemlock", "nightshade"], boss: "sumac" },
    { id: "forest", maps: [0, 2, 3, 5], from: ["ivy", "pokeweed", "sandbur", "hemlock", "nightshade"], boss: "hogweed" },
    { id: "shore", maps: [3, 4, 5], from: ["ivy", "pokeweed", "sandbur"], boss: "manchineel" }
  ];

  /* What can be going on in a wood, and how often you're offered it.
     brawl: extra overgrown weeds, and a keepsake for clearing them.
     tangle: the way out is blocked until every weed is gone, for a keepsake.
     flood: the water keeps rising, but there are more plants.
     night: you only see what's close, and experience comes faster.
     lost: another forager needs help, and joins you.
     glade: no weeds, and you get some health back. */
  var PATHS = { walk: 3, brawl: 2, tangle: 2, flood: 2, night: 2, lost: 3, glade: 1 };

  // things to keep for the rest of the walk
  var KEEPSAKES = ["acorn", "compass", "whetstone", "clover", "shell", "feather", "pouch", "pinecone", "bell"];

  /* Who you can be. "grows" is how likely each stat is to go up with a
     level, out of 100, in the order of STATS. */
  var STATS = ["max", "hit", "skill", "speed", "luck"];
  var CLASSES = [
    { id: "herbalist", hp: 6, hit: 1, skill: 3, speed: 2, luck: 4, tool: "sickle", bag: ["dandelion"], perk: "tea", grows: [45, 20, 45, 40, 60] },
    { id: "woodcutter", hp: 5, hit: 2, skill: 1, speed: 1, luck: 2, tool: "hatchet", bag: ["walnut"], perk: "", grows: [50, 35, 25, 25, 30] },
    { id: "runner", hp: 6, hit: 1, skill: 2, speed: 5, luck: 3, tool: "sickle", bag: ["chicory"], perk: "feet", grows: [40, 15, 40, 70, 45] },
    { id: "gardener", hp: 6, hit: 1, skill: 4, speed: 3, luck: 3, tool: "stick", bag: ["nettle", "violet"], perk: "room", grows: [45, 20, 55, 45, 45] },
    { id: "camper", hp: 8, hit: 1, skill: 2, speed: 2, luck: 3, tool: "hatchet", bag: ["rosehip"], perk: "", grows: [70, 25, 35, 30, 40] },
    { id: "thrower", hp: 6, hit: 1, skill: 5, speed: 3, luck: 2, tool: "stick", bag: ["walnut", "walnut"], perk: "aim", grows: [40, 20, 65, 45, 35] }
  ];

  // each tool does 1 more to the weeds it's made for
  var TOOLS = { sickle: ["ivy"], hatchet: ["pokeweed", "hemlock"], stick: ["sandbur", "nightshade"] };
  var TWICE = 4;       // this much faster than a weed, and you hit it twice
  var CRIT = 3;        // chance of a critical hit for each point of skill
  var DODGE = 2;       // chance to dodge for each point of luck

  // skills you can learn. "many" ones can be taken again
  var PERKS = [
    { id: "room", many: true }, { id: "tea" }, { id: "feet" }, { id: "aim" }, { id: "gloves" }, { id: "boots" }, { id: "eye" }, { id: "wind" }
  ];
  var LEVEL = 100;     // experience for a level
  var LEARNS = 3;      // a skill comes with every third level
  var BRISK = 14;      // clear a weed, or a wood, sooner than this for more experience

  // ---- luck, kept in the game so a saved one carries on the same ---

  function roll(game) {
    game.dice = (game.dice + 0x6D2B79F5) >>> 0;
    var t = game.dice;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function pick(game, list) { return list[Math.floor(roll(game) * list.length)]; }

  function some(game, list, count) {
    var left = list.slice();
    var out = [];
    while (out.length < count && left.length) { out.push(left.splice(Math.floor(roll(game) * left.length), 1)[0]); }
    return out;
  }

  // ---- squares ----------------------------------------------------

  function next(cell, way) {
    var x = cell % SIZE + STEPS[way][0];
    var y = Math.floor(cell / SIZE) + STEPS[way][1];
    return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : y * SIZE + x;
  }

  function apart(a, b) {
    return Math.abs(a % SIZE - b % SIZE) + Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE));
  }

  // the squares around one, corners too, out to "far"
  function around(cell, far) {
    var out = [];
    for (var c = 0; c < CELLS; c++) {
      if (c !== cell && Math.max(Math.abs(c % SIZE - cell % SIZE), Math.abs(Math.floor(c / SIZE) - Math.floor(cell / SIZE))) <= far) { out.push(c); }
    }
    return out;
  }

  function weedAt(game, cell) { return game.weeds.filter(function (w) { return w.cell === cell; })[0] || null; }

  // trees and water stop you. Shots pass over water
  function walkable(game, cell) { return cell !== -1 && !game.ground[cell]; }
  function friendAt(game, cell) { return game.party.filter(function (f) { return f.cell === cell; })[0] || null; }
  function clear(game, cell) {
    return walkable(game, cell) && cell !== game.you && !weedAt(game, cell) && !friendAt(game, cell) && !(game.lost && game.lost.cell === cell);
  }
  function boss(game) { return game.weeds.filter(function (w) { return WEEDS[w.kind].boss; })[0] || null; }
  function kept(game, id) { return game.kept.indexOf(id) !== -1; }

  // room in your bag. A gardener carries one too
  function room(game) { return game.room + game.party.filter(function (f) { return CLASSES[f.kind].id === "gardener"; }).length; }

  // is there something to choose before you can go on?
  function busy(game) { return Boolean(game.over || game.offer || game.gift || game.camp || game.paths); }

  // squares in a straight line, up to the first tree
  function line(game, from, way, far) {
    var out = [];
    for (var c = next(from, way); c !== -1 && game.ground[c] !== "tree" && out.length < far; c = next(c, way)) { out.push(c); }
    return out;
  }

  // the way to look from one square to see another in a clear line, or -1
  function sees(game, from, to, far) {
    for (var way = 0; way < 4; way++) { if (line(game, from, way, far).indexOf(to) !== -1) { return way; } }
    return -1;
  }

  // steps from a square to everywhere, around whatever's in the way
  function reach(game, from, past) {
    var steps = {};
    var queue = [from];
    steps[from] = 0;
    for (var i = 0; i < queue.length; i++) {
      for (var way = 0; way < 4; way++) {
        var to = next(queue[i], way);
        if (steps[to] !== undefined || !walkable(game, to) || (!past && weedAt(game, to))) { continue; }
        steps[to] = steps[queue[i]] + 1;
        queue.push(to);
      }
    }
    return steps;
  }

  // ---- starting, and laying out a wood ----------------------------

  function start(seed, kind) {
    var c = CLASSES[kind];
    var game = {
      dice: seed >>> 0, kind: kind, wood: 0, hp: c.hp, max: c.hp, hit: c.hit, skill: c.skill, speed: c.speed, luck: c.luck, room: 4, perks: [],
      bag: c.bag.map(function (id) { return index(id); }), xp: 0, level: 0, cleared: 0, picked: [], over: "", by: "",
      ids: 1, bosses: 0, shield: 0, hidden: 0, haste: 0, spines: 0, mend: 0, strong: 0, offer: null, camp: null, gift: null, paths: null, mixes: null,
      area: 0, what: "walk", party: [], lost: null, kept: [],
      ranks: PLANTS.map(function () { return 0; }), map: -1
    };
    if (c.perk === "room") { game.room++; } else if (c.perk) { game.perks.push(c.perk); }
    lay(game);
    return game;
  }

  function index(id) { return PLANTS.map(function (p) { return p.id; }).indexOf(id); }
  function has(game, perk) { return game.perks.indexOf(perk) !== -1; }

  function lay(game) {
    var area = AREAS[game.area];
    var last = game.wood % STRETCH === STRETCH - 1;
    var i;
    game.weeds = [];
    game.plants = [];
    game.lost = null;
    game.party.forEach(function (f) { f.cell = -1; });
    // you come in on one side and leave by another
    var sides = some(game, [0, 1, 2, 3], 2);
    game.you = edge(game, sides[0]);
    do { game.exit = edge(game, sides[1]); } while (apart(game.you, game.exit) < 6);
    // never the same kind of map twice in a row
    game.map = pick(game, area.maps.filter(function (n) { return n !== game.map; }));
    do {
      game.ground = [];
      for (i = 0; i < CELLS; i++) { game.ground.push(""); }
      MAPS[game.map](game);
      game.ground[game.you] = game.ground[game.exit] = "";
      if (last) { around(27, 1).concat(27).forEach(function (c) { game.ground[c] = ""; }); }
      var steps = reach(game, game.you);
      var clearing = game.ground.filter(function (g) { return !g; }).length;
    } while (clearing < 34 || Object.keys(steps).length < clearing);
    game.floor = game.ground.map(function () { return null; });

    // your party comes in right behind you
    game.party.forEach(function (f) {
      f.cell = open(game, 1).sort(function (a, b) { return steps[a] - steps[b]; })[0];
    });
    if (last) { add(game, area.boss, 27); }
    var many = game.what === "glade" ? 0 : last ? 2 + Math.floor(game.wood / 8) : Math.min(CROWD, 3 + Math.round(game.wood * 0.75)) + (game.what === "tangle" ? 1 : 0);
    var big = last ? 0 : game.what === "brawl" ? 2 + Math.floor(game.wood / 8) : game.wood < 2 ? 0 : Math.min(3, 1 + Math.floor(game.wood / 8));
    // the first few woods bring in one new sort of weed at a time
    var from = area.from.slice(0, game.wood + 1);
    for (i = 0; i < many; i++) {
      var kind = i === 0 ? from[from.length - 1] : pick(game, from);
      var w = add(game, full(game, kind) ? "ivy" : kind, pick(game, open(game, 4)));
      if (w && i >= many - big) {
        w.big = true;
        w.hp += 2;
        w.prize = game.what === "brawl";
      }
    }
    if (kept(game, "pinecone")) { game.weeds.forEach(function (weed) { weed.hp = Math.max(1, weed.hp - 1); }); }
    if (game.what === "lost") {
      var others = CLASSES.map(function (c, n) { return n; }).filter(function (n) { return n !== game.kind && !game.party.some(function (f) { return f.kind === n; }); });
      game.lost = { kind: pick(game, others), cell: pick(game, open(game, 4)) };
    }
    many = 3 + (has(game, "eye") ? 1 : 0) + (game.what === "flood" ? 2 : 0);
    for (i = 0; i < many; i++) { game.plants.push({ id: game.ids++, plant: draw(game), cell: pick(game, open(game, 2)) }); }
    game.turn = 0;
    game.blocked = false;
    game.haste = game.hidden = game.spines = game.mend = game.strong = 0;
    game.shield = kept(game, "acorn") ? 2 : 0;
    game.sharpened = kept(game, "whetstone");
    if (game.what === "glade") { heal(game, Math.ceil(game.max / 3)); }
    if (kept(game, "pouch") && game.bag.length < room(game)) { game.bag.push(draw(game)); }
  }

  // a square on one side of the map, away from the corners
  function edge(game, side) {
    var n = 1 + Math.floor(roll(game) * (SIZE - 2));
    return [n, n * SIZE + SIZE - 1, CELLS - SIZE + n, n * SIZE][side];
  }

  function at(x, y) { return y * SIZE + x; }

  // the kinds of map there are. Each one is different every time
  var MAPS = [
    // clumps of trees, and a pond
    function (game) {
      for (var n = 5 + Math.floor(roll(game) * 4); n > 0; n--) { blob(game, "tree", 1 + Math.floor(roll(game) * 3)); }
      if (roll(game) < 0.6) { blob(game, "water", 3 + Math.floor(roll(game) * 4)); }
    },
    // a river that winds across, with a few places to cross
    function (game) {
      var across = roll(game) < 0.5;
      var y = 2 + Math.floor(roll(game) * 4);
      var gaps = some(game, [0, 1, 2, 3, 4, 5, 6, 7], 3);
      for (var x = 0; x < SIZE; x++) {
        if (gaps.indexOf(x) === -1) { game.ground[across ? at(x, y) : at(y, x)] = "water"; }
        y = Math.max(1, Math.min(SIZE - 2, y + Math.floor(roll(game) * 3) - 1));
      }
      for (var n = 5; n > 0; n--) { blob(game, "tree", 1 + Math.floor(roll(game) * 2)); }
    },
    // a planted wood, in loose rows
    function (game) {
      var shift = Math.floor(roll(game) * 2);
      for (var y = 0; y < SIZE; y++) {
        for (var x = 0; x < SIZE; x++) { if (x % 2 === shift && y % 2 === shift && roll(game) < 0.85) { game.ground[at(x, y)] = "tree"; } }
      }
    },
    // hedges to walk around
    function (game) {
      var across = roll(game) < 0.5;
      [1 + Math.floor(roll(game) * 2), 4 + Math.floor(roll(game) * 2)].forEach(function (y) {
        var gaps = some(game, [0, 1, 2, 3, 4, 5, 6, 7], 3);
        for (var x = 0; x < SIZE; x++) { if (gaps.indexOf(x) === -1) { game.ground[across ? at(x, y) : at(y, x)] = "tree"; } }
      });
      if (roll(game) < 0.5) { blob(game, "water", 3); }
    },
    // a lake in the middle
    function (game) {
      var x = 2 + Math.floor(roll(game) * 3);
      var y = 2 + Math.floor(roll(game) * 3);
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) { game.ground[at(x + c[0], y + c[1])] = "water"; });
      for (var n = 4; n > 0; n--) { game.ground[at(x - 1 + Math.floor(roll(game) * 4), y - 1 + Math.floor(roll(game) * 4))] = "water"; }
      for (n = 5; n > 0; n--) { blob(game, "tree", 1); }
    },
    // a clearing with thick woods around it
    function (game) {
      for (var c = 0; c < CELLS; c++) {
        var far = Math.hypot(c % SIZE - 3.5, Math.floor(c / SIZE) - 3.5);
        if (far > 3.3 && roll(game) < 0.5) { game.ground[c] = "tree"; }
      }
      blob(game, roll(game) < 0.5 ? "water" : "tree", 2);
    }
  ];

  function blob(game, what, size) {
    var c = Math.floor(roll(game) * CELLS);
    for (var i = 0; i < size && c !== -1; i++) {
      game.ground[c] = what;
      c = next(c, Math.floor(roll(game) * 4));
    }
  }

  // squares with nothing on them, at least this far from you
  function open(game, far) {
    var out = [];
    for (var c = 0; c < CELLS; c++) {
      if (clear(game, c) && c !== game.exit && apart(c, game.you) >= far && !(game.plants || []).some(function (p) { return p.cell === c; })) { out.push(c); }
    }
    return out;
  }

  function add(game, kind, cell) {
    if (cell === undefined) { return null; }
    var w = { id: game.ids++, kind: kind, cell: cell, hp: WEEDS[kind].hp + (WEEDS[kind].boss ? 9 * Math.floor(game.wood / STRETCH) : Math.floor((game.wood + 2) / 4) + Math.floor(game.wood / 10)), marks: [], rest: 0 };
    w.full = w.hp;
    game.weeds.push(w);
    return w;
  }

  // ---- how the woods change ---------------------------------------

  function plantAt(game, cell) { return game.plants.filter(function (p) { return p.cell === cell; })[0] || null; }

  // leave something on a square, if there's room for it
  function cover(game, cell, what, by, told) {
    var under = game.floor[cell];
    if (cell === undefined || !walkable(game, cell) || cell === game.exit || (what !== "poison" && (under || plantAt(game, cell)))) { return; }
    game.floor[cell] = { what: what, left: LASTS[what], by: by };
    told.push({ what: "ground", kind: what, cell: cell });
  }

  function wither(game, cell, told) {
    var p = plantAt(game, cell);
    if (!p) { return; }
    game.plants.splice(game.plants.indexOf(p), 1);
    told.push({ what: "withered", plant: p.plant, cell: cell });
  }

  // turn a square to water, but never cut you off from the way out
  function flood(game, cell, told, left) {
    if (cell === undefined || !clear(game, cell) || cell === game.exit) { return; }
    game.ground[cell] = "water";
    var steps = reach(game, game.you, true);
    if (steps[game.exit] === undefined || (boss(game) && steps[boss(game).cell] === undefined) || (game.lost && steps[game.lost.cell] === undefined)) {
      game.ground[cell] = "";
      return;
    }
    game.floor[cell] = { what: "water", left: left || LASTS.water, by: "hemlock" };
    wither(game, cell, told);
    told.push({ what: "ground", kind: "water", cell: cell });
  }

  // you land on a square: seeds and vines are trampled, burs hurt
  function tread(game, told) {
    var under = game.floor[game.you];
    if (!under || under.what === "poison") { return; }
    game.floor[game.you] = null;
    if (under.what === "burs") { sting(game, under.by, told); }
    if (under.what === "seed") { told.push({ what: "trampled" }); }
  }

  // the ground hurts you, unless you have the boots for it
  function sting(game, by, told) { if (!has(game, "boots")) { harm(game, 1, by, told); } }

  // a weed lands on a square. What another kind left there hurts it
  function snag(game, w, told) {
    var under = game.floor[w.cell];
    if (!under || under.by === w.kind || (under.what !== "burs" && under.what !== "poison")) { return; }
    if (under.what === "burs") { game.floor[w.cell] = null; }
    hurt(game, w, 1, told, true);
  }

  // everything on the ground gets a turn older, and seeds come up
  function age(game, told) {
    var here = game.floor[game.you];
    if (here && here.what === "poison" && here.left < LASTS.poison) { sting(game, here.by, told); }
    game.floor.forEach(function (under, c) {
      if (!under || --under.left > 0) { return; }
      if (under.what === "seed" && !clear(game, c)) {
        under.left = 1;
        return;
      }
      game.floor[c] = null;
      if (under.what === "water") { game.ground[c] = ""; }
      if (under.what === "seed") { sprout(game, under.by, c, told); }
    });
  }

  // a weed that comes up late is worth nothing, so there's no use waiting for more
  function sprout(game, kind, cell, told) {
    var w = game.weeds.length < CROWD && add(game, full(game, kind) ? "ivy" : kind, cell);
    if (!w) { return; }
    w.late = true;
    told.push({ what: "sprout", id: w.id });
  }

  function full(game, kind) { return game.weeds.filter(function (w) { return w.kind === kind; }).length >= (MOST[kind] || CROWD); }

  function draw(game) {
    var all = [];
    PLANTS.forEach(function (p, i) { for (var n = 0; n < p.often; n++) { all.push(i); } });
    return pick(game, all);
  }

  // ---- hurting and healing ----------------------------------------

  function heal(game, amount) {
    var was = game.hp;
    game.hp = Math.min(game.max, game.hp + amount + (has(game, "tea") ? 1 : 0));
    return game.hp - was;
  }

  // "lured" is when the woods or another weed did it, and that leaves you a plant
  // and "helped" is when someone in your party did, for less experience
  function hurt(game, weed, amount, told, lured, helped) {
    weed.hp -= amount;
    told.push({ what: "hurt", id: weed.id, cell: weed.cell, amount: amount });
    if (weed.hp > 0) { return false; }
    game.weeds.splice(game.weeds.indexOf(weed), 1);
    if (!weed.late) {
      game.cleared++;
      earn(game, Math.round((11 + WEEDS[weed.kind].worth * 7 + (weed.big ? 12 : 0)) * (helped ? 0.6 : 1)), told);
    }
    told.push({ what: "cleared", id: weed.id, kind: weed.kind, cell: weed.cell });
    if ((lured || weed.big) && !weed.late && !plantAt(game, weed.cell)) {
      game.floor[weed.cell] = null;
      game.plants.push({ id: game.ids++, plant: draw(game), cell: weed.cell });
      told.push({ what: "left", cell: weed.cell });
    }
    // the last one that matters leaves a keepsake
    if (WEEDS[weed.kind].boss) {
      game.bosses++;
      heal(game, Math.ceil(game.max / 2));
      find(game);
    } else if ((weed.prize && !game.weeds.some(function (w) { return w.prize; })) || (game.what === "tangle" && !weed.late && !tangled(game))) { find(game); }
    return true;
  }

  /* Experience: what it's worth, up to as much again for being quick about
     it, and a bit of luck. Each level makes the next one slower to come. */
  function earn(game, worth, told) {
    var quick = Math.round(worth * Math.max(0, BRISK - game.turn) / BRISK);
    var amount = Math.max(1, worth + quick + Math.floor(roll(game) * 10) - game.level * 2);
    if (game.what === "night") { amount = Math.round(amount * 1.5); }
    game.xp += amount;
    told.push({ what: "xp", amount: amount, quick: Math.min(quick, amount) });
    while (game.xp >= LEVEL) {
      game.xp -= LEVEL;
      told.push({ what: "level", ups: grow(game) });
    }
  }

  // a level: every stat might go up by one, and one of them always does
  function grow(game) {
    var chance = CLASSES[game.kind].grows;
    var ups = STATS.filter(function (stat, i) { return roll(game) * 100 < chance[i]; });
    if (!ups.length) { ups.push(pick(game, STATS.slice(2))); }
    ups.forEach(function (stat) { game[stat]++; });
    if (ups.indexOf("max") !== -1) { game.hp++; }
    game.level++;
    if ((game.level + 1) % LEARNS === 0) { offer(game); }
    return ups;
  }

  // what hitting a weed would do: how hard, how many times, and the chance of three times that
  function forecast(game, weed) {
    return {
      hit: game.hit + (TOOLS[CLASSES[game.kind].tool].indexOf(weed.kind) !== -1 ? 1 : 0), strong: game.strong,
      times: game.speed - WEEDS[weed.kind].speed >= TWICE ? 2 : 1, crit: game.sharpened ? 100 : Math.min(100, game.skill * CRIT)
    };
  }

  // hit a weed you walk into. True if that cleared it
  function attack(game, weed, told) {
    var plan = forecast(game, weed);
    var gone = false;
    game.strong = 0;
    for (var n = 0; n < plan.times && !gone; n++) {
      var crit = roll(game) * 100 < plan.crit || game.sharpened;
      game.sharpened = false;
      if (crit) {
        told.push({ what: "crit", cell: weed.cell });
        if (has(game, "wind")) { heal(game, 1); }
      }
      gone = hurt(game, weed, (plan.hit + (n ? 0 : plan.strong)) * (crit ? 3 : 1), told);
    }
    if (!gone && !weed.late) { earn(game, 2, told); }
    return gone;
  }

  // what's in the way of leaving: a boss, or a tangle you haven't cleared
  function tangled(game) { return game.what === "tangle" && game.weeds.some(function (w) { return !w.late; }); }
  function blocked(game) { return Boolean(boss(game)) || tangled(game); }

  // three keepsakes to choose from, or as many as are left
  function find(game) {
    var left = KEEPSAKES.filter(function (id) { return !kept(game, id); });
    if (left.length) { game.gift = some(game, left, 3); }
  }

  function keep(game, id) {
    if (!game.gift || game.gift.indexOf(id) === -1) { return; }
    game.gift = null;
    game.kept.push(id);
    if (id === "clover") { game.luck += 4; }
    if (id === "feather") { game.speed += 2; }
    if (id === "bell") {
      game.party.forEach(function (f) {
        f.max += 2;
        f.hp += 2;
      });
    }
  }

  // weeds hit harder the further you get
  function strength(game, weed) { return WEEDS[weed.kind].hit + (weed.big ? 1 : 0) + Math.floor(game.wood / 7); }

  function wound(game, weed, told) {
    if (roll(game) * 100 < Math.min(60, game.luck * DODGE)) {
      told.push({ what: "dodged", cell: game.you });
      return;
    }
    harm(game, strength(game, weed), weed.kind, told);
    if (game.spines) { hurt(game, weed, game.sharp, told); }
  }

  function harm(game, amount, by, told) {
    if (game.over) { return; }
    if (has(game, "gloves") && !game.blocked) {
      game.blocked = true;
      told.push({ what: "blocked", cell: game.you });
    } else {
      var held = Math.min(game.shield, amount);
      game.shield -= held;
      game.hp = Math.max(0, game.hp - amount + held);
      told.push({ what: "wound", cell: game.you, amount: amount - held });
      if (!game.hp) {
        game.over = "lost";
        game.by = by;
      }
    }
  }

  function offer(game) {
    var able = PERKS.filter(function (p) { return p.many || !has(game, p.id); }).map(function (p) { return p.id; });
    game.offer = some(game, able, 3);
  }

  // learn one of the three skills on offer
  function learn(game, id) {
    if (!game.offer || game.offer.indexOf(id) === -1) { return; }
    game.offer = null;
    if (id === "room") { game.room++; } else { game.perks.push(id); }
  }

  // ---- your turn --------------------------------------------------

  // one step, or a hit if a weed is there. Returns what happened, or null
  function go(game, way) {
    var to = next(game.you, way);
    if (busy(game) || !walkable(game, to)) { return null; }
    var told = [];
    var weed = weedAt(game, to);
    var free = false;
    if (weed) {
      free = attack(game, weed, told) && has(game, "feet");
      if (free) { told.push({ what: "free" }); }
    } else if (game.lost && game.lost.cell === to) {
      join(game, told);
    } else if (game.floor[to] && game.floor[to].what === "vine") {
      game.floor[to] = null;
      told.push({ what: "cut", cell: to });
    } else {
      // someone in your party swaps places with you
      var friend = friendAt(game, to);
      if (friend) {
        told.push({ what: "moved", id: friend.id, from: to, to: game.you });
        friend.cell = game.you;
      }
      game.you = to;
      tread(game, told);
      if (game.over) { return told; }
      gather(game, told);
      if (to === game.exit && !blocked(game)) {
        told.push({ what: "exit", turns: game.turn });
        if (game.turn < BRISK && game.what !== "glade") { earn(game, 14, told); }
        camp(game);
        return told;
      }
    }
    if (!free) { weedsGo(game, told); }
    return told;
  }

  // the lost forager comes along, with a bit of what makes them who they are
  function join(game, told) {
    var c = CLASSES[game.lost.kind];
    var most = (c.id === "camper" ? 7 : 4) + Math.floor(game.wood / STRETCH) + (kept(game, "bell") ? 2 : 0);
    var f = { id: game.ids++, kind: game.lost.kind, cell: game.lost.cell, hp: most, max: most };
    game.party.push(f);
    game.lost = null;
    told.push({ what: "joined", id: f.id, kind: f.kind, cell: f.cell });
  }

  /* Making camp: make one of three plants stronger, rest, or blend two
     plants you're carrying into one. The first plant is one you have, if
     any can get stronger. */
  function camp(game) {
    var able = PLANTS.map(function (p, i) { return i; }).filter(function (i) { return game.ranks[i] < RANKS - 1; });
    var mine = able.filter(function (i) { return game.bag.indexOf(i) !== -1; });
    var first = some(game, mine, 1);
    game.camp = first.concat(some(game, able.filter(function (i) { return first.indexOf(i) === -1; }), 3 - first.length));
    var pairs = [];
    var calm = game.bag.filter(function (p, i) { return blends(p) && game.bag.indexOf(p) === i; });
    calm.forEach(function (a, i) { calm.slice(i + 1).forEach(function (b) { pairs.push([a, b]); }); });
    game.mixes = some(game, pairs, 1);
    game.party.forEach(function (f) {
      f.hp = Math.min(f.max, f.hp + 2);
      if (CLASSES[f.kind].id === "herbalist") { heal(game, 1); }
    });
    if (kept(game, "compass")) { heal(game, 1); }
  }

  // plants you throw or swing from don't blend, and neither does a blend
  function blends(p) { return p < PLANTS.length && !AIMED[PLANTS[p].id]; }
  var AIMED = { walnut: true, grape: true };

  // a blend is one number for both plants
  function mix(a, b) { return PLANTS.length * (a + 1) + b; }
  function parts(p) { return p < PLANTS.length ? [p] : [Math.floor(p / PLANTS.length) - 1, p % PLANTS.length]; }

  function brew(game, plant) {
    if (!game.camp || game.camp.indexOf(plant) === -1) { return; }
    game.ranks[plant]++;
    if (game.bag.length < room(game)) { game.bag.push(plant); }
    fork(game);
  }

  function rest(game) {
    if (!game.camp) { return; }
    heal(game, Math.ceil(game.max * 0.4));
    fork(game);
  }

  function blend(game, n) {
    var pair = game.camp && game.mixes[n];
    if (!pair) { return; }
    pair.forEach(function (p) { game.bag.splice(game.bag.indexOf(p), 1); });
    game.bag.push(mix(pair[0], pair[1]));
    fork(game);
  }

  // where to next: another area after a boss, the boss itself, or three paths
  function fork(game) {
    game.camp = game.mixes = null;
    var to = game.wood + 1;
    if (to % STRETCH === 0) {
      game.paths = some(game, AREAS.map(function (a, n) { return n; }).filter(function (n) { return n !== game.area; }), 2).map(function (n) { return { area: n, what: "walk" }; });
    } else if (to % STRETCH === STRETCH - 1) {
      game.paths = [{ area: game.area, what: "boss" }];
    } else {
      var all = [];
      Object.keys(PATHS).forEach(function (what) {
        if ((what === "lost" && game.party.length >= PARTY) || (what === "glade" && game.what === "glade")) { return; }
        for (var n = 0; n < PATHS[what]; n++) { all.push(what); }
      });
      game.paths = [];
      while (game.paths.length < 3) {
        var what = pick(game, all);
        all = all.filter(function (w) { return w !== what; });
        game.paths.push({ area: game.area, what: what });
      }
    }
  }

  function take(game, n) {
    var path = game.paths && game.paths[n];
    if (!path) { return; }
    game.paths = null;
    game.area = path.area;
    game.what = path.what;
    game.wood++;
    game.hp = Math.min(game.max, game.hp + 1);
    lay(game);
  }

  function wait(game) {
    if (busy(game)) { return null; }
    var told = [];
    if (kept(game, "shell")) { game.shield = Math.min(3, game.shield + 1); }
    weedsGo(game, told);
    return told;
  }

  function gather(game, told) {
    var p = game.plants.filter(function (q) { return q.cell === game.you; })[0];
    if (!p) { return; }
    if (game.bag.length >= room(game)) {
      told.push({ what: "nobag", plant: p.plant });
      return;
    }
    game.plants.splice(game.plants.indexOf(p), 1);
    game.bag.push(p.plant);
    if (game.picked.indexOf(p.plant) === -1) { game.picked.push(p.plant); }
    told.push({ what: "picked", plant: p.plant });
  }

  function power(game, plant) { return PLANTS[plant].power[game.ranks[plant]]; }

  // squares you can aim a plant at, or null if it doesn't need aiming
  function aims(game, plant) {
    if (plant >= PLANTS.length) { return null; }
    var id = PLANTS[plant].id;
    if (id === "walnut") {
      return game.weeds.filter(function (w) { return sees(game, game.you, w.cell, 5) !== -1; }).map(function (w) { return w.cell; });
    }
    if (id === "grape") {
      var steps = reach(game, game.exit, true);
      return around(game.you, power(game, plant)).filter(function (c) { return steps[c] !== undefined && clear(game, c) && apart(c, game.you) > 1 && c !== game.exit; });
    }
    return null;
  }

  // use a plant from the bag. Blueberries are quick, everything else is a turn
  function use(game, slot, cell) {
    if (busy(game) || game.bag[slot] === undefined) { return null; }
    var item = game.bag[slot];
    var at = aims(game, item);
    if (at && at.indexOf(cell) === -1) { return null; }
    game.bag.splice(slot, 1);
    var told = [{ what: "used", plant: item }];
    parts(item).forEach(function (plant) { work(game, plant, cell, told); });
    if (PLANTS[item] !== PLANTS[index("blueberry")] && !game.over) { weedsGo(game, told); }
    return told;
  }

  // what each plant does
  function work(game, plant, cell, told) {
    var id = PLANTS[plant].id;
    var much = power(game, plant);
    if (id === "strawberry" || id === "dandelion" || id === "blueberry") { heal(game, much); }
    if (id === "raspberry") { game.strong += much; }
    if (id === "rosehip") { game.shield += much; }
    if (id === "pear") {
      game.spines = 6;
      game.sharp = much;
    }
    if (id === "clover") { game.mend = much; }
    if (id === "violet") { game.hidden = much; }
    if (id === "chicory") { game.haste = much + 1; }
    if (id === "nettle") {
      // the last rank stings two squares out
      around(game.you, game.ranks[plant] === RANKS - 1 ? 2 : 1).forEach(function (c) {
        var w = weedAt(game, c);
        if (w) { hurt(game, w, much, told); }
      });
    }
    if (id === "leek") {
      game.weeds.slice().sort(function (a, b) { return apart(b.cell, game.you) - apart(a.cell, game.you); }).forEach(function (w) {
        if (apart(w.cell, game.you) > 3 || WEEDS[w.kind].boss) { return; }
        w.marks = [];
        w.rest = 1;
        var from = w.cell;
        for (var n = 0; n < much; n++) { drift(game, w, -1); }
        moved(w, from, told);
        if (w.cell !== from) { snag(game, w, told); }
      });
    }
    if (id === "walnut") { hurt(game, weedAt(game, cell), much + (has(game, "aim") ? 2 : 0), told); }
    if (id === "grape") {
      game.you = cell;
      tread(game, told);
      gather(game, told);
    }
  }

  // ---- the weeds' turn --------------------------------------------

  // one square nearer to you, or further away
  // to you or whoever in your party is closer
  function drift(game, w, sign) {
    var steps = reach(game, prey(game, w), true);
    var best = w.cell;
    var here = steps[w.cell] * sign;
    [0, 1, 2, 3].forEach(function (way) {
      var to = next(w.cell, way);
      if (clear(game, to) && to !== game.exit && steps[to] * sign < here) {
        best = to;
        here = steps[to] * sign;
      }
    });
    w.cell = best;
  }

  // the closest of you and your party, and you if it's even
  function prey(game, w) {
    var best = game.you;
    game.party.forEach(function (f) { if (apart(w.cell, f.cell) < apart(w.cell, best)) { best = f.cell; } });
    return best;
  }

  var FLOODS = 4;      // how far away hemlock can flood
  function rooted(w) { return w.kind === "pokeweed" || w.kind === "hemlock" || Boolean(WEEDS[w.kind].boss); }

  function moved(w, from, told) { if (w.cell !== from) { told.push({ what: "moved", id: w.id, from: from, to: w.cell }); } }

  /* What a weed could do from here, for anyone who asks: the squares it
     can step to, and the ones it can hit next. */
  function range(game, w) {
    var steps = rooted(w) ? [] : [0, 1, 2, 3].map(function (way) { return next(w.cell, way); }).filter(function (c) {
      return clear(game, c) && c !== game.exit;
    });
    var hits = [];
    if (w.kind === "hemlock") { game.ground.forEach(function (g, c) { if (apart(c, w.cell) <= FLOODS) { hits.push(c); } }); }
    else { [w.cell].concat(steps).forEach(function (from) {
      if (w.kind === "nightshade" || WEEDS[w.kind].boss) { if (from === w.cell) { hits = around(from, w.kind === "nightshade" ? 1 : SIZE); } return; }
      for (var way = 0; way < 4; way++) { hits = hits.concat(line(game, from, way, w.kind === "ivy" ? 1 : w.kind === "pokeweed" ? 5 : 3)); }
    }); }
    return { steps: steps, hits: hits.filter(function (c) { return c !== w.cell && !game.ground[c]; }) };
  }

  // the squares a weed would mark from where it is, or none if it can't get anyone
  function threat(game, w) {
    if (WEEDS[w.kind].boss) { return loom(game, w); }
    if (w.kind === "hemlock") {
      // your square and the ones either side of it
      var side = Math.floor(roll(game) * 2);
      return apart(w.cell, game.you) > FLOODS ? [] : [game.you, next(game.you, side), next(game.you, side + 2)].filter(function (c) { return walkable(game, c) && c !== w.cell; });
    }
    var found = [];
    [game.you].concat(game.party.map(function (f) { return f.cell; })).forEach(function (c) {
      if (found.length) { return; }
      if (w.kind === "ivy") { found = apart(w.cell, c) === 1 ? [c] : []; return; }
      if (w.kind === "nightshade") { found = around(w.cell, 1).indexOf(c) !== -1 ? around(w.cell, 1) : []; return; }
      var far = w.kind === "pokeweed" ? 5 : 3;
      var way = sees(game, w.cell, c, far);
      found = way === -1 ? [] : line(game, w.cell, way, far);
    });
    return found;
  }

  /* Bosses take turns: one attack, then another, then a breath. Once one is
     half cleared, it stops taking the breath. */
  function loom(game, w) {
    var you = game.you;
    var marks;
    w.beat = ((w.beat || 0) + 1) % 3;
    if (!w.beat && w.hp * 2 <= w.full) { w.beat = 1; }
    if (!w.beat) { return []; }
    if (w.kind === "sumac") {
      // three rows across you, then three columns
      marks = game.ground.map(function (g, c) { return c; }).filter(function (c) {
        return w.beat === 1 ? Math.abs(Math.floor(c / SIZE) - Math.floor(you / SIZE)) < 2 : Math.abs(c % SIZE - you % SIZE) < 2;
      });
    } else if (w.kind === "manchineel") {
      // apples drop on you and all over, then all around the tree
      marks = w.beat === 1 ? [you].concat(some(game, game.ground.map(function (g, c) { return c; }).filter(function (c) { return c !== you; }), 20)) : around(w.cell, 2);
    } else {
      // everything around you, then a cross through you
      marks = w.beat === 1 ? around(you, 1).concat(you) : [0, 1, 2, 3].reduce(function (all, n) { return all.concat(line(game, you, n, 8)); }, [you]);
    }
    return marks.filter(function (c) { return c !== w.cell && game.ground[c] !== "tree"; });
  }

  function strike(game, w, told) {
    var marks = w.marks;
    w.marks = [];
    told.push({ what: "strike", id: w.id, marks: marks });
    if (w.kind === "sandbur") {
      // it rolls until it bumps into someone
      for (var i = 0; i < marks.length; i++) {
        if (!walkable(game, marks[i])) { return; }
        var met = weedAt(game, marks[i]);
        if (marks[i] === game.you) { wound(game, w, told); return; }
        if (met) { hurt(game, met, 1, told, true); return; }
        if (friendAt(game, marks[i])) { bruise(game, friendAt(game, marks[i]), strength(game, w), told); return; }
        if (game.lost && game.lost.cell === marks[i]) { return; }
        told.push({ what: "moved", id: w.id, from: w.cell, to: marks[i] });
        cover(game, w.cell, "burs", w.kind, told);
        w.cell = marks[i];
        snag(game, w, told);
        if (w.hp <= 0) { return; }
      }
      return;
    }
    marks.forEach(function (c) {
      var met = weedAt(game, c);
      if (c === game.you && !game.over) { wound(game, w, told); }
      else if (met && met !== w) { hurt(game, met, strength(game, w), told, true); }
      else if (friendAt(game, c)) { bruise(game, friendAt(game, c), strength(game, w), told); }
    });
    change(game, w, marks, told);
  }

  // what an attack does to the woods, once it has landed
  function change(game, w, marks, told) {
    if (game.over) { return; }
    var end = marks[marks.length - 1];
    if (w.kind === "pokeweed" && end !== game.you) { cover(game, end, "seed", w.kind, told); }
    if (w.kind === "hemlock") {
      marks.forEach(function (c) { flood(game, c, told); });
      w.rest = 1;
    }
    if (w.kind === "sumac") { some(game, marks, 5).forEach(function (c) { flood(game, c, told); }); }
    if (w.kind === "manchineel") { some(game, marks, 6).forEach(function (c) { cover(game, c, "poison", w.kind, told); }); }
    if (w.kind === "nightshade" || (w.kind === "hogweed" && w.beat === 1)) {
      marks.forEach(function (c) {
        cover(game, c, "poison", w.kind, told);
        wither(game, c, told);
      });
    }
    if (w.kind === "hogweed" && w.beat === 2) {
      // it knocks down the trees at the ends of the cross
      marks.forEach(function (c) {
        for (var way = 0; way < 4; way++) {
          var to = next(c, way);
          if (game.ground[to] === "tree" && (to % SIZE === marks[0] % SIZE || Math.floor(to / SIZE) === Math.floor(marks[0] / SIZE))) {
            game.ground[to] = "";
            told.push({ what: "ground", kind: "felled", cell: to });
          }
        }
      });
    }
  }

  // one step nearer. Ivy leaves a vine behind on every other step
  function creep(game, w, told) {
    var from = w.cell;
    drift(game, w, 1);
    if (w.cell === from) { return; }
    moved(w, from, told);
    if (w.kind === "ivy") {
      w.odd = !w.odd;
      if (w.odd) { cover(game, from, "vine", w.kind, told); }
    }
    snag(game, w, told);
  }

  // someone in your party gets hurt, and might have to go home
  function bruise(game, f, amount, told) {
    f.hp -= amount;
    told.push({ what: "bruised", cell: f.cell, amount: amount });
    if (f.hp > 0) { return; }
    game.party.splice(game.party.indexOf(f), 1);
    told.push({ what: "fell", id: f.id, kind: f.kind, cell: f.cell });
  }

  /* Your party goes right after you, on its own. They get out of the way of
     marked squares first, hit a weed if they can reach one, and otherwise
     walk toward one that's near, or stay close to you. */
  function partyGoes(game, told) {
    var hot = {};
    game.weeds.forEach(function (w) { w.marks.forEach(function (c) { hot[c] = true; }); });
    function safe(c) { return clear(game, c) && c !== game.exit && !hot[c] && !(game.floor[c] && (game.floor[c].what === "burs" || game.floor[c].what === "poison")); }
    function step(f, to) {
      told.push({ what: "moved", id: f.id, from: f.cell, to: to });
      f.cell = to;
      if (game.floor[to]) { game.floor[to] = null; }
    }
    game.party.forEach(function (f) {
      var c = CLASSES[f.kind];
      var ways = [0, 1, 2, 3].map(function (way) { return next(f.cell, way); });
      if (hot[f.cell]) {
        var out = ways.filter(safe);
        if (out.length) { step(f, pick(game, out)); return; }
      }
      for (var n = 0; n < (c.id === "runner" ? 2 : 1); n++) {
        var near = game.weeds.filter(function (w) { return c.id === "thrower" ? sees(game, f.cell, w.cell, 4) !== -1 : apart(f.cell, w.cell) === 1; })
          .sort(function (a, b) { return a.hp - b.hp; })[0];
        if (near) {
          told.push({ what: "helped", id: f.id, from: f.cell, to: near.cell });
          hurt(game, near, c.hit + (TOOLS[c.tool].indexOf(near.kind) !== -1 ? 1 : 0) + (kept(game, "bell") ? 1 : 0), told, false, true);
          return;
        }
        var goal = game.weeds.filter(function (w) { return apart(w.cell, game.you) < 5; }).sort(function (a, b) { return apart(a.cell, f.cell) - apart(b.cell, f.cell); })[0];
        goal = goal ? goal.cell : apart(f.cell, game.you) > 2 ? game.you : -1;
        if (goal === -1) { return; }
        var steps = reach(game, goal, true);
        var to = [0, 1, 2, 3].map(function (way) { return next(f.cell, way); }).filter(function (c) { return safe(c) && steps[c] < steps[f.cell]; })[0];
        if (to === undefined) { return; }
        step(f, to);
      }
    });
  }

  function weedsGo(game, told) {
    partyGoes(game, told);
    if (game.mend) {
      game.mend--;
      heal(game, 1);
    }
    if (game.haste > 1) {
      game.haste--;
      return;
    }
    game.haste = 0;
    game.turn++;
    game.weeds.slice().forEach(function (w) {
      if (game.over || game.weeds.indexOf(w) === -1) { return; }
      if (w.marks.length) {
        var missed = !w.marks.some(function (c) { return c === game.you || friendAt(game, c); });
        strike(game, w, told);
        // ivy that grabs at nothing comes after you
        if (w.kind === "ivy" && missed && w.hp > 0 && !game.over && !game.hidden) { creep(game, w, told); }
        return;
      }
      if (w.rest) { w.rest--; return; }
      if (game.hidden) { return; }
      w.marks = threat(game, w);
      if (WEEDS[w.kind].boss && !w.marks.length) { cover(game, pick(game, open(game, 2)), "seed", "ivy", told); }
      if (w.marks.length || rooted(w)) { return; }
      if (w.kind === "nightshade" && game.turn % 2) { return; }
      creep(game, w, told);
      if (w.hp > 0 && w.kind !== "nightshade") { w.marks = threat(game, w); }
    });
    if (game.hidden) { game.hidden--; }
    if (game.spines) { game.spines--; }
    if (!game.over) { age(game, told); }
    if (game.over) { return; }
    // the water keeps rising, and stays
    if (game.what === "flood" && game.turn > 3 && game.turn % 2) { some(game, open(game, 1), 2).forEach(function (c) { flood(game, c, told, 99); }); }
    // staying too long lets more of them up, and sooner the further you get
    if (game.turn % Math.max(6, EXTRA - Math.floor(game.wood / 4)) === 0 && game.what !== "glade") {
      sprout(game, pick(game, AREAS[game.area].from.slice(0, game.wood + 1)), pick(game, open(game, 4)), told);
    }
  }

  function score(game) {
    return game.wood * 20 + game.cleared * 5 + game.picked.length * 3 + game.bosses * 30;
  }

  return {
    SIZE: SIZE, CELLS: CELLS, STRETCH: STRETCH, AREAS: AREAS, KEEPSAKES: KEEPSAKES, RANKS: RANKS, PLANTS: PLANTS, WEEDS: WEEDS, CLASSES: CLASSES, STATS: STATS, TOOLS: TOOLS, LEVEL: LEVEL, DODGE: DODGE,
    next: next, apart: apart, weedAt: weedAt, reach: reach, start: start, go: go, wait: wait, aims: aims, use: use,
    learn: learn, brew: brew, rest: rest, blend: blend, parts: parts, mix: mix, keep: keep, take: take, busy: busy, room: room, boss: boss, blocked: blocked, friendAt: friendAt, range: range, strength: strength, forecast: forecast, score: score
  };
})();
