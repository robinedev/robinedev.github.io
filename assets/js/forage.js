/* =============================================================
   Forage, the page. Draws the woods, takes your keys and taps, and
   keeps your game, best score and field guide in localStorage. The rules
   live in forage-rules.js. Nothing here touches the network.
   ============================================================= */
(function () {
  "use strict";

  var root = document.getElementById("forage");
  if (!root || typeof Forage === "undefined") { return; }

  var G = Forage;
  var KEY = "forage-woods";

  /* What each plant is called, what it does here, and something true about
     it. # is its power, which goes up when you make it stronger. In the
     order of PLANTS in the rules. */
  var PLANTS = [
    ["strawberry", "red", "heals #", "The \u201cseeds\u201d on the outside are the real fruits, each with its own tiny seed tucked inside."],
    ["raspberry", "red", "next hit does # more", "It comes away hollow like a little hat, because its core stays behind on the plant. A blackberry keeps its core."],
    ["rose hip", "red", "blocks the next # damage", "This is what a wild rose turns into once the petals drop. It\u2019s full of vitamin C, and it hangs around into winter."],
    ["prickly pear", "red", "weeds that hit you take #, for 6 turns", "You can eat the pads and the fruit, as long as every last spine comes off first."],
    ["clover", "green", "heals 1 a turn, for # turns", "Red clover blossoms are lovely in a salad, and they dry well for tea."],
    ["nettle", "green", "# damage to everything around you", "It stings right up until you blanch or dry it, and then it\u2019s as friendly as spinach."],
    ["wild leek", "green", "pushes weeds near you back # squares", "It smells like onion and garlic had a baby, and it takes 5 to 7 years to flower, so take only a few leaves."],
    ["violet", "blue", "hides you for # turns", "The leaves and the flowers are both edible, and the flowers make a jelly."],
    ["blueberry", "blue", "heals # without using your turn", "Blueberries are native to North America, and that dusty coat is a wax they make themselves."],
    ["chicory", "blue", "gives you # extra turns", "People have been roasting the root and brewing it in place of coffee for centuries."],
    ["wild grape", "blue", "swing up to # squares away", "It climbs by curling its tendrils around everything, and the young leaves are as good to eat as the fruit."],
    ["black walnut", "gold", "throw it down a line for #", "There\u2019s a sweet nut in there, guarded by a husk that stains your hands and whatever you\u2019re wearing."],
    ["dandelion", "gold", "heals #", "You can eat the flowers, the leaves, and the root, which is a lot to ask of a lawn weed."]
  ];

  // the same for the weeds: a name, a tone, how it fights, and why to leave it be
  var WEEDS = {
    ivy: ["Poison ivy", "green", "It follows you around like it\u2019s lonely, and trails vines you\u2019ll have to cut through.", "Its oil gives most people an itchy rash, so it\u2019s best admired from over there."],
    pokeweed: ["Pokeweed", "red", "It spits berries in a straight line and leaves a seed where the last one lands. Stomp on that seed before it grows up!", "The berries look like tiny grapes, and they\u2019re poisonous."],
    sandbur: ["Sandbur", "gold", "It tumbles 3 squares in a line and sheds burs along the way, which hurt to step on.", "Those spiny burs will hitch a ride on anything that walks by."],
    hemlock: ["Water hemlock", "blue", "It never leaves its spot, but it floods whatever you\u2019re standing on. The water drains away after a while.", "It looks a lot like wild carrot, and it\u2019s one of the most poisonous plants in North America."],
    nightshade: ["Nightshade", "blue", "It takes its sweet time, then bursts in every direction, which poisons the ground and withers any plants nearby.", "The berries are dark, shiny, and poisonous."],
    hogweed: ["Giant hogweed", "green", "It poisons the ground around you, then swings in a big cross that knocks trees over. Once it\u2019s down to half health, it stops taking breaks.", "Its sap can burn your skin in the sun, so nobody invites it to picnics."],
    sumac: ["Poison sumac", "red", "It sweeps three rows, then three columns, and leaves the ground flooded behind it. Once it\u2019s down to half health, it stops taking breaks.", "It grows in swamps, and it gives the same kind of itchy rash as poison ivy."],
    manchineel: ["Manchineel", "gold", "It drops apples all over the place, then lashes out at anyone standing close. Once it\u2019s down to half health, it stops taking breaks.", "It grows on beaches in Florida, and its fruit and sap are so toxic that you shouldn\u2019t even stand under it in the rain."]
  };

  /* What the first wood teaches. Each one shows once, when it comes up,
     and never again. Later woods only introduce what's new in them. */
  var LESSONS = {
    walk: ["Go on, grab a plant!", "Use the arrow keys or tap a square to wander over. You take a turn, and then the weeds take theirs."],
    bag: ["Into the bag it goes", "Tap it whenever you\u2019re in a pinch. Here\u2019s what this one does: "],
    weed: ["You\u2019ve got company", "Walk right into a weed to give it a whack. "],
    marks: ["Scoot off the stripes!", "Striped squares get hit next turn, and the weeds don\u2019t check who\u2019s standing there."],
    lure: ["Here\u2019s a sneaky one", "If you move so another weed ends up on the stripes, it takes the hit instead of you, and drops a plant if that finishes it."],
    vine: ["Ivy leaves a mess", "Its vines block the path, and snipping through one takes up your turn."],
    earn: ["One less weed!", "That filled up your experience bar a little, and you\u2019ll earn more when you\u2019re quick about it."],
    level: ["", "What goes up is part luck and part who you are. Skill lands big critical hits, speed gets you a second swing at slow weeds, and luck helps you dodge."],
    leave: ["See that sign?", "It\u2019s the way out whenever you\u2019re ready. You can tiptoe past the weeds, but clearing them makes you stronger for later."],
    look: ["Take a look around", "Tap a far-off weed to see where it\u2019s able to go. If you\u2019d rather wait a turn, tap yourself or press space."]
  };

  // for turns when nothing much happened
  var QUIET = [
    "Nobody\u2019s rushing you. You can even stay put for a turn by tapping yourself or pressing space.",
    "It\u2019s suspiciously peaceful out here.",
    "A bird is judging your route, but it won\u2019t say why.",
    "Your bag smells like leaves, which means the trip is going well."
  ];

  // each forager: a name, a coat, a tool, and what sets them apart
  var CLASSES = {
    herbalist: ["herbalist", "green", "Steeps a mean cup of tea, so healing plants give 1 more."],
    woodcutter: ["woodcutter", "red", "Swings the hardest, with the fewest hearts to spare."],
    runner: ["trail runner", "blue", "So quick that clearing a weed doesn\u2019t use up a turn."],
    gardener: ["gardener", "teal", "Has deep pockets, with room for one more plant."],
    camper: ["camper", "gold", "Packed for everything, and has the most hearts."],
    thrower: ["nut thrower", "brown", "Has great aim, and throws a walnut like they mean it."]
  };
  var TOOLS = { sickle: "sickle", hatchet: "hatchet", stick: "digging stick" };
  var STATS = { max: "health", hit: "strength", skill: "skill", speed: "speed", luck: "luck" };

  var PERKS = {
    room: ["bigger bag", "there\u2019s always room for one more plant"],
    tea: ["strong tea", "steeped a little longer, so healing plants give 1 more"],
    feet: ["light feet", "you\u2019re so quick that clearing a weed doesn\u2019t use your turn"],
    aim: ["good aim", "your walnuts land for 2 more"],
    gloves: ["thick gloves", "the first hit in every wood bounces right off"],
    boots: ["tall boots", "stomp through burs and poisoned ground without a scratch"],
    eye: ["keen eye", "you\u2019ll spot one more plant in every wood"],
    wind: ["second wind", "every critical hit perks you up by 1"]
  };

  // the areas, by id: a name, and what it's like there
  var PLACES = {
    meadow: ["the meadow", "It\u2019s all sunshine and tall grass, and most of the grass wants something from you."],
    creek: ["the creek", "Everything is a little damp here, and the hemlock would like it damper."],
    birches: ["the birch wood", "The trees grow in tidy rows, so somebody shooting berries can see a long way."],
    bog: ["the bog", "It gurgles when nobody\u2019s talking, and there\u2019s nightshade in the quiet parts."],
    forest: ["the old forest", "Every weed you\u2019ve met has a cousin in here."],
    shore: ["the shore", "There\u2019s a nice breeze, burs in the sand, and an apple tree you should leave alone."]
  };

  // what can be going on in a wood: a name, and what you're in for
  var SCENES = {
    walk: ["a quiet path", "The usual weeds, and nothing up their sleeves."],
    brawl: ["the overgrown patch", "Some of the weeds in here got huge, and they\u2019re sitting on a keepsake."],
    tangle: ["the tangle", "It\u2019s grown shut behind you, and it won\u2019t open until every weed is gone. There\u2019s a keepsake in it for you."],
    flood: ["the rising water", "It\u2019s coming up fast and it won\u2019t go back down, but there are more plants to grab on your way."],
    night: ["the night walk", "You can only see what\u2019s close to you, and you learn half again as fast from being brave about it."],
    lost: ["somebody\u2019s calling", "Another forager is stuck in there. If you get to them, they\u2019ll come along with you!"],
    glade: ["a sunny glade", "There isn\u2019t a weed in sight, so catch your breath and get some health back."]
  };

  var KEEPSAKES = {
    acorn: ["acorn charm", "you start every wood ready to block 2 damage"],
    compass: ["brass compass", "every camp heals you 1 more"],
    whetstone: ["whetstone", "your first swing in every wood is a critical hit"],
    clover: ["four-leaf clover", "you\u2019re luckier by 4"],
    shell: ["snail shell", "waiting a turn lets you block 1 damage, and it adds up to 3"],
    feather: ["blue feather", "you\u2019re faster by 2"],
    pouch: ["seed pouch", "a plant turns up in your bag at the start of every wood"],
    pinecone: ["lucky pinecone", "weeds start every wood with 1 less health"],
    bell: ["little bell", "everyone in your party gets 2 more hearts and hits for 1 more"]
  };

  var el = {};
  ["wood", "score", "sound", "stats", "board", "panel", "actions", "bag", "guide"].forEach(function (id) {
    el[id] = document.getElementById("fg-" + id);
  });

  var saved = load();
  var game = null;     // null while you choose who to be
  var cells;           // the squares, for the ground and the marks on it
  var nodes = {};      // the element for each plant and weed, by id
  var you;
  var NETTLE = 5;
  var aiming = -1;     // the bag slot you're about to use, or -1
  var peek = 0;        // the weed whose range is showing, by id
  var pops = {};       // how many words are floating up from each square
  var shown = {};      // the level and experience on the bar
  var turns = 0;       // counts your moves, so an old one can't finish late

  // ---- what we remember -------------------------------------------

  function load() {
    var data = {};
    try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    function count(name, most) { return Math.min(most, Math.max(0, Math.floor(Number(data[name]) || 0))); }
    return {
      game: data.game && typeof data.game === "object" ? data.game : null,
      best: count("best", 1e6),
      far: count("far", 1e4),
      found: (Array.isArray(data.found) ? data.found : []).filter(function (p, i, all) { return PLANTS[p] && all.indexOf(p) === i; }),
      told: (Array.isArray(data.told) ? data.told : []).filter(function (k) { return Object.keys(LESSONS).indexOf(k) !== -1; }),
      sound: Boolean(data.sound)
    };
  }

  function save() {
    saved.game = game && !game.over ? game : null;
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
  }

  // ---- drawing ----------------------------------------------------

  var STROKE = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

  function svg(body) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + body + "</svg>"; }

  /* The plants, each in a 24 by 24 box. All of them are edible and foraged
     in North America. Stems and leaves have a class of their own, so they
     stay green. */
  var STEM = '<path class="fg-green" d="M12 23.5V';
  function around(count, shape) {
    var out = "";
    for (var i = 0; i < count; i++) { out += '<g transform="rotate(' + 360 / count * i + ' 12 9.5)">' + shape + "</g>"; }
    return out;
  }
  var LEAF = "l3-.8 1-1.6 2.6 0 .6-1.7 2.4-.3-3.2-2.6-2.4.7-1.4-1.1-2 1.4-1.4-.2z";
  var CUT = 'fill="none" stroke-width="1.2" stroke-linecap="round"';
  var BERRY = '<circle class="fg-ring" fill="currentColor" r="2.7" ';
  function berries(spots) {
    return spots.map(function (at) { return BERRY + 'cx="' + at[0] + '" cy="' + at[1] + '"/>'; }).join("");
  }
  // in the order of PLANTS in the rules
  var ART = [
    // strawberry
    '<path fill="currentColor" d="M12 23.5C6.5 20.5 3.5 15.5 4.2 11c.5-3 4.3-4.5 7.8-3 3.5-1.5 7.3 0 7.8 3 .7 4.5-2.3 9.5-7.8 12.5z"/>' +
      '<path class="fg-cut" d="M8.5 12.5v1M12 11.5v1M15.5 12.5v1M10.2 16v1M13.8 16v1M12 19.5v.8" ' + CUT + '/>' +
      '<path class="fg-green" fill="currentColor" d="M12 9.5L9.5 7l-4.3.8 2.3-3.6L11 4.5V1h2v3.5l3.5-.3 2.3 3.6-4.3-.8z"/>',
    // raspberry
    berries([[7.5, 10], [12, 9.5], [16.5, 10], [5.8, 13.8], [10, 13.6], [14, 13.6], [18.2, 13.8], [8, 17.4], [12, 17.4], [16, 17.4], [10.2, 21], [13.8, 21]]) +
      '<path class="fg-green" fill="currentColor" d="M12 9.5L9.5 7l-4.3.8 2.3-3.6L11 4.5V1h2v3.5l3.5-.3 2.3 3.6-4.3-.8z"/>',
    // rose hip
    '<path class="fg-green" d="M12 11C12 6 13.5 3 17 .8" ' + STROKE + ' stroke-width="1.6"/>' +
      '<path class="fg-green" fill="currentColor" d="M13 6C9 7 5 5 4 .8 8.5 0 12 2 13 6z"/>' +
      '<path fill="currentColor" d="M12 8c4 0 6.5 2.6 6.5 6 0 3-2 5.3-4.5 6l1.5 3.3-2.3-1L12 24l-1.2-1.7-2.3 1L10 20c-2.5-.7-4.5-3-4.5-6 0-3.4 2.5-6 6.5-6z"/>' +
      '<path class="fg-cut" d="M8.5 14c0-1.7 1-3 2.5-3.3" ' + CUT + '/>',
    // prickly pear
    '<path fill="currentColor" d="M12 7.5c4.5 0 7.5 3.5 7.5 8S16.5 23.5 12 23.5 4.5 20 4.5 15.5s3-8 7.5-8zM10.3 6.800C9.3 3.5 10 .8 12 .8s2.7 2.7 1.7 6zM6.800 8.800C4 7.5 3 5 4.5 3.7s3.800 0 4.600 3.3zM17.2 8.800c2.800-1.3 3.800-3.800 2.3-5.100s-3.800 0-4.600 3.3z"/>' +
    '<path class="fg-cut" d="M9 12l1 1M15 12l-1 1M12 15.5v1.3M7.800 17l1 .8M16.2 17l-1 .8M10.3 20.3l.7-.8M13.7 20.3l-.7-.8" ' + CUT + '/>',
    // clover, three leaves with a pale chevron on each
    '<path d="M12 12c.5 4 .2 7.5-2.5 11" ' + STROKE + ' stroke-width="1.8"/>' +
      [0, 118, -118].map(function (turn) {
        return '<g transform="rotate(' + turn + ' 12 12)"><path fill="currentColor" d="M12 12C5.5 9 5 3.5 7.6 1.6c1.800-1.200 3.900-.3 4.400 1.700.5-2 2.6-2.900 4.400-1.700C19 3.5 18.5 9 12 12z"/>' +
          '<path class="fg-cut" d="M8.6 6.800L12 4.900l3.400 1.900" ' + CUT + '/></g>';
      }).join(""),
    // nettle
    STEM + '6" ' + STROKE + ' stroke-width="1.6"/>' +
      '<path fill="currentColor" d="M12 0l1.4 2.2 1.5.6-.3 1.6 1 1.3-1.3 1L12 9 9.7 6.7l-1.3-1 1-1.3-.3-1.6 1.5-.6z"/>' +
      ['translate(12 14.5)', 'translate(12 14.5) scale(-1 1)', 'translate(12 22) scale(.86)', 'translate(12 22) scale(-.86 .86)'].map(function (move) {
        return '<path fill="currentColor" transform="' + move + '" d="M0 0' + LEAF + '"/>';
      }).join(""),
    // wild leek
    '<path fill="currentColor" d="M11.3 19C5 15 2.5 8 5.5 1c5 4 7.3 11 5.8 18zM12.7 19c6.3-4 8.8-11 5.8-18-5 4-7.3 11-5.8 18z"/>' +
      '<path class="fg-cut" d="M6.5 4.5c1.5 4 3 8 4.2 11M17.5 4.5c-1.5 4-3 8-4.2 11" ' + CUT + '/>' +
      '<path class="fg-pale" d="M12 16.5c2.3 1.5 3 3 2.6 4.5-.4 1.3-1.3 2-2.6 2s-2.2-.7-2.6-2c-.4-1.5.3-3 2.6-4.5z"/>',
    // violet
    STEM + '12" ' + STROKE + ' stroke-width="1.6"/>' +
      '<path class="fg-green" fill="currentColor" d="M12 23c-1-4-6-5-8-2.5C6 23.5 9 24 12 23z"/>' +
      around(5, '<path fill="currentColor" d="M12 9.5C8.2 6.5 8.4 1 12 .6c3.6.4 3.8 5.9 0 8.9z"/>') +
      '<circle class="fg-eye" cx="12" cy="9.5" r="2"/>',
    // blueberry
    '<path class="fg-green" fill="currentColor" d="M12 8C7 8.5 3.5 6 3 1.2 8 .8 11.5 3.2 12 8zM12.5 7.5c.5-3.7 3.2-5.7 7.5-5.5-.3 4-3 6-7.5 5.5z"/>' +
      '<circle cx="7" cy="12.5" r="5" fill="currentColor"/><circle cx="17" cy="12.5" r="5" fill="currentColor"/>' +
      '<circle class="fg-ring" cx="12" cy="18" r="5.5" fill="currentColor"/>' +
      '<path class="fg-cut" d="M12 15.5l.7 1.7 1.8.2-1.3 1.2.4 1.8-1.6-.9-1.6.9.4-1.8-1.3-1.2 1.8-.2z" ' + CUT + '/>',
    // chicory
    STEM + '12" ' + STROKE + ' stroke-width="1.6"/>' +
      '<path class="fg-green" fill="currentColor" d="M12 22.5c1-4 5-5.5 8-3.5-2 3.5-5 4.5-8 3.5z"/>' +
      around(9, '<path fill="currentColor" d="M12 9.5L9.9 1.5l1-.9 1.1.9 1.1-.9 1 .9z"/>') +
      '<circle class="fg-eye" cx="12" cy="9.5" r="1.8"/>',
    // grape
    '<path d="M12 7V1" ' + STROKE + ' stroke-width="1.8"/><path fill="currentColor" d="M12.5 5c.5-3.5 4-5 8.5-3.5-1 3.5-4.5 5-8.5 3.5z"/>' +
    berries([[5, 9], [9.7, 9], [14.3, 9], [19, 9], [7.3, 13.2], [12, 13.2], [16.7, 13.2], [9.7, 17.4], [14.3, 17.4], [12, 21.3]]),
    // walnut
    '<path fill="currentColor" d="M12 5c6 0 9.5 3.800 9.5 9S17.5 23 12 23s-9.5-3.800-9.5-9S6 5 12 5zM12.5 4C13 1.5 15.5.3 19 1c-1 3-3.5 4-6.5 3z"/>' +
    '<path class="fg-cut" d="M12 5.5c-1.3 3 1.3 5.5 0 8.5s1.3 5.5 0 8.5M8.5 8c-3 1.5-1 4-3 6M8.5 20c-1.5-1 .5-2.5-1-4M15.5 8c3 1.5 1 4 3 6M15.5 20c1.5-1-.5-2.5 1-4" ' + CUT + '/>',
    // dandelion
    STEM + '12" ' + STROKE + ' stroke-width="1.5"/>' +
    '<path class="fg-green" fill="currentColor" d="M12 23.5l-3-3.2-2 .4-.6-2-2.6-.3 1.2 3.6 3 1.5zM12 23.5l3-3.2 2 .4.6-2 2.6-.3-1.2 3.6-3 1.5z"/>' +
    around(12, '<path fill="currentColor" d="M12 9.5L10.6 1.5l1.4-1.3 1.4 1.3z"/>') +
    '<circle class="fg-cut" cx="12" cy="9.5" r="3.4" fill="none" stroke-width="1" stroke-dasharray="1.4 1.3"/>'
  ];

  // and what to leave alone
  var POISON = {
    pokeweed: '<path d="M5 2c6-.5 9 3 9 9v11" ' + STROKE + ' stroke-width="1.8"/>' +
      '<path fill="currentColor" d="M14 14c1-4 4-5.500 8-5 0 4-3.500 6.500-8 5z"/>' +
      [[13.5, 5.5], [9.5, 6.5], [13, 10], [8.5, 11], [12, 14.5], [8.5, 15.5], [10.5, 19.2]].map(function (at) {
        return '<circle class="fg-ring" fill="currentColor" r="2.6" cx="' + at[0] + '" cy="' + at[1] + '"/>';
      }).join(""),
    ivy: '<path d="M12 13v10" ' + STROKE + ' stroke-width="1.8"/>' +
      '<path fill="currentColor" d="M12 13.500C8 10 8 5 12 .5c4 4.500 4 9.500 0 13zM11 14.500c-1 4.500-5 6-10 4.500.5-2 1.200-2.700 2.200-3.300-.5-1-.4-1.700.1-2.700 3.500-1.500 6-1 7.700 1.500zM13 14.500c1 4.500 5 6 10 4.500-.5-2-1.200-2.700-2.200-3.300.5-1 .4-1.700-.1-2.700-3.500-1.500-6-1-7.700 1.500z"/>' +
      '<path class="fg-cut" d="M12 4v7M4.500 17l4.500-1.300M19.500 17L15 15.700" ' + CUT + '/>',
    nightshade: '<path fill="currentColor" d="M12 1l2.200 4.300 4.800-.8-2.200 4.300 3.200 3.400-4.700.6L12 17l-3.300-4.200-4.700-.6 3.200-3.400L5 4.500l4.800.8z"/>' +
      '<circle class="fg-ring" cx="12" cy="13.500" r="7.500" fill="currentColor"/>' +
      '<path class="fg-cut" d="M8 13c.3-2 1.500-3.200 3.300-3.500" ' + CUT + '/>',
    sandbur: '<path d="M12 1v22M1 12h22M4.200 4.200l15.600 15.600M19.800 4.200L4.200 19.800M7.600 1.800l8.800 20.400M16.400 1.800L7.600 22.200M1.800 7.600l20.400 8.800M1.800 16.400l20.400-8.800" ' + STROKE + ' stroke-width="1.300"/>' +
      '<circle cx="12" cy="12" r="6.500" fill="currentColor"/><path class="fg-cut" d="M9.500 10.500l1 1M14 9.500l-.8 1.200M10.500 14.500l1-1M14.500 14l-1.200-.6" ' + CUT + '/>',
    hemlock: '<path d="M12 18V8M12 15L5 9M12 15l7-6" ' + STROKE + ' stroke-width="1.600"/>' +
      [[4.5, 6.5], [12, 4.5], [19.5, 6.5]].map(function (at) {
        return [[0, -2.2], [-2.4, 0], [0, 0], [2.4, 0]].map(function (by) {
          return '<circle fill="currentColor" r="1.500" cx="' + (at[0] + by[0]) + '" cy="' + (at[1] + by[1]) + '"/>';
        }).join("");
      }).join("") +
      '<path d="M2 19c1.700-1.500 3.300-1.500 5 0s3.300 1.500 5 0 3.300-1.500 5 0 3.300 1.500 5 0M5 22.500c1.700-1.300 3.300-1.300 5 0s3.300 1.300 5 0" ' + STROKE + ' stroke-width="1.600"/>',
    hogweed: '<path d="M12 23.500V11M12 14L4 7.500M12 14l8-6.500M12 11L8 4.500M12 11l4-6.500" ' + STROKE + ' stroke-width="1.500"/>' +
      [[3.5, 6], [8, 3.5], [12, 6.5], [16, 3.5], [20.5, 6]].map(function (at) {
        return [[0, -1.6], [-2, 0], [2, 0], [0, 1.2]].map(function (by) {
          return '<circle fill="currentColor" r="1.300" cx="' + (at[0] + by[0]) + '" cy="' + (at[1] + by[1]) + '"/>';
        }).join("");
      }).join("") +
      '<path fill="currentColor" d="M12 20c-4 1-7-.5-9-4 2 .2 3 0 4-1 1.500.2 4 2 5 5zM12 20c4 1 7-.5 9-4-2 .2-3 0-4-1-1.500.2-4 2-5 5z"/>'
  };

  POISON.sumac = '<path d="M12 23.500V2M12 7.500L5 4M12 7.500L19 4M12 13L4 9.500M12 13l8-3.500M12 18.500L5 15.500M12 18.500l7-3" ' + STROKE + ' stroke-width="1.300"/>' +
    [[12, 3, 0], [5, 4.500, -60], [19, 4.500, 60], [4, 10, -65], [20, 10, 65], [5, 16, -65], [19, 16, 65]].map(function (at) {
      return '<ellipse fill="currentColor" cx="' + at[0] + '" cy="' + at[1] + '" rx="1.900" ry="3.800" transform="rotate(' + at[2] + " " + at[0] + " " + at[1] + ')"/>';
    }).join("");
  POISON.manchineel = '<path d="M12 23.500V12M12 17l-4-4M12 16l4-4" ' + STROKE + ' stroke-width="2"/><path fill="currentColor" d="M12 .5c5 0 10 3 10 7.500 0 4-4 6-10 6S2 12 2 8C2 3.500 7 .5 12 .5z"/>' +
    [[7, 7], [13, 5], [17, 9], [11, 10.500]].map(function (at) { return '<circle class="fg-apple" r="1.900" cx="' + at[0] + '" cy="' + at[1] + '"/>'; }).join("");

  var TREE = '<path class="fg-trunk" d="M10.700 16h2.600v7.500h-2.600z"/><path class="fg-leaves" d="M12 .5l6 7.500h-2.500l4.500 5.500h-3l4 5H3l4-5H4L8.500 8H6z"/>';
  var WAVES = '<path d="M3 8.500c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15.500c2-2 4-2 6 0s4 2 6 0 4-2 6 0" ' + STROKE + ' stroke-width="1.500"/>';
  // what weeds leave on the ground
  var FLOOR = {
    vine: '<path d="M1 7c5-5 7 5 11 0s7-3 11 0M1 17c5 5 7-5 11 0s7 3 11 0M6 1c-4 7 5 9 0 22M18 1c4 7-5 9 0 22" ' + STROKE + ' stroke-width="1.700"/>' +
      '<path fill="currentColor" d="M9 3c3-1 4 1 3.500 3.500C10 7 8.500 5.500 9 3zM15 11c3-1 4 1 3.500 3.500C16 15 14.500 13.500 15 11zM5 11c3-1 4 1 3.500 3.500C6 15 4.500 13.500 5 11zM10 19c3-1 4 1 3.500 3.500C11 23 9.500 21.500 10 19z"/>',
    burs: [[6, 7], [17, 6], [12, 13], [6, 18], [18, 18]].map(function (at) {
      return '<g transform="translate(' + at + ')"><path d="M0-3.700v7.400M-3.700 0h7.400M-2.600-2.600l5.200 5.200M2.600-2.600l-5.200 5.200" ' + STROKE + ' stroke-width="1"/><circle r="1.900" fill="currentColor"/></g>';
    }).join(""),
    poison: '<path fill="currentColor" d="M3 12c0-4 3-3 5-6s7-3 9 0 5 3 4 7-3 3-5 6-7 2-9 0-4-3-4-7z" opacity="0.35"/>' +
      '<circle cx="8.500" cy="11" r="1.800" fill="currentColor"/><circle cx="14.500" cy="9" r="1.300" fill="currentColor"/><circle cx="13.500" cy="15" r="2.300" fill="currentColor"/>',
    seed: '<path d="M3 20c3-3 15-3 18 0" ' + STROKE + ' stroke-width="1.800"/><path d="M12 18v-6" ' + STROKE + ' stroke-width="1.800"/>' +
      '<path fill="currentColor" d="M12 12c-5 0-7-2-7-6 5-.5 7 1.500 7 6zM12 12c0-4 2-6 7-6 0 4-2 6-7 6z"/>'
  };
  var SIGN = '<path class="fg-trunk" d="M10.800 12h2.400v11.500h-2.400z"/><path class="fg-board-sign" d="M3 3h13.500l5 4.500-5 4.500H3z"/><path class="fg-cut" d="M7 7.500h8M12.500 5l2.700 2.500-2.700 2.500" ' + CUT + '/>';
  // the trees change with the area
  var TREES = {
    birches: '<path class="fg-bark" d="M10.300 9h3.400v14.500h-3.400z"/><path class="fg-knots" d="M10.300 13h1.800M12 16.500h1.700M10.300 20h1.600" fill="none" stroke-width="1"/><path class="fg-leaves" d="M12 .5c4 0 7.500 3 7.500 7S16 14 12 14s-7.500-2.500-7.500-6.500S8 .5 12 .5z"/>',
    bog: '<path class="fg-snag" d="M10 23.500c1-5 .7-8 .5-10L5 9.500l1-1.300 4.500 2.300L9.700 4 8 1l1.700-.5L12 4l1.500-3.500L15 1l-1.300 4 .2 5L18 6l1.200 1.200-5 6.300c0 3 0 6 1 10z"/>',
    shore: '<path class="fg-trunk" d="M11 9c2 4 2.500 9 1 14.500h3C16.500 18 15.500 12 13 8.500z"/><path class="fg-leaves" d="M12.500 9C10 5 6 4 1.500 7c3-.5 5.500 0 7 1.500C5.500 9 4 11.500 4.500 15c1.500-3 4.500-5 8-6zM12.500 9C13 4.500 17 2.500 22 4.500c-3 0-5 1.200-6 3 3 0 5.500 2.500 5.500 6-2-2.500-5-4-9-4.500zM12.500 9C10.500 6 11 2.500 14 .5c-.5 3 0 5.500-1.500 8.500z"/>'
  };
  var MOON = '<path fill="currentColor" d="M15.500 2.500A10 10 0 1 0 21.500 16 8.500 8.500 0 0 1 15.500 2.500z"/><path class="fg-star" d="M18.500 4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>';
  var SUN = '<circle fill="currentColor" cx="12" cy="12" r="5"/><path d="M12 1v3.500M12 19.500V23M1 12h3.500M19.500 12H23M4.200 4.200l2.500 2.500M17.300 17.300l2.500 2.500M19.800 4.200l-2.500 2.500M6.700 17.300l-2.500 2.500" ' + STROKE + ' stroke-width="2"/>';
  var FIRE = '<path class="fg-trunk" d="M2.500 19l19 3-.4 1.800-19-3zM21.500 19l-19 3 .4 1.800 19-3z"/><path fill="currentColor" d="M12 1c1 4 6 6.500 6 12 0 4-2.700 6.500-6 6.500S6 17 6 13c0-2.500 1.300-4 2.500-5.500.3 1.500 1 2.300 1.800 2.500C10 7 10.500 4 12 1z"/><path class="fg-star" d="M12 10.500c.5 2 2.700 3 2.700 5.300 0 2-1.200 3-2.700 3s-2.700-1-2.700-3c0-2.300 2.200-3.300 2.700-5.300z"/>';
  // keepsakes, by id
  var TRINKETS = {
    acorn: '<path fill="currentColor" d="M5 10h14c0 7-3.500 11-7 13.500C8.500 21 5 17 5 10z"/><path class="fg-trunk" d="M3.500 9.500C3.500 5.500 7.500 3.500 11 3.300V.800h2v2.500c3.500.2 7.500 2.200 7.500 6.200z"/>',
    compass: '<circle cx="12" cy="13" r="9.500" fill="currentColor"/><circle class="fg-cut" cx="12" cy="13" r="7" fill="none" stroke-width="1.200"/><path class="fg-star" d="M12 7l2 6-2 6-2-6z"/><path fill="currentColor" d="M10.500 0h3v4h-3z"/>',
    whetstone: '<path fill="currentColor" d="M2 14L15 3l7 5.500L9 20.500z"/><path class="fg-cut" d="M7.500 13.500l6-5M10 16l6-5" ' + CUT + '/>',
    clover: '<path d="M12.500 12c.5 4 1.500 7.500 3.500 11" ' + STROKE + ' stroke-width="1.800"/>' + [45, 135, 225, 315].map(function (turn) {
      return '<path fill="currentColor" transform="rotate(' + turn + ' 12 11)" d="M12 11C7.500 9 6.500 4.500 8.600 3c1.500-1 2.900-.3 3.400 1.300.5-1.600 1.900-2.300 3.400-1.300 2.100 1.500 1.100 6-3.400 8z"/>';
    }).join(""),
    shell: '<path fill="currentColor" d="M2 21c3-1 3.500-3 3-6C4 8 8 3 13 3s9 4 9 9-4 9-9 9z"/><path class="fg-cut" d="M9 21c-2.500-6 0-13 5-13 3 0 4.500 2 4.500 4.500S16.500 17 14 17s-3-1.500-3-3 1-2.300 2.300-2.300" ' + CUT + '/>',
    feather: '<path fill="currentColor" d="M21.500 1.500C12 2 5 7.500 5.500 17.500 15 18 21 11 21.500 1.500z"/><path class="fg-cut" d="M17 6L7 16.500" ' + CUT + '/><path d="M7 16.500L2.500 22" ' + STROKE + ' stroke-width="1.800"/>',
    pouch: '<path fill="currentColor" d="M8 8h8c4 3.500 6 7 6 10.500 0 3-2 4.500-4.500 4.500h-11C4 23 2 21.500 2 18.500 2 15 4 11.500 8 8zM6.500 1.500l3 1.500L12 1l2.500 2 3-1.500L16 6.500H8z"/><path class="fg-star" d="M7 7h10v1.800H7z"/>',
    pinecone: '<path fill="currentColor" d="M12 1c5 3 7.500 8 7.500 12.500S16.500 23 12 23s-7.500-5-7.500-9.500S7 4 12 1z"/><path class="fg-cut" d="M8.500 6.500l3.500 3 3.500-3M6 11l6 4 6-4M6 16.500l6 3.500 6-3.500" ' + CUT + '/>',
    bell: '<path fill="currentColor" d="M12 2c4.500 0 6.500 3.500 6.500 8 0 4 1 6 3 8h-19c2-2 3-4 3-8 0-4.500 2-8 6.500-8z"/><circle class="fg-star" cx="12" cy="20.500" r="2.500"/>'
  };

  /* You. Everyone has a coat in their own color, and a hat and a tool that
     set them apart. In the order of CLASSES in the rules, by id. */
  var COAT = '<path class="fg-coat" d="M7.500 11h9c2.500 2.500 3.500 6.500 3.500 12H4C4 17.500 5 13.500 7.500 11z"/>';
  function handle(d) { return '<path class="fg-handle" d="' + d + '" fill="none" stroke-width="1.700" stroke-linecap="round"/>'; }
  var WHO = {
    // a hood with a leaf on it, and a sickle
    herbalist: COAT + '<path class="fg-coat" d="M12 1c4.500 0 6.500 4 6.500 7.500 0 2.500-2 4.500-6.500 4.500s-6.500-2-6.500-4.500C5.500 5 7.500 1 12 1z"/>' +
      '<path class="fg-shade" d="M12 5c2.500 0 4 1.700 4 3.700S14.500 12 12 12s-4-1.300-4-3.300S9.500 5 12 5z"/><path class="fg-straw" d="M12 4.500C9.500 4 9 2 9.500.500c2.500 0 3.500 1.500 2.500 4zM12.500 4.500C12.500 2 14 1 16 1.300c0 2.200-1.300 3.300-3.500 3.200z"/>' +
      handle("M18 22.500v-5") + '<path class="fg-steel" d="M18 17.500c-1.500-4.500 1.500-7 5-5.500-2.500.3-4 2-3.300 5.500z"/>',
    // a knitted hat with a bobble, and a hatchet
    woodcutter: COAT + '<path class="fg-shade" d="M7 7h10v2.500c0 2-2 3.500-5 3.500s-5-1.500-5-3.500z"/><circle class="fg-pale" cx="12" cy="1.800" r="1.800"/>' +
      '<path class="fg-coat" d="M6.500 7.500c0-3.500 2-5 5.500-5s5.500 1.500 5.500 5z"/><path class="fg-straw" d="M5.800 6.300h12.400v2.700H5.800z"/>' +
      handle("M18.500 23V12") + '<path class="fg-steel" d="M17.500 11.500h2c1.500 0 2.500-.7 3.800-1.500v7c-1.300-.8-2.300-1.500-3.800-1.500h-2z"/>',
    // a cap with a long brim, and a stripe across the shirt
    runner: COAT + '<path class="fg-straw" d="M5.300 16l13.400 0 .6 2.500H4.700z"/><path class="fg-shade" d="M7 7h10v2.500c0 2-2 3.500-5 3.500s-5-1.500-5-3.500z"/>' +
      '<path class="fg-coat" d="M6.500 7.300C6.500 3.500 8.500 2 12 2s5.500 1.500 5.500 5.300z"/><path class="fg-straw" d="M11 5.800h9.500c1.500 0 2.500 1 2.500 2.500H11z"/>',
    // a wide straw hat, and a basket
    gardener: COAT + '<path class="fg-straw" d="M12 1.500c3 0 4.500 2 5 5.500 2.800.6 5 1.600 5 2.700 0 1.600-4.500 2.500-10 2.500S2 11.300 2 9.700C2 8.600 4.200 7.600 7 7c.5-3.500 2-5.500 5-5.500z"/>' +
      '<path class="fg-band" d="M6.900 7.300c3.200 1 7 1 10.200 0" fill="none" stroke-width="1.800"/>' +
      '<path class="fg-weave" d="M13.500 17c0-2.500 1.300-3.500 3-3.500s3 1 3 3.500" fill="none" stroke-width="1.200"/><path class="fg-reed" d="M12 16.700h9l-1.200 6h-6.600z"/>',
    // a tall pack with a rolled blanket, and a ranger hat
    camper: '<path class="fg-reed" d="M3 9h18v12H3z"/><rect class="fg-steel" x="1.500" y="4.500" width="21" height="4.500" rx="2.200"/>' + COAT +
      '<path class="fg-shade" d="M8 8h8v1.500c0 2-1.500 3-4 3s-4-1-4-3z"/><path class="fg-coat" d="M8 7c0-4 1-6 2.500-6 .7 0 1 .6 1.500.6s.8-.6 1.500-.6C15 1 16 3 16 7l4.500 1v1.500h-17V8z"/><path class="fg-hatband" d="M8 5.700h8V7.500H8z"/>',
    // an acorn cap, and a walnut ready to go
    thrower: COAT + '<path class="fg-shade" d="M7 7h10v2.500c0 2-2 3.500-5 3.500s-5-1.500-5-3.500z"/>' +
      '<path class="fg-coat" d="M5.500 8C5.500 4.500 8 2.800 11 2.600L11.300.300h1.600L13 2.600c3 .2 5.500 1.900 5.500 5.400z"/><path class="fg-hatch" d="M8 7.500l3-4.500M12 7.500l3-4M9 4l3 3.500M13 3.500l3 4" fill="none" stroke-width="0.900"/>' +
      '<circle class="fg-nut" cx="19" cy="15.500" r="4"/><path class="fg-hatch" d="M19 11.700c-1.200 2.500 1.200 5 0 7.600" fill="none" stroke-width="1"/>'
  };

  function put(node, cell) {
    node.cell = cell;
    node.style.setProperty("--x", cell % G.SIZE);
    node.style.setProperty("--y", Math.floor(cell / G.SIZE));
  }

  function make(id, name, art, cell) {
    var node = document.createElement("div");
    node.className = name + " is-new";
    node.innerHTML = art;
    put(node, cell);
    el.board.appendChild(node);
    setTimeout(function () { node.classList.remove("is-new"); }, 300);
    if (id !== null) { nodes[id] = node; }
    return node;
  }

  function place() { return G.AREAS[game.area].id; }

  // at night you only see what's near you or your party
  function sees(c) {
    return game.what !== "night" || [game.you].concat(game.party.map(function (f) { return f.cell; })).some(function (from) { return G.apart(from, c) < 4; });
  }

  function me() { return G.CLASSES[game.kind].id; }

  // the ground, once for every wood
  function drawGround() {
    root.classList.toggle("is-choosing", !game);
    el.board.className = "fg-board" + (game ? " is-" + place() + (game.what === "night" ? " is-night" : "") : "");
    el.board.textContent = "";
    nodes = {};
    cells = [];
    for (var c = 0; c < G.CELLS; c++) {
      var node = document.createElement("div");
      paint(node, c);
      el.board.appendChild(node);
      cells.push(node);
    }
    if (game) { you = make(null, "fg-thing fg-you fg-coat-" + CLASSES[me()][1], svg(WHO[me()]), game.you); }
  }

  /* The ground, and whatever weeds have left on it. It's only drawn again
     when it changes. */
  function paint(node, c) {
    var what = game ? game.ground[c] : "";
    var under = game && !what && game.floor[c];
    var kind = under && FLOOR[under.what] ? under.what : "";
    var look = what + kind + (kind === "seed" ? Number(under.left) : "");
    if (node.look === look) { return; }
    var fresh = node.look !== undefined && kind !== "seed";
    node.look = look;
    node.className = "fg-cell" + ((c + Math.floor(c / G.SIZE)) % 2 ? " is-odd" : "") + (what === "water" ? " is-water" : kind ? " is-" + kind : "") + (fresh && look ? " is-turning" : "");
    node.innerHTML = what === "tree" ? svg(TREES[place()] || TREE) : what === "water" ? svg(WAVES) : kind ? svg(FLOOR[kind]) + (kind === "seed" ? "<b>" + Number(under.left) + "</b>" : "")
      : game && c === game.exit ? svg(SIGN) : "";
  }

  // what a plant does at a rank, in words. With "from", it shows the change
  function does(p, rank, from) {
    var power = G.PLANTS[p].power;
    var text = PLANTS[p][2].replace("#", (from === undefined ? "" : power[from] + " <em>\u2192</em> ") + power[rank]);
    return p === NETTLE && rank === G.RANKS - 1 ? text.replace("around you", "two squares out") : text;
  }

  // the same, to follow "it" in a sentence
  function when(text) {
    return /^\d/.test(text) ? "does " + text : text.replace(/^next hit does/, "makes your next hit do").replace(/^weeds that hit you take (\d+)/, "makes weeds that hit you take $1")
      .replace(/^swing up to/, "lets you swing up to").replace(/^throw it/, "can be thrown").replace(/for (\d+)$/, "for $1 damage");
  }

  function stars(rank) { return rank ? ' <i class="fg-rank">' + "\u2726".repeat(rank) + "</i>" : ""; }

  /* Where things can go: your own steps, and the range of a weed you point
     at, with the squares it can step to and the ones it can hit. */
  function drawRange() {
    var weed = game.weeds.filter(function (w) { return w.id === peek; })[0];
    var range = weed ? G.range(game, weed) : { steps: [], hits: [] };
    var mine = G.busy(game) || aiming !== -1 ? [] : [0, 1, 2, 3].map(function (way) { return G.next(game.you, way); });
    cells.forEach(function (node, c) {
      node.classList.toggle("is-step", mine.indexOf(c) !== -1 && !game.ground[c] && !G.weedAt(game, c));
      node.classList.toggle("is-walk", range.steps.indexOf(c) !== -1);
      node.classList.toggle("is-reach", range.hits.indexOf(c) !== -1);
    });
  }

  function draw() {
    var here = {};
    var marks = {};
    var aims = aiming === -1 ? [] : G.aims(game, game.bag[aiming]) || [];
    game.plants.forEach(function (p) {
      here[p.id] = true;
      if (!nodes[p.id]) { make(p.id, "fg-thing fg-plant fg-tone-" + PLANTS[p.plant][1], svg(ART[p.plant]), p.cell); }
    });
    game.weeds.forEach(function (w) {
      here[w.id] = true;
      var node = nodes[w.id] || make(w.id, "fg-thing fg-weed fg-tone-" + WEEDS[w.kind][1] + (w.big ? " is-big" : ""), svg(POISON[w.kind]) + '<b class="fg-hp"></b>', w.cell);
      put(node, w.cell);
      node.lastChild.textContent = w.hp;
      node.classList.toggle("is-ready", w.marks.length > 0);
      node.classList.toggle("is-unseen", !sees(w.cell));
      w.marks.forEach(function (c) { marks[c] = true; });
    });
    game.plants.forEach(function (p) { nodes[p.id].classList.toggle("is-unseen", !sees(p.cell)); });
    game.party.forEach(function (f) {
      here[f.id] = true;
      var node = nodes[f.id] || make(f.id, "fg-thing fg-friend fg-coat-" + CLASSES[G.CLASSES[f.kind].id][1], svg(WHO[G.CLASSES[f.kind].id]) + '<b class="fg-hp"></b>', f.cell);
      put(node, f.cell);
      node.lastChild.textContent = f.hp;
    });
    if (game.lost) {
      here.lost = true;
      if (!nodes.lost) { make("lost", "fg-thing fg-lost fg-coat-" + CLASSES[G.CLASSES[game.lost.kind].id][1], svg(WHO[G.CLASSES[game.lost.kind].id]) + '<b class="fg-hp">!</b>', game.lost.cell); }
    }
    Object.keys(nodes).forEach(function (id) {
      if (here[id]) { return; }
      var gone = nodes[id];
      delete nodes[id];
      gone.classList.add("is-leaving");
      setTimeout(function () { gone.remove(); }, 260);
    });
    cells.forEach(function (node, c) {
      paint(node, c);
      node.classList.toggle("is-dark", !sees(c) && c !== game.exit);
      node.classList.toggle("is-marked", Boolean(marks[c]) && !game.ground[c]);
      node.classList.toggle("is-aim", aims.indexOf(c) !== -1);
    });
    put(you, game.you);
    you.classList.toggle("is-hidden", game.hidden > 0);
    you.classList.toggle("is-out", game.over === "lost");
    drawRange();
    drawStats();
    drawBag();
  }

  function drawStats() {
    el.wood.textContent = game ? "wood " + (game.wood + 1) + ", " + PLACES[place()][0] : saved.far ? "farthest: wood " + saved.far : "how far can you get?";
    el.score.textContent = game ? G.score(game) + " points" : "best " + saved.best;
    el.stats.hidden = !game;
    if (!game) { return; }
    var now = [
      game.shield && "blocks " + game.shield, game.strong && "+" + game.strong + " next hit", game.spines && "spines " + game.spines,
      game.mend && "healing " + game.mend, game.hidden && "hidden " + game.hidden, game.haste > 1 && "extra turns " + (game.haste - 1)
    ].filter(Boolean);
    el.stats.innerHTML = '<span class="fg-hearts" role="img" aria-label="' + Number(game.hp) + " of " + Number(game.max) + ' health"><b>' +
      "\u2665".repeat(game.hp) + "</b>" + "\u2665".repeat(Math.max(0, game.max - game.hp)) + "</span>" +
      '<span class="fg-level">level ' + (Number(game.level) + 1) + '</span><span class="fg-xp" role="progressbar" aria-label="Experience" aria-valuemin="0" aria-valuemax="' + G.LEVEL + '" aria-valuenow="' + Number(game.xp) + '"><i></i></span>' +
      '<span class="fg-sheet">' + G.STATS.slice(1).map(function (stat) { return "<span>" + STATS[stat] + " <b>" + Number(game[stat]) + "</b></span>"; }).join("") + "</span>" +
      now.map(function (text) { return "<span class=\"fg-now\">" + text + "</span>"; }).join("");
    if (game.kept.length) {
      el.stats.insertAdjacentHTML("beforeend", '<span class="fg-kept">' + game.kept.map(function (id) {
        var name = KEEPSAKES[id][0] + ": " + KEEPSAKES[id][1];
        return '<i role="img" title="' + name + '" aria-label="' + name + '">' + svg(TRINKETS[id]) + "</i>";
      }).join("") + "</span>");
    }
    // the bar fills from where it was, and starts over with a new level
    var bar = el.stats.querySelector(".fg-xp i");
    bar.style.setProperty("--from", (shown.level === game.level ? shown.xp : 0) / G.LEVEL);
    bar.style.setProperty("--xp", game.xp / G.LEVEL);
    shown = { level: game.level, xp: game.xp };
  }

  // one plant, or the two in a blend
  function pictures(both) { return both.map(function (q) { return '<i class="fg-art fg-tone-' + PLANTS[q][1] + '">' + svg(ART[q]) + "</i>"; }).join(""); }

  // each plant in your bag is a button that says what it does
  function drawBag() {
    el.bag.textContent = "";
    if (!game || game.over) { return; }
    var title = document.createElement("p");
    title.textContent = "Your bag, " + game.bag.length + " of " + G.room(game);
    el.bag.appendChild(title);
    game.bag.forEach(function (p, slot) {
      var b = document.createElement("button");
      var aims = G.aims(game, p);
      b.type = "button";
      var both = G.parts(p);
      b.className = "fg-tone-" + PLANTS[both[0]][1] + (slot === aiming ? " is-on" : "");
      b.disabled = G.busy(game) || Boolean(aims && !aims.length);
      b.innerHTML = pictures(both) + "<span><b>" + both.map(function (q) { return PLANTS[q][0] + stars(game.ranks[q]); }).join(" + ") + "</b> " +
        both.map(function (q) { return does(q, game.ranks[q]); }).join(", and ") + "</span>";
      b.addEventListener("click", function () { use(slot); });
      el.bag.appendChild(b);
    });
  }

  // short words that float up from a square, one after another if there are a few
  function pop(text, cell) {
    var before = pops[cell] || 0;
    pops[cell] = before + 1;
    setTimeout(function () { float(text, cell); }, before * 320);
  }

  function float(text, cell) {
    var node = document.createElement("span");
    node.className = "fg-pop";
    node.textContent = text;
    put(node, cell);
    el.board.appendChild(node);
    setTimeout(function () { node.remove(); }, 800);
  }

  function say(title, text) {
    el.panel.innerHTML = '<p class="fg-lead"></p><p></p>';
    el.panel.firstChild.textContent = title;
    el.panel.lastChild.textContent = text;
  }

  function button(label, act, main) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    if (main) { b.className = "fg-go"; }
    b.addEventListener("click", act);
    el.actions.appendChild(b);
    return b;
  }

  // ---- sound, off until you ask for it ----------------------------

  var audio;
  function note(step, length) {
    if (!saved.sound) { return; }
    try {
      audio = audio || new AudioContext();
      var from = audio.currentTime;
      var tone = audio.createOscillator();
      var loud = audio.createGain();
      // a pentatonic scale, so any run of notes sounds all right
      tone.frequency.value = 330 * Math.pow(2, (Math.floor(step / 5) * 12 + [0, 2, 4, 7, 9][step % 5]) / 12);
      tone.type = "triangle";
      loud.gain.setValueAtTime(0.12, from);
      loud.gain.exponentialRampToValueAtTime(0.001, from + length);
      tone.connect(loud).connect(audio.destination);
      tone.start(from);
      tone.stop(from + length);
    } catch (e) {}
  }

  function drawSound() {
    el.sound.textContent = saved.sound ? "sound on" : "sound off";
    el.sound.setAttribute("aria-pressed", String(saved.sound));
  }

  // ---- choosing who to be -----------------------------------------

  function choose() {
    game = null;
    aiming = -1;
    save();
    drawGround();
    drawStats();
    drawBag();
    el.actions.textContent = "";
    say("Who are you today?", "Pick a forager and see how far you can wander. The woods don\u2019t end, and the weeds have opinions about you being in them.");
    var left = G.CLASSES.map(function (c, i) { return i; });
    for (var n = 0; n < 3; n++) { card(left.splice(Math.floor(Math.random() * left.length), 1)[0]); }
  }

  function card(kind) {
    var c = G.CLASSES[kind];
    var bag = c.bag.map(function (id) { return PLANTS[G.PLANTS.map(function (p) { return p.id; }).indexOf(id)][0]; });
    var good = G.TOOLS[c.tool].map(function (id) { return WEEDS[id][0].toLowerCase(); }).join(", ");
    function line(label, value) { return '<span class="is-label">' + label + "</span><span>" + value + "</span>"; }
    offer(CLASSES[c.id][0], CLASSES[c.id][2] + '<span class="fg-about"><i class="is-health" role="img" aria-label="' + c.hp + ' health">' + "\u2665".repeat(c.hp) + "</i>" + G.STATS.slice(1).map(function (stat) {
      return line(STATS[stat], '<i role="img" aria-label="' + c[stat] + '">' + "\u25cf".repeat(c[stat]) + "</i>");
    }).join("") + line("carries", bag[0] === bag[1] ? "two " + bag[0] + "s" : bag.join(", ")) + line("tool", TOOLS[c.tool] + ", good against " + good) + "</span>", function () {
      game = G.start(Math.floor(Math.random() * 4294967296), kind);
      el.actions.textContent = "";
      enter();
    }, svg(WHO[c.id]), "", " fg-coat-" + CLASSES[c.id][1]);
  }

  // a choice with a name and a line about it
  function offer(name, text, act, art, tone, coat) {
    var b = button("", function () {
      act();
      el.board.focus({ preventScroll: true });
    });
    b.className = "fg-card";
    if (art) { b.className += " has-art" + (coat || " fg-tone-" + tone); }
    b.innerHTML = (art || "") + "<span><b>" + name + "</b> " + text + "</span>";
  }

  function enter() {
    aiming = -1;
    drawGround();
    draw();
    save();
    if (teach("walk")) { return; }
    var boss = G.boss(game);
    if (boss) { say(WEEDS[boss.kind][0] + " is in the way", "It\u2019s twice your size, and it isn\u2019t moving on its own. " + WEEDS[boss.kind][2]); return; }
    if (game.what !== "walk") { say("Into " + SCENES[game.what][0], SCENES[game.what][1]); return; }
    var fresh = game.weeds[0].kind;
    say("On to " + PLACES[place()][0], "Watch out for " + WEEDS[fresh][0].toLowerCase() + " here. " + WEEDS[fresh][2]);
  }

  // ---- your turn --------------------------------------------------

  function walk(way) {
    if (!game || G.busy(game)) { return; }
    aiming = -1;
    var to = G.next(game.you, way);
    var hitting = G.weedAt(game, to);
    var told = G.go(game, way);
    if (told) {
      if (hitting) { lunge(you, game.you, to); }
      came(told);
      return;
    }
    you.classList.remove("is-stuck");
    void you.offsetWidth;
    you.classList.add("is-stuck");
    draw();
  }

  function rest() {
    if (!game || G.busy(game)) { return; }
    aiming = -1;
    came(G.wait(game));
  }

  function use(slot) {
    if (G.aims(game, game.bag[slot])) {
      aiming = aiming === slot ? -1 : slot;
      draw();
      if (aiming !== -1) { say("Where to?", "Pick any glowing square, or tap the plant again if you\u2019d rather hang on to it."); }
      return;
    }
    aiming = -1;
    came(G.use(game, slot));
    el.board.focus({ preventScroll: true });
  }

  // a square with something in the way, or something nasty on it
  function rough(cell) { return Boolean(G.weedAt(game, cell) || (game.floor[cell] && game.floor[cell].what !== "seed")); }

  // what would happen if you hit a weed: like "you hit for 2, twice"
  function odds(weed) {
    var plan = G.forecast(game, weed);
    return "You hit for " + (plan.hit + plan.strong) + (plan.times > 1 ? ", twice" : "") + ", with a " + plan.crit + "% chance of a critical.";
  }

  // a tap on a square: aim at it, hit it, ask about it, or walk toward it
  function tap(cell) {
    if (!game || G.busy(game)) { return; }
    if (aiming !== -1) {
      var told = G.use(game, aiming, cell);
      aiming = -1;
      if (told) { came(told); } else { draw(); }
      return;
    }
    if (cell === game.you) { rest(); return; }
    var weed = G.weedAt(game, cell);
    if (weed && sees(cell) && G.apart(cell, game.you) > 1) {
      var about = WEEDS[weed.kind];
      peek = weed.id;
      drawRange();
      say((weed.big ? "Overgrown " + about[0].toLowerCase() : about[0]) + ", " + weed.hp + " health", about[2] + " Hits for " + G.strength(game, weed) + ", and you dodge " + Math.min(60, game.luck * G.DODGE) + "% of the time. " + odds(weed));
      return;
    }
    var steps = G.reach(game, cell, true);
    var best = -1;
    for (var way = 0; way < 4; way++) {
      var to = G.next(game.you, way);
      if (steps[to] !== undefined && steps[to] < steps[game.you] && (best === -1 || (rough(G.next(game.you, best)) && !rough(to)))) { best = way; }
    }
    if (best !== -1) { walk(best); }
  }

  // lean into a hit and back
  function lunge(node, from, to) {
    node.style.setProperty("--dx", Math.sign(to % G.SIZE - from % G.SIZE));
    node.style.setProperty("--dy", Math.sign(Math.floor(to / G.SIZE) - Math.floor(from / G.SIZE)));
    node.classList.remove("is-lunging");
    void node.offsetWidth;
    node.classList.add("is-lunging");
  }

  /* Weeds go one after another, so you can follow each of them. Every step
     leaves an arrow behind that fades, and the new marks wait for the last. */
  function follow(told) {
    var beat = 90;
    var order = 0;
    var seen = {};
    told.forEach(function (t) {
      if (t.what !== "moved" || !nodes[t.id]) { return; }
      if (!seen[t.id]) { seen[t.id] = ++order; }
      var wait = seen[t.id] * beat;
      // no arrows for what you can't see at night
      if (sees(t.to)) {
        var trail = document.createElement("i");
        trail.className = "fg-trail is-" + (t.to % G.SIZE === t.from % G.SIZE ? (t.to < t.from ? "up" : "down") : (t.to < t.from ? "left" : "right"));
        trail.style.animationDelay = wait + "ms";
        put(trail, t.from);
        el.board.appendChild(trail);
        setTimeout(function () { trail.remove(); }, wait + 900);
      }
      nodes[t.id].style.transitionDelay = wait + "ms";
      nodes[t.id].style.animationDelay = wait + "ms";
      nodes[t.id].classList.remove("is-walking");
      void nodes[t.id].offsetWidth;
      nodes[t.id].classList.add("is-walking");
    });
    var mine = ++turns;
    el.board.style.setProperty("--wait", order ? order * beat + 160 + "ms" : "0ms");
    setTimeout(function () {
      if (mine !== turns) { return; }
      Object.keys(nodes).forEach(function (id) {
        nodes[id].style.transitionDelay = nodes[id].style.animationDelay = "";
        nodes[id].classList.remove("is-walking");
      });
    }, order * beat + 400);
  }

  // show what happened, and say the one thing that matters most
  function came(told) {
    function first(what) { return told.filter(function (t) { return t.what === what; })[0]; }
    peek = 0;
    pops = {};
    if (!first("exit")) { follow(told); }
    draw();
    told.forEach(function (t) {
      if (t.what === "strike") {
        if (nodes[t.id] && t.marks.length) { lunge(nodes[t.id], Number(nodes[t.id].cell), t.marks[0]); }
        t.marks.forEach(function (c) {
          cells[c].classList.remove("is-struck");
          void cells[c].offsetWidth;
          cells[c].classList.add("is-struck");
        });
      }
      if (t.what === "crit") { pop("critical!", t.cell); }
      if (t.what === "dodged") { pop("dodged", t.cell); }
      if (t.what === "bruised") { pop("-" + t.amount, t.cell); }
      if (t.what === "joined") { pop("hi!", t.cell); }
      if (t.what === "helped" && nodes[t.id]) { lunge(nodes[t.id], t.from, t.to); }
      if (t.what === "withered") { pop("withered", t.cell); }
      if (t.what === "cut") { pop("snip", t.cell); }
      if (t.what === "hurt" || (t.what === "wound" && t.amount)) { pop("-" + t.amount, t.cell); }
      if (t.what === "blocked" || (t.what === "wound" && !t.amount)) { pop("blocked", t.cell); }
    });
    if (first("wound") && first("wound").amount) {
      note(0, 0.3);
      el.board.classList.remove("is-hurt");
      void el.board.offsetWidth;
      el.board.classList.add("is-hurt");
    } else if (first("cleared")) { note(5, 0.3); } else if (first("picked")) { note(3, 0.2); }

    var got = first("picked");
    var fresh = got && saved.found.indexOf(got.plant) === -1;
    if (fresh) {
      saved.found.push(got.plant);
      drawGuide(got.plant);
    }
    if (game.over) { finish(); return; }
    if (first("exit")) {
      note(7, 0.4);
      save();
      choice(told);
      return;
    }
    save();
    if (choice(told)) { return; }
    if (first("level")) { grew(told); return; }
    guide(told, got, fresh, first);
  }

  // the next lesson, if this is the first wood and you haven't had it
  function teach(id, more) {
    if (game.wood || saved.told.indexOf(id) !== -1) { return false; }
    saved.told.push(id);
    save();
    say(LESSONS[id][0], LESSONS[id][1] + (more || ""));
    return true;
  }

  function guide(told, got, fresh, first) {
    var p = got && PLANTS[got.plant];
    var here = game.floor[game.you];
    var ready = game.weeds.some(function (w) { return w.marks.indexOf(game.you) !== -1; });
    var next = game.weeds.filter(function (w) { return G.apart(w.cell, game.you) === 1; })[0];
    if (ready && (teach("marks") || (game.weeds.length > 1 && teach("lure")))) { return; }
    if (got && teach("bag", "it " + when(does(got.plant, game.ranks[got.plant])) + ".")) { return; }
    if (first("cleared") && teach("earn")) { return; }
    if (next && teach("weed", odds(next))) { return; }
    if (first("ground") && teach("vine")) { return; }
    if (fresh) { say("You found " + p[0] + "!", p[3]); return; }
    if (first("joined")) { say("The " + CLASSES[G.CLASSES[first("joined").kind].id][0] + " is with you now!", "They follow along and swing at weeds on their own. If they run out of hearts, they go home for good."); return; }
    if (first("fell")) { say("The " + CLASSES[G.CLASSES[first("fell").kind].id][0] + " had to go home", "They got hurt and couldn\u2019t keep up. You\u2019ll have to be careful for the both of you."); return; }
    if (game.you === game.exit && G.blocked(game)) { say("It\u2019s not open yet", G.boss(game) ? "Something very large is in charge of this exit." : "Clear every last weed, and it\u2019ll let you through."); return; }
    if (first("nobag")) { say("Your bag is stuffed", "Use something up first, then come back for the " + PLANTS[first("nobag").plant][0] + "."); return; }
    if (first("free")) { say("Go again!", "You cleared that so fast, it\u2019s still your turn."); return; }
    if (first("sprout")) { say("Something\u2019s sprouting", "The longer you hang around, the more weeds come to see what you\u2019re up to."); return; }
    if (ready) { say("Heads up!", "You\u2019re standing on the stripes, and they get hit next turn."); return; }
    if (here && here.what === "poison") { say("That puddle is poison", "Hop out this turn, or it\u2019ll cost you some health."); return; }
    if (first("left")) { say("Ooh, it dropped a plant", "Overgrown weeds always leave one behind, and so does any weed you trick into trouble."); return; }
    if (first("trampled")) { say("Squish!", "That\u2019s one seed that won\u2019t be growing up to bother you."); return; }
    if (got) { say("More " + p[0] + " for the bag", "In case you forgot, this one " + when(does(got.plant, game.ranks[got.plant])) + "."); return; }
    if (first("cleared")) { say(first("crit") ? "What a whack!" : "One less weed", earned(told) + WEEDS[first("cleared").kind][3]); return; }
    if (next) { say(WEEDS[next.kind][0] + ", " + next.hp + " health", odds(next)); return; }
    if (teach("look") || teach("leave")) { return; }
    say("Your move", QUIET[game.turn % QUIET.length]);
  }

  // whatever has to be chosen next, if there is anything
  function choice(told) {
    if (game.offer) { level(told); }
    else if (game.gift) { keepsake(told); }
    else if (game.camp) { camp(told); }
    else if (game.paths) { ways(); }
    else { return false; }
    return true;
  }

  // once something is chosen, on to the next thing, or back to the woods
  function chosen(title, text) {
    el.actions.textContent = "";
    save();
    draw();
    if (!choice()) { say(title, text); }
  }

  function keepsake(told) {
    note(9, 0.6);
    say("Ooh, a keepsake", earned(told) + "There were a few things tucked in the leaves. Pick one, and it\u2019s yours for as long as you last.");
    if (told && told.some(function (t) { return t.what === "level"; })) { sheet(told); }
    el.actions.textContent = "";
    game.gift.forEach(function (id) {
      offer(KEEPSAKES[id][0], KEEPSAKES[id][1], function () {
        G.keep(game, id);
        chosen("The " + KEEPSAKES[id][0] + " is yours", "It fits right in your pocket.");
      }, svg(TRINKETS[id]), "gold");
    });
  }

  // which way to go
  function ways() {
    var last = game.paths[0].what === "boss";
    var far = !last && game.paths[0].area !== game.area;
    say(last ? "There\u2019s only one way on" : far ? "You made it through!" : "Which way?", last ? "Something big has been listening to you walk around." :
      far ? "That was all of " + PLACES[place()][0] + ", and the trail splits here. It only gets wilder from now on." : "The trail splits up ahead, and each way has something going on.");
    el.actions.textContent = "";
    game.paths.forEach(function (path, n) {
      var area = G.AREAS[path.area];
      var kinds = { walk: [TREES[area.id] || TREE, "green"], brawl: [POISON.nightshade, "red"], tangle: [FLOOR.vine, "green"], flood: [WAVES, "teal"], night: [MOON, "blue"], glade: [SUN, "gold"], boss: [POISON[area.boss], WEEDS[area.boss][1]] };
      var art = kinds[path.what] || [SIGN, "green"];
      var text = path.what === "boss" ? [WEEDS[area.boss][0], WEEDS[area.boss][2]] : far ? PLACES[area.id] : SCENES[path.what];
      offer(text[0], text[1], function () {
        G.take(game, n);
        el.actions.textContent = "";
        enter();
      }, svg(art[0]), art[1]);
    });
  }

  // between woods, one plant gets stronger, or two become one, or you rest
  function camp(told) {
    var got = earned(told);
    draw();
    say("Time to make camp", got + "Pick one thing to do by the fire. A plant you brew works better from now on, and you can bring one along if your bag has room.");
    if (told && told.some(function (t) { return t.what === "level"; })) { sheet(told); }
    el.actions.textContent = "";
    game.camp.forEach(function (p) {
      var rank = game.ranks[p];
      offer(PLANTS[p][0] + stars(rank + 1), does(p, rank + 1, rank), function () {
        G.brew(game, p);
        chosen();
      }, svg(ART[p]), PLANTS[p][1]);
    });
    game.mixes.forEach(function (pair, n) {
      offer("blend " + PLANTS[pair[0]][0] + " + " + PLANTS[pair[1]][0], "both at once, in one spot in your bag: " + pair.map(function (p) { return does(p, game.ranks[p]); }).join(", and "), function () {
        G.blend(game, n);
        chosen();
      }, pictures(pair), "green");
    });
    offer("a good rest", "put your feet up and heal " + Math.ceil(game.max * 0.4), function () {
      G.rest(game);
      chosen();
    }, svg(FIRE), "red");
  }

  // the experience a turn brought, in words
  function earned(told) {
    var all = 0;
    var quick = 0;
    (told || []).forEach(function (t) {
      if (t.what !== "xp") { return; }
      all += t.amount;
      quick += t.quick;
    });
    return all ? "+" + all + " experience" + (quick ? ", and " + quick + " of that was for being quick" : "") + ". " : "";
  }

  // every stat, with the ones that just went up standing out
  function sheet(told) {
    var ups = {};
    told.forEach(function (t) { if (t.what === "level") { t.ups.forEach(function (stat) { ups[stat] = (ups[stat] || 0) + 1; }); } });
    el.panel.insertAdjacentHTML("beforeend", '<ul class="fg-ups">' + G.STATS.map(function (stat) {
      return "<li" + (ups[stat] ? ' class="is-up"' : "") + ">" + STATS[stat] + " <b>" + Number(game[stat]) + "</b>" + (ups[stat] ? " <em>+" + ups[stat] + "</em>" : "") + "</li>";
    }).join("") + "</ul>");
  }

  function grew(told) {
    note(8, 0.5);
    if (teach("level")) { el.panel.firstChild.textContent = "Level " + (game.level + 1) + "!"; }
    else { say("Level " + (game.level + 1) + "!", earned(told)); }
    sheet(told);
  }

  // every third level brings a skill to pick too
  function level(told) {
    note(8, 0.5);
    say("Level " + (game.level + 1) + "!", "All that whacking taught you something! Pick a skill to keep for the rest of the trip.");
    if (told) { sheet(told); }
    el.actions.textContent = "";
    game.offer.forEach(function (id) {
      offer(PERKS[id][0], PERKS[id][1], function () {
        G.learn(game, id);
        chosen("You\u2019ve got " + PERKS[id][0] + " now", "It\u2019s yours for as long as you last.");
      });
    });
  }

  // ---- the end of a game --------------------------------------------

  function finish() {
    var points = G.score(game);
    var far = game.wood + 1;
    var best = far > saved.far;
    note(0, 0.8);
    saved.best = Math.max(saved.best, points);
    saved.far = Math.max(saved.far, far);
    el.actions.textContent = "";
    say(WEEDS[game.by][0] + " got you at " + PLACES[place()][0], "You made it to wood " + far + " with " + points + " points. " +
      (best ? "That\u2019s the farthest you\u2019ve ever been!" : far === saved.far ? "That ties the farthest you\u2019ve ever been, so one more wood would do it." : "Your farthest is wood " + saved.far + ", and the woods will look different next time."));
    button("play again", restart, true).focus({ preventScroll: true });
    save();
  }

  function restart() {
    choose();
    el.actions.firstChild.focus({ preventScroll: true });
  }

  // the field guide: every plant you've picked, and what's true about it
  function drawGuide(fresh) {
    el.guide.innerHTML = "<h3>Field guide</h3><p>" + saved.found.length + " of " + PLANTS.length + " edible plants found</p><ul>" + PLANTS.map(function (p, i) {
      var found = saved.found.indexOf(i) !== -1;
      return '<li class="fg-tone-' + p[1] + (found ? " is-found" : "") + (i === fresh ? " is-fresh" : "") + '">' + svg(ART[i]) +
        "<div><b>" + (found ? p[0] : "not found yet") + "</b>" + (found ? "<p>" + p[3] + "</p>" : "") + "</div></li>";
    }).join("") + "</ul>";
  }

  // ---- keys and taps ----------------------------------------------

  var KEYS = {
    ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3,
    w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3
  };

  // only while the board has focus, so arrow keys still scroll the page
  el.board.addEventListener("keydown", function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey || !game) { return; }
    if (KEYS[event.key] !== undefined) { walk(KEYS[event.key]); }
    else if (event.key === " ") { rest(); }
    else if (event.key === "Escape" && aiming !== -1) {
      aiming = -1;
      draw();
    }
    else if (/^[1-9]$/.test(event.key) && game.bag[event.key - 1] !== undefined && !G.busy(game)) { use(event.key - 1); }
    else { return; }
    event.preventDefault();
  });

  el.board.addEventListener("click", function (event) {
    var box = el.board.getBoundingClientRect();
    var x = Math.floor((event.clientX - box.left) / box.width * G.SIZE);
    var y = Math.floor((event.clientY - box.top) / box.height * G.SIZE);
    if (x >= 0 && y >= 0 && x < G.SIZE && y < G.SIZE) { tap(y * G.SIZE + x); }
  });

  // with a mouse, pointing at a weed is enough to see its range
  el.board.addEventListener("pointermove", function (event) {
    if (event.pointerType !== "mouse" || !game || game.over) { return; }
    var box = el.board.getBoundingClientRect();
    var weed = G.weedAt(game, Math.floor((event.clientY - box.top) / box.height * G.SIZE) * G.SIZE + Math.floor((event.clientX - box.left) / box.width * G.SIZE));
    if (weed && !sees(weed.cell)) { weed = null; }
    if ((weed ? weed.id : 0) === peek) { return; }
    peek = weed ? weed.id : 0;
    drawRange();
  });

  el.sound.addEventListener("click", function () {
    saved.sound = !saved.sound;
    save();
    drawSound();
    note(4, 0.3);
  });

  // pick up where you left off, unless what was saved doesn't make sense
  function resume() {
    if (!saved.game) { return false; }
    try {
      game = saved.game;
      if (!G.CLASSES[game.kind] || !(game.hp > 0) || game.ground.length !== G.CELLS || game.ranks.length !== PLANTS.length ||
        !Array.isArray(game.floor) || !Array.isArray(game.party) || !Array.isArray(game.kept) || !G.AREAS[game.area] || !game.kept.every(function (id) { return KEEPSAKES[id]; }) || !G.STATS.every(function (stat) { return game[stat] > 0; })) { throw new Error("not a game"); }
      drawGround();
      draw();
      if (!choice()) { say("There you are!", "You stopped at " + PLACES[place()][0] + ", and the weeds waited for you."); }
      return true;
    } catch (e) { return false; }
  }

  drawSound();
  if (!resume()) { choose(); }
  drawGuide();
  root.hidden = false;
})();
