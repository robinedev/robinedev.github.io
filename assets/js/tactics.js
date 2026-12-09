/* =============================================================
   Zero Touch Tactics
   A small turn-based tactics game about IT basics.

   You command a squad of four IT tools (MDM, SSO, MFA, GitOps,
   patching, disk encryption). Each one is the real-world fix for a
   certain kind of incident, and the incidents walk toward you across
   a map. Send the right tool at the right problem and you win.

   How this file is laid out, top to bottom:
     1. Setup and settings
     2. Icons (tiny line drawings, one SVG path each)
     3. The roster: every tool and incident, with its stats
     4. Items: the two things your squad carries each round
     5. Field notes: the short lessons shown while you play
     6. Maps: one hand-drawn layout per round
     7. Building a round (random squad, spawns, and a laptop to recruit)
     8. Rules: movement, range, damage
     9. The tutorial coach
    10. Your turn (selecting, moving, attacking, recruiting, items)
    11. The incidents' turn (simple AI)
    12. Drawing the board and the side panels
    13. Starting, restarting, and the next round

   No libraries, no network calls, no tracking. The script only runs
   when the page has a #zt element, so other pages are untouched. All
   the styling lives in main.css as classes, because this site's
   content security policy blocks inline style attributes. Even unit
   positions are classes (x0..x7, y0..y6), which lets pieces glide
   between squares with a plain CSS transition.
   ============================================================= */
(function () {
  "use strict";

  /* ----- 1. Setup and settings ----- */

  var mount = document.getElementById("zt");
  // Guardrails: run once, and only where the page asked for the game.
  if (!mount || mount.dataset.ztReady) { return; }
  mount.dataset.ztReady = "1";

  var W = 8;                // board width in squares
  var H = 7;                // board height in squares
  var BEST_MATCH_BONUS = 3; // extra damage when a tool hits the incident it fixes
  var FIREWALL_DEF = 2;     // extra defense for anyone standing on a firewall

  // People who ask their OS for less motion get instant moves instead
  // of animations. Every delay in the game goes through ms().
  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function ms(n) { return reduceMotion ? 0 : n; }


  /* ----- 2. Icons -----
     Each icon is one SVG path on a 24 by 24 grid, drawn with a
     stroke (the stroke color comes from CSS). */

  var ICONS = {
    mdm: "M3 6.5A1.5 1.5 0 0 1 4.5 5h10A1.5 1.5 0 0 1 16 6.5V14H3zM1.5 17h16M18 9h3.5a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H18a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zM19.7 17.5h.1",
    idp: "M14.5 9.5a4.5 4.5 0 1 1-1.3-3.2M14.5 9.5H21M18 9.5v3M21 9.5v2.5M8.5 9.5h.01",
    mfa: "M7 2.5h10a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1zM9 9.5l2 2 4-4.5M10.5 18.5h3",
    git: "M6 4v16M6 8.5a3 3 0 1 0 0-.01M18 7.5a3 3 0 1 0 0-.01M18 10.5c0 4-6 3.5-12 6M6 17.5a3 3 0 1 0 0-.01",
    patch: "M19.5 12a7.5 7.5 0 0 1-13.4 4.6M4.5 12A7.5 7.5 0 0 1 17.9 7.4M18.4 3.4v4.3h-4.3M5.6 20.6v-4.3h4.3",
    crypt: "M6.5 10.5h11a2 2 0 0 1 2 2v6.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-6.5a2 2 0 0 1 2-2zM8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5",
    laptop: "M5 5.5h14a1 1 0 0 1 1 1V15H4V6.5a1 1 0 0 1 1-1zM2 18h20M10 10l1.5 1.5L14.5 8.5",
    phish: "M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17V7a1.5 1.5 0 0 1 1.5-1.5zM3.5 7l8.5 6 8.5-6",
    spray: "M3.5 7.5h17a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM6.5 10.5l2 3M8.5 10.5l-2 3M11 10.5l2 3M13 10.5l-2 3M15.5 10.5l2 3M17.5 10.5l-2 3",
    drift: "M3 8c3-3 6 3 9 0s6 3 9 0M3 16c3-3 6 3 9 0M15 13l3 3-3 3M21 16h-3",
    shadow: "M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5V15H3zM1.5 18h21M10 8.5a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6 1v.6M12 13.2h.01",
    cve: "M12 3l9.5 17h-19zM12 9.5v5M12 17.3h.01",
    theft: "M4 13.5V20h16v-6.5M12 15V3.5M7.5 8l4.5-4.5L16.5 8",
    insider: "M12 3.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM4.5 20.5c.8-4 3.8-6.5 7.5-6.5 1.4 0 2.6.3 3.7.9M16.5 15.5l4 4M20.5 15.5l-4 4",
    rogueai: "M7 7.5h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM12 7.5V4.5M12 3.5h.01M9.5 12.5h.01M14.5 12.5h.01M9.5 15.5h5M2.5 11.5v3M21.5 11.5v3",
    // items
    hotfix: "M9 3h6v4l3 3v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-9l3-3zM12 12v5M9.5 14.5h5",
    key: "M8 14a4 4 0 1 1 0-.01M11.5 12.5L20 4M16 8l2 2M18.5 5.5l2 2",
    // map pieces
    rack: "M5 3h14v18H5zM8 7.5h5M8 12h5M8 16.5h5M16 7.5h.01M16 12h.01M16 16.5h.01",
    desk: "M3 9h18M5 9v10M19 9v10M8 9V6.5A1.5 1.5 0 0 1 9.5 5h5A1.5 1.5 0 0 1 16 6.5V9",
    table: "M12 4a7 3 0 1 1 0 .01M12 10v9M8 19h8",
    couch: "M4 10V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2M3 11a1.5 1.5 0 0 1 3 0v2h12v-2a1.5 1.5 0 0 1 3 0v6H3zM5 17v2M19 17v2",
    cage: "M4 4h16v16H4zM8 4v16M12 4v16M16 4v16",
    firewall: "M3 6.5h18v11H3zM3 12h18M9 6.5V12M15 12v5.5"
  };
  var SVGNS = "http://www.w3.org/2000/svg";

  function icon(name) {
    var s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    s.setAttribute("class", "zt-icon");
    var p = document.createElementNS(SVGNS, "path");
    p.setAttribute("d", ICONS[name] || "");
    s.appendChild(p);
    return s;
  }


  /* ----- 3. The roster -----
     hp: health. atk: attack. def: defense, subtracted from every hit.
     mov: squares it can walk per turn. rng: [closest, farthest] it can
     hit from. fixes: the incidents this tool is the best match for. */

  var KINDS = {
    // Your tools (blue)
    mdm: {
      side: "admin", code: "MDM", name: "MDM", role: "Device management",
      hp: 20, atk: 4, def: 1, mov: 3, rng: [1, 1], fixes: ["shadow"], heal: 6,
      blurb: "Enrolls every laptop and phone, on any OS. It can also push a profile to a neighbor to restore 6 HP."
    },
    idp: {
      side: "admin", code: "SSO", name: "SSO", role: "Identity provider",
      hp: 17, atk: 6, def: 1, mov: 3, rng: [1, 2], fixes: ["phish", "rogueai"],
      blurb: "One sign-in for every app, run by an identity provider. Hits from up to 2 squares away."
    },
    mfa: {
      side: "admin", code: "MFA", name: "MFA", role: "Second factor",
      hp: 24, atk: 4, def: 4, mov: 2, rng: [1, 1], fixes: ["spray"],
      blurb: "A passkey or phone prompt on top of the password. Slow, but very tough."
    },
    git: {
      side: "admin", code: "GIT", name: "GitOps", role: "Config as code",
      hp: 16, atk: 5, def: 1, mov: 3, rng: [1, 3], fixes: ["drift", "insider"],
      blurb: "Settings live in a git repo and every change gets reviewed. Hits from up to 3 squares away."
    },
    patch: {
      side: "admin", code: "UPD", name: "Patching", role: "OS and app updates",
      hp: 18, atk: 6, def: 2, mov: 4, rng: [1, 1], fixes: ["cve"],
      blurb: "Rolls out updates fast. The quickest walker on your team."
    },
    crypt: {
      side: "admin", code: "ENC", name: "Disk encryption", role: "FileVault, BitLocker, LUKS",
      hp: 22, atk: 5, def: 3, mov: 2, rng: [1, 1], fixes: ["theft"],
      blurb: "Locks the whole disk, so a lost laptop leaks nothing."
    },
    // The laptop you can recruit. It starts gray (neutral) on the map.
    laptop: {
      side: "neutral", code: "NEW", name: "New laptop", role: "Zero-touch enrollment",
      hp: 13, atk: 3, def: 1, mov: 3, rng: [1, 1], fixes: [],
      blurb: "A brand-new laptop waiting to be set up. Walk any tool next to it to enroll it and add it to your team."
    },

    // Incidents (red). Each one has a special move ("effect") that
    // mirrors what the real thing does. A tool is immune to the effect
    // of any incident it's the best match for.
    phish: {
      side: "threat", code: "PHI", name: "Phishing", role: "Fake sign-in page",
      hp: 13, atk: 4, def: 1, mov: 4, rng: [1, 2],
      blurb: "A fake login page that hits from up to 2 squares away.",
      effect: { name: "Steals the login", short: "STOLEN",
        text: "A tool it knocks out turns red and fights for the incidents. Knock that tool out to reset it and get it back." }
    },
    spray: {
      side: "threat", code: "PWD", name: "Password spray", role: "Guessing passwords",
      hp: 15, atk: 4, def: 1, mov: 3, rng: [1, 1],
      blurb: "Tries common passwords on every account until one works.",
      effect: { name: "Lockout", short: "LOCKED",
        text: "A tool it hits gets locked out and can't move on your next turn. It can still attack from where it stands." }
    },
    drift: {
      side: "threat", code: "DRF", name: "Config drift", role: "Manual changes",
      hp: 17, atk: 3, def: 3, mov: 2, rng: [1, 1],
      blurb: "Settings changed by hand until nothing matches anymore.",
      effect: { name: "Drift", short: "DRIFT",
        text: "Each hit knocks 1 defense off the tool, down to −2, until MDM or a hotfix puts it back." }
    },
    shadow: {
      side: "threat", code: "SHD", name: "Shadow IT", role: "Unmanaged device",
      hp: 14, atk: 4, def: 1, mov: 3, rng: [1, 1],
      blurb: "A laptop nobody enrolled, holding company data.",
      effect: { name: "Off the radar", short: "",
        text: "Nobody is watching it, so it recovers 2 HP at the start of every incident turn." }
    },
    cve: {
      side: "threat", code: "CVE", name: "Zero-day", role: "Unpatched bug",
      hp: 14, atk: 5, def: 1, mov: 3, rng: [1, 1],
      blurb: "A security hole with an exploit already out there.",
      effect: { name: "Exploit", short: "EXPLOIT",
        text: "A tool it hits loses 2 HP at the start of each of your turns until MDM or a hotfix cleans it up." }
    },
    theft: {
      side: "threat", code: "LST", name: "Lost laptop", role: "Data exposure",
      hp: 13, atk: 3, def: 2, mov: 3, rng: [1, 1],
      blurb: "Left on a train with whatever is on its disk.",
      effect: { name: "Data exposure", short: "",
        text: "Its hits skip defense completely, because the data is already out. Only Disk encryption blocks it." }
    },
    insider: {
      side: "threat", code: "INS", name: "Malicious insider", role: "Bad actor with access",
      hp: 15, atk: 4, def: 2, mov: 3, rng: [1, 1],
      blurb: "Someone with real access who decides to misuse it.",
      effect: { name: "Already inside", short: "",
        text: "Firewalls guard the edge of the network, and this person is past it, so firewall squares don't protect against them." }
    },
    rogueai: {
      side: "threat", code: "AI", name: "Rogue AI agent", role: "Too much access",
      hp: 13, atk: 3, def: 1, mov: 3, rng: [1, 2],
      blurb: "An AI agent with an admin key, doing things nobody asked for.",
      effect: { name: "Machine speed", short: "",
        text: "It works faster than any person, so it hits twice every time it attacks." }
    }
  };

  var SQUAD_POOL = ["mdm", "idp", "mfa", "git", "patch", "crypt"];

  // Which tool fixes a given incident (used for hints).
  function fixerOf(kind) {
    var out = null;
    SQUAD_POOL.forEach(function (k) { if (KINDS[k].fixes.indexOf(kind) !== -1) { out = k; } });
    return out;
  }


  /* ----- 4. Items -----
     Your squad shares one of each per round. Using an item counts as
     that tool's action for the turn. */

  var ITEMS = {
    hotfix: {
      name: "Hotfix", icon: "hotfix",
      what: "Restores 8 HP to the selected tool.",
      note: "A hotfix is a small, urgent patch that goes out right away instead of waiting for the next scheduled update."
    },
    key: {
      name: "Security key", icon: "key",
      what: "Gives the selected tool +2 defense for the rest of the round.",
      note: "A hardware security key proves it's really you when you sign in, and a fake login page can't copy it."
    }
  };
  var bag; // how many of each item are left this round


  /* ----- 5. Field notes -----
     Short lessons. A "why it works" note shows the first time a tool
     lands a best-match hit, and a "what is this" note shows the first
     time an incident attacks. Each note shows once per round. */

  var WHY = {
    "mdm>shadow": "MDM enrolls a device so it gets the same settings, updates, and security as everything else. Once it's enrolled, it stops being a blind spot.",
    "idp>phish": "With SSO you sign in once at the identity provider, and apps trust it instead of asking for a password. Fewer passwords means fewer to hand over to a fake page.",
    "idp>rogueai": "Give each AI agent its own login in the identity provider, with only the access its job needs. If it goes rogue, you switch it off in one place.",
    "mfa>spray": "MFA asks for a second thing, like a passkey or a phone prompt. A guessed password alone can't get in anymore.",
    "git>drift": "With GitOps, the right settings are saved in a git repo, and a pipeline keeps putting systems back to match it. Hand-made changes get undone automatically.",
    "git>insider": "In GitOps every change needs a second person to approve it, and the history is kept forever. That makes it hard for one person to sneak in a bad change.",
    "patch>cve": "Patching installs the vendor's fix, usually to a small test group first and then everyone. The sooner it lands, the less time attackers have.",
    "crypt>theft": "Disk encryption scrambles everything until the owner unlocks it. A stranger who finds the laptop gets hardware, not data."
  };

  var WHAT = {
    shadow: "Shadow IT is a device or app that IT doesn't know about, so nobody is keeping it updated or safe.",
    phish: "Phishing is a fake email or page that tricks someone into typing their password.",
    spray: "Password spraying tries a few common passwords against lots of accounts, hoping one is weak.",
    drift: "Config drift is when systems slowly stop matching how they're supposed to be set up.",
    cve: "A zero-day is a security bug attackers can use before a fix is installed. CVE is the ID number it gets.",
    theft: "A lost laptop is a data problem, because anything readable on the disk goes with it.",
    insider: "A malicious insider is someone inside the company who uses their access to cause harm.",
    rogueai: "A rogue AI agent is an automated helper that has more access than it needs and starts doing things nobody approved."
  };

  // Shown the first time each special effect lands.
  var EFFECT_NOTE = {
    phish: "One phished password is all it takes. The attacker signs in as that tool and uses its access against you, which is why phishing-resistant sign-in matters so much.",
    spray: "Lots of failed sign-ins can lock an account. That blocks the attacker, but it also blocks the real person until IT steps in.",
    drift: "Each hand-made change is small on its own, but they add up until the device is weaker than its baseline. MDM pushes the baseline back.",
    cve: "An exploited bug keeps doing damage until someone cleans up the device. Patching first means there's nothing to exploit.",
    rogueai: "Automation runs at machine speed, so a misconfigured agent can do a lot of harm before a person notices. Keep its access small.",
    theft: "Defense like firewalls and passwords doesn't help once a laptop is in a stranger's hands. Only encryption keeps the data unreadable.",
    insider: "Perimeter tools like firewalls trust whoever is already inside. Reviews, logs, and least access are what catch an insider.",
    shadow: "A device that nobody manages never gets cleaned up, so problems on it keep coming back."
  };
  var RESET_NOTE = "When an account is compromised, IT resets the password, signs it out everywhere, and checks what it touched. Then the real owner gets it back.";

  var RECRUIT_NOTE = "Zero-touch enrollment means a new laptop ships straight to the person using it, then signs itself into MDM the first time it turns on. IT never has to touch it, which is where this game gets its name.";

  var seenNotes = {};

  function note(title, text, tone) {
    lessonEl.className = "zt-lesson is-" + tone;
    lessonEl.querySelector(".zt-lesson-title").textContent = title;
    lessonEl.querySelector(".zt-lesson-text").textContent = text;
    void lessonEl.offsetWidth; // restart the fade-in animation
    lessonEl.classList.add("is-new");
  }

  // Called on every hit. Decides whether a field note is worth showing.
  function teach(a, b, best) {
    if (a.compromised || b.compromised) { return; }
    if (a.side === "admin") {
      var pair = a.kind + ">" + b.kind;
      if (best && !seenNotes[pair]) {
        seenNotes[pair] = true;
        note("Why " + a.k.name + " beats " + b.k.name, WHY[pair], "admin");
      } else if (!best && !seenNotes["miss>" + b.kind]) {
        seenNotes["miss>" + b.kind] = true;
        var fixer = fixerOf(b.kind);
        note("Tip: try a different tool",
          b.k.name + " takes extra damage from " + (fixer ? KINDS[fixer].name : "another tool") +
          ", since that's the real-world fix for it.", "sys");
      }
    } else if (!seenNotes["what>" + a.kind]) {
      seenNotes["what>" + a.kind] = true;
      note("What is " + a.k.name + "?", WHAT[a.kind], "threat");
    }
  }


  /* ----- 6. Maps -----
     Every round is played on a different map. In a layout:
       .  open floor
       #  something in the way (racks, desks, tables, and so on)
       ~  a firewall square, worth +2 defense
     Your tools start on the left two columns and incidents on the
     right two. A map can also be flipped top to bottom for variety. */

  var MAPS = [
    { name: "Server room", block: "rack", blockName: "Server rack", look: "server",
      rows: ["........", "..#..#..", "..#..#..", "...~~...", "..#..#..", "..#..#..", "........"] },
    { name: "Open office", block: "desk", blockName: "Desk", look: "office",
      rows: ["........", "..##.##.", "........", "...~....", "........", "..##.##.", "........"] },
    { name: "Coffee shop Wi-Fi", block: "table", blockName: "Table", look: "cafe",
      rows: ["........", "..#..#..", "....#...", "..~..~..", "...#....", "..#..#..", "........"] },
    { name: "Home office", block: "couch", blockName: "Couch", look: "home",
      rows: ["........", "...##...", "........", "..~..~..", "........", "...##...", "........"] },
    { name: "Data center", block: "cage", blockName: "Cage", look: "dc",
      rows: ["........", "..#.#.#.", "........", "..~.~...", "........", "..#.#.#.", "........"] }
  ];

  var TUTORIAL_MAP = { name: "Training room", block: "desk", blockName: "Desk", look: "office",
    rows: ["........", "...#....", "........", "........", "..#.~...", "........", "........"] };


  // Lock the data tables so nothing can change the rules mid-game.
  [KINDS, ITEMS, WHY, WHAT, EFFECT_NOTE].forEach(function (table) {
    Object.keys(table).forEach(function (k) {
      if (typeof table[k] === "object") { Object.freeze(table[k]); }
    });
    Object.freeze(table);
  });
  MAPS.forEach(Object.freeze);
  Object.freeze(TUTORIAL_MAP);

  /* ----- 7. Building a round ----- */

  // A tiny seeded random number generator (mulberry32). The same seed
  // always builds the same round, which is how Retry works.
  function rngFrom(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, r) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Picks 4 random tools, one incident for each tool to fix, random
  // starting squares, and a spot in the middle for the new laptop.
  // One incident is marked critical.
  function buildRound(mapDef, s) {
    var r = rngFrom(s);
    var rows = mapDef.rows.slice();
    if (r() < 0.5) { rows.reverse(); }

    for (var tries = 0; tries < 100; tries++) {
      var left = [], right = [], mid = [];
      for (var y = 0; y < H; y++) {
        [0, 1].forEach(function (x) { if (rows[y].charAt(x) === ".") { left.push([x, y]); } });
        [6, 7].forEach(function (x) { if (rows[y].charAt(x) === ".") { right.push([x, y]); } });
        [3, 4].forEach(function (x) { if (rows[y].charAt(x) === ".") { mid.push([x, y]); } });
      }
      left = shuffle(left, r).slice(0, 4);
      right = shuffle(right, r).slice(0, 5);
      var spot = shuffle(mid, r)[0];
      if (!connected(rows, left.concat(right, [spot]))) { continue; }

      var squad = shuffle(SQUAD_POOL, r).slice(0, 4);
      var foes = shuffle(squad.map(function (k) {
        var f = KINDS[k].fixes;
        return f[Math.floor(r() * f.length)];
      }), r);
      // From round 3 on, a fifth incident joins.
      if (round >= 3) { foes.push(KINDS[squad[0]].fixes[Math.floor(r() * KINDS[squad[0]].fixes.length)]); }
      var critical = Math.floor(r() * foes.length);

      var list = [];
      squad.forEach(function (k, i) { list.push(makeUnit(k, left[i][0], left[i][1], false)); });
      foes.forEach(function (k, i) { list.push(makeUnit(k, right[i][0], right[i][1], i === critical)); });
      list.push(makeUnit("laptop", spot[0], spot[1], false));
      return { map: rows, def: mapDef, units: list };
    }
    return buildRound(mapDef, s + 1);
  }

  // The tutorial is fixed: two tools, two weak incidents, no laptop.
  function buildTutorial() {
    return {
      map: TUTORIAL_MAP.rows.slice(),
      def: TUTORIAL_MAP,
      units: [
        makeUnit("mdm", 1, 2, false),
        makeUnit("idp", 1, 4, false),
        makeUnit("shadow", 4, 2, false, { hp: 6, atk: 2 }),
        makeUnit("phish", 5, 3, false, { hp: 15, atk: 2, mov: 2 })
      ]
    };
  }

  // True if every listed square can walk to every other one.
  function connected(rows, pts) {
    var seen = {}, q = [pts[0]];
    seen[key(pts[0][0], pts[0][1])] = true;
    while (q.length) {
      var c = q.shift();
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + DIRS[i][0], ny = c[1] + DIRS[i][1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || rows[ny].charAt(nx) === "#" ||
            seen[key(nx, ny)]) { continue; }
        seen[key(nx, ny)] = true;
        q.push([nx, ny]);
      }
    }
    return pts.every(function (p) { return seen[key(p[0], p[1])]; });
  }

  var nextId = 1;
  // A unit copies its stats from the roster, so one critical incident
  // can be tougher without changing the others.
  function makeUnit(kind, x, y, critical, mod) {
    var k = KINDS[kind];
    var s = { hp: k.hp, atk: k.atk, def: k.def, mov: k.mov, rng: k.rng };
    if (critical) { s.hp += 4; s.atk += 1; }
    if (mod) { Object.keys(mod).forEach(function (m) { s[m] = mod[m]; }); }
    return {
      id: nextId++, kind: kind, k: k, s: s, side: k.side, critical: critical,
      name: (critical ? "Critical " : "") + k.name,
      x: x, y: y, hp: s.hp, done: false,
      compromised: false,
      st: {} // statuses: lock (turn it's locked), drift (0 to 2), exploit (true/false)
    };
  }


  /* ----- 8. Rules ----- */

  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var map, mapDef, units, turn, phase, sel, origin, moves, targets, heals, recruits,
      danger, reachTiles, focusIdx, pending, logLines, timers, mode, tut, seed, round, mapOrder;

  function tile(x, y) { return map[y].charAt(x); }
  function inBounds(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
  function key(x, y) { return x + "," + y; }
  function dist(a, b, c, d) { return Math.abs(a - c) + Math.abs(b - d); }
  function isIn(list, u) { return !!list && list.indexOf(u) !== -1; }

  function unitAt(x, y) {
    for (var i = 0; i < units.length; i++) {
      if (units[i].hp > 0 && units[i].x === x && units[i].y === y) { return units[i]; }
    }
    return null;
  }

  function alive(side) {
    return units.filter(function (u) { return u.hp > 0 && u.side === side; });
  }

  // Tools and incidents fight each other. Nobody fights the neutral laptop.
  function foes(a, b) {
    return a.side !== b.side && a.side !== "neutral" && b.side !== "neutral";
  }

  // setTimeout that we can cancel all at once on restart.
  function later(fn, n) {
    var t = setTimeout(function () {
      timers.splice(timers.indexOf(t), 1);
      fn();
    }, ms(n));
    timers.push(t);
  }

  // A locked-out tool can't move this turn.
  function moveOf(u) { return u.st.lock === turn ? 0 : u.s.mov; }

  // True if a tool is immune to this incident's effect, which is the
  // case when the tool is the real-world fix for it.
  function shrugs(u, kind) { return u.side === "admin" && u.k.fixes.indexOf(kind) !== -1; }

  // Defense against one attacker, counting statuses and the square.
  function defOf(b, a) {
    if (a.kind === "theft" && !shrugs(b, "theft")) { return 0; }
    var d = b.s.def - (b.st.drift || 0);
    if (tile(b.x, b.y) === "~" && (a.kind !== "insider" || shrugs(b, "insider"))) { d += FIREWALL_DEF; }
    return Math.max(0, d);
  }

  // Every square a unit can end its move on. It can walk past friends
  // but not through anyone else, and it can't stop on anyone.
  function reach(u) {
    var out = {}, seen = {}, q = [[u.x, u.y, 0]];
    seen[key(u.x, u.y)] = true;
    out[key(u.x, u.y)] = true;
    while (q.length) {
      var c = q.shift();
      if (c[2] >= moveOf(u)) { continue; }
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + DIRS[i][0], ny = c[1] + DIRS[i][1];
        if (!inBounds(nx, ny) || tile(nx, ny) === "#" || seen[key(nx, ny)]) { continue; }
        var o = unitAt(nx, ny);
        if (o && o.side !== u.side) { continue; }
        seen[key(nx, ny)] = true;
        if (!o) { out[key(nx, ny)] = true; }
        q.push([nx, ny, c[2] + 1]);
      }
    }
    return out;
  }

  // Every square a unit could hit if it stood on any of the given squares.
  function strikeZone(u, from) {
    var out = {};
    Object.keys(from).forEach(function (k) {
      var p = k.split(","), x = +p[0], y = +p[1];
      for (var dy = -u.s.rng[1]; dy <= u.s.rng[1]; dy++) {
        for (var dx = -u.s.rng[1]; dx <= u.s.rng[1]; dx++) {
          var d = Math.abs(dx) + Math.abs(dy);
          if (d >= u.s.rng[0] && d <= u.s.rng[1] && inBounds(x + dx, y + dy) &&
              tile(x + dx, y + dy) !== "#") { out[key(x + dx, y + dy)] = true; }
        }
      }
    });
    return out;
  }

  // Walking distance from every square to the nearest tool. Incidents
  // use this to find their way around obstacles.
  function distanceToTools() {
    var d = {}, q = [];
    alive("admin").forEach(function (u) { d[key(u.x, u.y)] = 0; q.push([u.x, u.y]); });
    while (q.length) {
      var c = q.shift(), cd = d[key(c[0], c[1])];
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + DIRS[i][0], ny = c[1] + DIRS[i][1];
        if (!inBounds(nx, ny) || tile(nx, ny) === "#" || d[key(nx, ny)] !== undefined) { continue; }
        d[key(nx, ny)] = cd + 1;
        q.push([nx, ny]);
      }
    }
    return d;
  }

  function inRange(a, ax, ay, b) {
    var r = dist(ax, ay, b.x, b.y);
    return r >= a.s.rng[0] && r <= a.s.rng[1];
  }

  // Damage is attack minus defense, never less than 1. No dice.
  // hits is 2 for the rogue AI, which strikes twice.
  function damage(a, b) {
    var best = a.side === "admin" && a.k.fixes.indexOf(b.kind) !== -1 && !b.compromised;
    return {
      dmg: Math.max(1, a.s.atk + (best ? BEST_MATCH_BONUS : 0) - defOf(b, a)),
      best: best,
      hits: a.kind === "rogueai" && !shrugs(b, "rogueai") ? 2 : 1
    };
  }

  function targetsFrom(u, x, y) {
    return units.filter(function (o) { return o.hp > 0 && foes(u, o) && inRange(u, x, y, o); });
  }

  function healsFrom(u, x, y) {
    if (!u.k.heal) { return []; }
    return units.filter(function (o) {
      return o.hp > 0 && o !== u && o.side === u.side && dist(x, y, o.x, o.y) === 1 &&
        (o.hp < o.s.hp || o.st.drift || o.st.exploit);
    });
  }

  // Neutral laptops right next to a tool can be recruited.
  function recruitsFrom(u, x, y) {
    if (u.side !== "admin") { return []; }
    return units.filter(function (o) { return o.hp > 0 && o.side === "neutral" && dist(x, y, o.x, o.y) === 1; });
  }

  // One hit, with its animation, log line, and any special effect.
  function strike(a, b) {
    var r = damage(a, b);
    b.hp = Math.max(0, b.hp - r.dmg);
    teach(a, b, r.best);
    lunge(a, b);
    later(function () { hit(b, r.dmg, r.best); }, 140);
    var line = a.name + " hits " + b.name + " for " + r.dmg + (r.best ? ", best match" : "") + ".";
    if (b.hp === 0 && b.compromised) {
      log(line, a.side);
      restore(b, a);
      return;
    }
    if (b.hp === 0 && a.kind === "phish" && b.side === "admin" && !shrugs(b, "phish")) {
      log(line, a.side);
      compromise(b, a);
      return;
    }
    if (b.hp === 0) { line += " " + b.name + (b.side === "threat" ? " is fixed." : " is down."); }
    log(line, a.side);
    if (b.hp > 0) { applyEffect(a, b); }
  }

  // Lockout, drift, and exploit stick to a tool after a hit.
  function applyEffect(a, b) {
    if (b.side !== "admin" || shrugs(b, a.kind)) { return; }
    var tag = null;
    if (a.kind === "spray") { b.st.lock = turn + 1; tag = "Locked out"; }
    if (a.kind === "drift" && (b.st.drift || 0) < 2) { b.st.drift = (b.st.drift || 0) + 1; tag = "−1 DEF"; }
    if (a.kind === "cve" && !b.st.exploit) { b.st.exploit = true; tag = "Exploited"; }
    if (!tag) { return; }
    later(function () { pop(b, tag, "dmg"); }, 420);
    effectNote(a.kind);
  }

  function effectNote(kind) {
    if (seenNotes["fx>" + kind]) { return; }
    seenNotes["fx>" + kind] = true;
    note(KINDS[kind].effect.name, EFFECT_NOTE[kind], "threat");
  }

  // Phishing knocked out a tool: it switches sides at half health.
  function compromise(b, a) {
    b.side = "threat";
    b.compromised = true;
    b.hp = Math.ceil(b.s.hp / 2);
    b.st = {};
    b.done = true;
    b.name = "Compromised " + b.k.name;
    log(b.k.name + "'s login is stolen. It now fights for the incidents.", "threat");
    later(function () { pop(b, "Compromised", "dmg"); fx(b, "is-turned", 700); }, 420);
    effectNote(a.kind);
  }

  // A compromised tool was knocked out: reset it and take it back.
  function restore(b, a) {
    b.side = "admin";
    b.compromised = false;
    b.hp = Math.ceil(b.s.hp / 3);
    b.st = {};
    b.done = true;
    b.name = b.k.name;
    log(a.name + " resets " + b.k.name + "'s login, and it's back on your team.", "admin");
    later(function () { pop(b, "Reset", "heal"); fx(b, "is-healed", 600); }, 420);
    if (!seenNotes.reset) { seenNotes.reset = true; note("Reset and recovered", RESET_NOTE, "admin"); }
  }

  // Clears drift and exploit. MDM profiles and hotfixes do this.
  function cleanUp(u) {
    var had = u.st.drift || u.st.exploit;
    u.st.drift = 0;
    u.st.exploit = false;
    return had;
  }

  // An attack (twice for the rogue AI), then a hit back if the
  // defender survives, is still an enemy, and can reach.
  function fight(a, b, done) {
    var hits = damage(a, b).hits, n = 0;
    function swing() {
      strike(a, b);
      n += 1;
      later(function () {
        if (n < hits && b.hp > 0 && a.hp > 0 && foes(a, b)) { swing(); return; }
        if (b.hp > 0 && a.hp > 0 && foes(a, b) && inRange(b, b.x, b.y, a)) {
          strike(b, a);
          later(done, 520);
        } else {
          done();
        }
      }, 520);
    }
    swing();
  }

  // The battle forecast: what each side deals if you attack now.
  function forecast(a, b) {
    var r = damage(a, b);
    var left = Math.max(0, b.hp - r.dmg * r.hits);
    var back = left > 0 && inRange(b, b.x, b.y, a) ? damage(b, a) : null;
    return {
      a: a, b: b, dmg: r.dmg, hits: r.hits, best: r.best, left: left,
      back: back ? back.dmg : null, backHits: back ? back.hits : 0,
      mine: back ? Math.max(0, a.hp - back.dmg * back.hits) : a.hp
    };
  }


  /* ----- 9. The tutorial coach -----
     Each step teaches one thing and waits for one action. "kind" is
     the piece that gets a gold ring. */

  var COACH = [
    { on: "select", kind: "mdm",
      text: "Blue pieces are your IT tools, and red pieces are incidents you need to fix. Tap MDM to pick it up." },
    { on: "move", kind: null,
      text: "Blue squares show where MDM can move, and red squares show what it could hit from there. Tap the square with the gold ring." },
    { on: "attack", kind: "shadow",
      text: "Shadow IT is in reach. Tap it once to see the battle forecast, then tap it again to attack. MDM is the real fix for unmanaged devices, so it's a best match worth +3 damage." },
    { on: "attack", kind: "phish",
      text: "Now tap SSO, move it near the Phishing piece, and tap Phishing twice to attack. SSO can hit from 2 squares away." },
    { on: "turn", kind: "phish",
      text: "When all your tools have moved, the incidents take their turn. Tap any red piece to see its stats, its special move, and where it can reach." },
    { on: "win", kind: "phish",
      text: "It's your turn again, so finish off Phishing with either tool. In real rounds you'll also find a gray laptop to recruit and two items to use." }
  ];

  function coachStep() { return mode === "tutorial" && tut < COACH.length ? COACH[tut] : null; }

  function coach(event) {
    var c = coachStep();
    if (!c) { return; }
    if (event === c.on) { tut += 1; }
    if (event === "win") { tut = COACH.length; }
    drawCoach();
  }

  function drawCoach() {
    var c = coachStep();
    coachEl.hidden = !c;
    if (!c) { return; }
    coachEl.querySelector(".zt-coach-step").textContent = "Step " + (tut + 1) + " of " + COACH.length;
    coachEl.querySelector(".zt-coach-text").textContent = c.text;
  }


  /* ----- 10. Your turn -----
     phase is one of: idle (nothing picked), selected (tool picked,
     not moved), moved (moved, choosing an action), anim (an attack
     is playing), enemy (incidents moving), over (round finished). */

  function clear() {
    sel = null; origin = null; pending = null;
    moves = targets = heals = recruits = danger = reachTiles = null;
  }

  function select(u) {
    clear();
    sel = u;
    origin = { x: u.x, y: u.y };
    moves = reach(u);
    reachTiles = strikeZone(u, moves);
    targets = targetsFrom(u, u.x, u.y);
    recruits = recruitsFrom(u, u.x, u.y);
    heals = [];
    phase = "selected";
    inspect(u, u.st.lock === turn
      ? "Locked out this turn, so it can't move. Tap it again to act from here."
      : "Tap a blue square to move, or tap " + u.k.name + " again to stay put.");
    var c = coachStep();
    if (c && c.on === "select" && u.kind === c.kind) { coach("select"); }
  }

  function afterMove() {
    phase = "moved";
    moves = null;
    var here = {}; here[key(sel.x, sel.y)] = true;
    reachTiles = strikeZone(sel, here);
    targets = targetsFrom(sel, sel.x, sel.y);
    heals = healsFrom(sel, sel.x, sel.y);
    recruits = recruitsFrom(sel, sel.x, sel.y);
    var c = coachStep();
    if (c && c.on === "move") { coach("move"); }
    if (sel.st.lock === turn) { log(sel.name + " is locked out and can't move this turn.", "threat"); }
    if (mode === "tutorial" && !targets.length && coachStep() && coachStep().on === "attack") {
      coachEl.querySelector(".zt-coach-text").textContent =
        "Nothing is in reach from there. Tap Cancel and try a square closer to the red piece.";
    }
    var hint = recruits.length ? "Tap the gray laptop to enroll it, or pick a target."
      : targets.length ? "Tap a target with a ring to see the battle forecast."
      : heals.length ? "Tap a teammate with a green ring to restore HP, or tap Wait."
      : "Nothing in reach here. Use an item, tap Wait, or Cancel to undo the move.";
    inspect(sel, hint);
  }

  function finish(u) {
    u.done = true;
    clear();
    phase = "idle";
    render();
    if (checkEnd()) { return; }
    if (alive("admin").every(function (a) { return a.done; })) {
      enemyPhase();
    } else {
      inspect(null);
    }
  }

  function attack(u) {
    var a = sel;
    phase = "anim";
    moves = targets = heals = recruits = reachTiles = null;
    render();
    var c = coachStep();
    if (c && c.on === "attack" && c.kind === u.kind) { tut += 1; drawCoach(); }
    fight(a, u, function () { finish(a); });
  }

  // First tap on a target shows the battle forecast. A second tap on
  // the same target attacks, so nothing happens by accident.
  function aim(u) {
    if (pending === u) { attack(u); return; }
    pending = u;
    inspect(u, "Tap " + u.k.code + " again to attack, or tap another square to look around.", forecast(sel, u));
    render();
  }

  // Recruiting flips the laptop to your side. It can act next turn.
  function recruit(u) {
    u.side = "admin";
    u.name = "Enrolled laptop";
    u.done = true;
    pop(u, "Joined", "heal");
    fx(u, "is-healed", 600);
    log(sel.name + " enrolls the new laptop, and it joins your team.", "admin");
    note("Zero-touch enrollment", RECRUIT_NOTE, "admin");
    finish(sel);
  }

  // Items act on the selected tool and use up its action.
  function useItem(id) {
    if (!sel || !bag[id] || (phase !== "selected" && phase !== "moved")) { return; }
    var u = sel;
    if (id === "hotfix") {
      var amt = Math.min(8, u.s.hp - u.hp);
      u.hp += amt;
      var fixed = cleanUp(u);
      pop(u, "+" + amt, "heal");
      log(u.name + " installs a hotfix and restores " + amt + " HP" + (fixed ? ", clearing its bad settings." : "."), "admin");
    } else {
      u.s = Object.assign({}, u.s, { def: u.s.def + 2 });
      pop(u, "+2 DEF", "heal");
      log(u.name + " picks up a security key, +2 defense.", "admin");
    }
    bag[id] -= 1;
    fx(u, "is-healed", 500);
    note(ITEMS[id].name, ITEMS[id].note, "admin");
    finish(u);
  }

  // Every tap on the board lands here.
  function onCell(x, y) {
    if (phase === "enemy" || phase === "over" || phase === "anim") { return; }
    var u = unitAt(x, y);

    if (phase === "idle") {
      if (u && u.side === "admin" && !u.done) {
        select(u);
      } else if (u && u.side === "threat") {
        // Tapping an incident shows its stats and toggles its danger zone.
        danger = danger && danger.of === u ? null : { of: u, tiles: strikeZone(u, reach(u)) };
        inspect(u, danger ? "Purple squares show everywhere it could hit next turn. Tap it again to hide them." : null);
      } else {
        danger = null;
        inspect(u);
      }
      render();
      return;
    }

    if (phase === "selected") {
      if (u === sel) { afterMove(); render(); return; }
      if (u && isIn(targets, u)) { aim(u); return; }
      pending = null;
      if (u && isIn(recruits, u)) { recruit(u); return; }
      if (u && u.side === "admin" && !u.done) { select(u); render(); return; }
      if (moves[key(x, y)] && !u) {
        sel.x = x; sel.y = y;
        afterMove(); render(); return;
      }
      clear(); phase = "idle"; inspect(u); render();
      return;
    }

    if (phase === "moved") {
      if (u && isIn(targets, u)) { aim(u); return; }
      pending = null;
      if (u && isIn(recruits, u)) { recruit(u); return; }
      if (u && isIn(heals, u)) {
        var amt = Math.min(sel.k.heal, u.s.hp - u.hp);
        u.hp += amt;
        var fixed = cleanUp(u);
        pop(u, amt ? "+" + amt : "Fixed", "heal");
        fx(u, "is-healed", 500);
        log(sel.name + " pushes a profile to " + u.name + (amt ? " and restores " + amt + " HP" : "") +
          (fixed ? (amt ? ", clearing its bad settings." : " and clears its bad settings.") : "."), "admin");
        finish(sel); return;
      }
      if (u === sel) { wait(); return; }
      inspect(u, u && u.side === "threat" ? "Out of reach from here." : "Tap a target with a ring, or choose Wait or Cancel.");
      render();
    }
  }

  // Hover or keyboard focus shows details without committing.
  function onHover(x, y) {
    if (phase === "enemy" || phase === "anim") { return; }
    var u = unitAt(x, y);
    if (sel && pending) {
      return; // keep the forecast up until the player decides
    } else if (sel && u && isIn(targets, u)) {
      inspect(u, "Tap it to lock in this forecast.", forecast(sel, u));
    } else if (sel && u && isIn(heals, u)) {
      inspect(u, "Push a profile here to restore " + Math.min(sel.k.heal, u.s.hp - u.hp) + " HP and clear drift or exploits.");
    } else if (sel && u && isIn(recruits, u)) {
      inspect(u, "Tap to enroll it. It joins your team and can move next turn.");
    } else if (u) {
      inspect(u);
    } else if (tile(x, y) === "~") {
      terrain("firewall", "Firewall", "Anyone standing here gets +2 defense.");
    } else if (tile(x, y) === "#") {
      terrain(mapDef.block, mapDef.blockName, "Nobody can walk through this square.");
    }
  }

  function cancel() {
    if (phase !== "selected" && phase !== "moved") { return; }
    if (sel) { sel.x = origin.x; sel.y = origin.y; }
    clear(); phase = "idle"; inspect(null); render();
  }

  function wait() {
    if (phase === "selected" || phase === "moved") {
      log(sel.name + " waits.", "admin");
      finish(sel);
    }
  }

  function endTurn() {
    if (phase !== "idle" && phase !== "selected" && phase !== "moved") { return; }
    clear();
    enemyPhase();
  }


  /* ----- 11. The incidents' turn -----
     One incident at a time. Each one attacks whatever it can hurt the
     most (a knockout counts extra). If nothing is in reach, it walks
     toward the nearest tool. */

  function enemyPhase() {
    phase = "enemy";
    clear();
    render();
    inspect(null);
    banner("Incident phase", "threat");
    // Shadow IT recovers a little every incident turn.
    alive("threat").forEach(function (t) {
      if (t.kind === "shadow" && t.hp < t.s.hp) {
        t.hp = Math.min(t.s.hp, t.hp + 2);
        later(function () { pop(t, "+2", "heal"); }, 300);
        effectNote("shadow");
      }
    });
    var queue = alive("threat"), i = 0;
    function step() {
      if (checkEnd()) { return; }
      if (i >= queue.length) { coach("turn"); startTurn(); return; }
      var t = queue[i++];
      if (t.hp <= 0 || t.side !== "threat") { step(); return; }
      var plan = decide(t);
      var moved = plan.x !== t.x || plan.y !== t.y;
      t.x = plan.x; t.y = plan.y;
      render();
      if (plan.target) {
        later(function () { fight(t, plan.target, function () { later(step, 140); }); }, moved ? 360 : 100);
      } else {
        later(step, moved ? 380 : 60);
      }
    }
    later(step, 900);
  }

  function decide(t) {
    var opts = reach(t), best = null;
    Object.keys(opts).forEach(function (k) {
      var p = k.split(","), x = +p[0], y = +p[1];
      targetsFrom(t, x, y).forEach(function (a) {
        var r = damage(t, a), d = r.dmg * r.hits;
        var score = d * 10 + (d >= a.hp ? 100 : 0) - a.hp +
          (tile(x, y) === "~" ? 2 : 0) - dist(t.x, t.y, x, y) * 0.1;
        if (!best || score > best.score) { best = { score: score, x: x, y: y, target: a }; }
      });
    });
    if (best) { return best; }
    var f = distanceToTools(), go = null;
    Object.keys(opts).forEach(function (k) {
      var d = f[k] === undefined ? 99 : f[k];
      if (!go || d < go.d) { go = { d: d, k: k }; }
    });
    var p = (go ? go.k : key(t.x, t.y)).split(",");
    return { x: +p[0], y: +p[1], target: null };
  }

  function startTurn() {
    turn += 1;
    units.forEach(function (u) { u.done = false; });
    phase = "idle";
    log("Turn " + turn + ".", "sys");
    // Exploited tools keep losing HP until someone cleans them up.
    alive("admin").forEach(function (u) {
      if (u.st.exploit && u.hp > 1) {
        var n = Math.min(2, u.hp - 1);
        u.hp -= n;
        later(function () { pop(u, "−" + n, "dmg"); fx(u, "is-hit", 360); }, 500);
        log(u.name + " is still exploited and loses " + n + " HP.", "threat");
      }
    });
    banner("Your turn", "admin");
    render();
    inspect(null);
  }

  function checkEnd() {
    if (phase === "over") { return true; }
    if (!alive("threat").length) {
      if (mode === "tutorial") {
        coach("win");
        end(true, "Tutorial done",
          "That's the whole game. Send each tool after the incident it fixes, and stay out of reach when you can.",
          "Play round 1");
        return true;
      }
      end(true, "Round " + round + " cleared",
        "Every incident is fixed, with " + alive("admin").length + " tools still standing. Nobody had to file a ticket.",
        "Next map");
      return true;
    }
    if (!alive("admin").length) {
      end(false, "Round lost",
        "Every tool is down, which happens. Try this map again, or move on to the next one.",
        "Next map");
      return true;
    }
    return false;
  }


  /* ----- 12. Drawing ----- */

  var tilesEl = mount.querySelector(".zt-tiles");
  var unitsEl = mount.querySelector(".zt-units");
  var infoEl = mount.querySelector(".zt-info");
  var logEl = mount.querySelector(".zt-log");
  var lessonEl = mount.querySelector(".zt-lesson");
  var coachEl = mount.querySelector(".zt-coach");
  var startEl = mount.querySelector(".zt-start");
  var mapNameEl = mount.querySelector(".zt-map");
  var turnEl = mount.querySelector(".zt-turn");
  var onlineEl = mount.querySelector(".zt-online");
  var openEl = mount.querySelector(".zt-open");
  var phaseEl = mount.querySelector(".zt-phase");
  var endEl = mount.querySelector(".zt-end");
  var btn = function (n) { return mount.querySelector("[data-zt='" + n + "']"); };
  var cells = [];
  var unitEls = {};

  // Builds the 8 by 7 grid of buttons once, and wires up input.
  function build() {
    for (var y = 0; y < H; y++) {
      var row = document.createElement("div");
      row.className = "zt-row";
      row.setAttribute("role", "row");
      for (var x = 0; x < W; x++) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "gridcell");
        b.tabIndex = -1;
        b.dataset.x = x;
        b.dataset.y = y;
        row.appendChild(b);
        cells.push(b);
      }
      tilesEl.appendChild(row);
    }
    // Only accept clicks on our own squares, with whole-number
    // coordinates that sit on the board.
    function cellOf(e) {
      var b = e.target.closest("button");
      if (!b || !tilesEl.contains(b)) { return null; }
      var x = Number(b.dataset.x), y = Number(b.dataset.y);
      return Number.isInteger(x) && Number.isInteger(y) && inBounds(x, y) ? b : null;
    }
    tilesEl.addEventListener("click", function (e) {
      var b = cellOf(e);
      if (!b) { return; }
      focusIdx = +b.dataset.y * W + +b.dataset.x;
      onCell(+b.dataset.x, +b.dataset.y);
    });
    tilesEl.addEventListener("mouseover", function (e) {
      var b = cellOf(e);
      if (b) { onHover(+b.dataset.x, +b.dataset.y); }
    });
    tilesEl.addEventListener("focusin", function (e) {
      var b = cellOf(e);
      if (b) { onHover(+b.dataset.x, +b.dataset.y); }
    });
    // Arrow keys move the focus around the board, Escape cancels.
    tilesEl.addEventListener("keydown", function (e) {
      var x = focusIdx % W, y = Math.floor(focusIdx / W);
      var m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (m) {
        e.preventDefault();
        focusIdx = Math.min(H - 1, Math.max(0, y + m[1])) * W + Math.min(W - 1, Math.max(0, x + m[0]));
        render();
        cells[focusIdx].focus();
      } else if (e.key === "Escape") {
        cancel();
      }
    });
    btn("wait").addEventListener("click", wait);
    btn("cancel").addEventListener("click", cancel);
    btn("end").addEventListener("click", endTurn);
    btn("hotfix").addEventListener("click", function () { useItem("hotfix"); });
    btn("key").addEventListener("click", function () { useItem("key"); });
    btn("reset").addEventListener("click", function () { mode === "tutorial" ? startTutorial() : startRound(round, seed); });
    btn("new").addEventListener("click", function () { startRound(round + 1); });
    btn("tutorial").addEventListener("click", startTutorial);
    btn("again").addEventListener("click", function () { mode === "tutorial" ? startRound(1) : startRound(round + 1); });
    btn("retry").addEventListener("click", function () { mode === "tutorial" ? startTutorial() : startRound(round, seed); });
    btn("learn").addEventListener("click", function () { hideStart(); startTutorial(); });
    btn("skip").addEventListener("click", function () { hideStart(); startRound(1); });
    btn("skip-tut").addEventListener("click", function () { startRound(1); });
  }

  // Draws the map pieces (obstacles and firewalls) for a new round.
  function drawTerrain() {
    mount.className = mount.className.replace(/\blook-\w+/g, "").trim() + " look-" + mapDef.look;
    cells.forEach(function (b, i) {
      var t = tile(i % W, Math.floor(i / W));
      b.textContent = "";
      if (t === "#") { b.appendChild(icon(mapDef.block)); }
      if (t === "~") { b.appendChild(icon("firewall")); }
    });
  }

  // Creates a unit's piece the first time it's drawn.
  function unitEl(u) {
    var el = unitEls[u.id];
    if (el) { return el; }
    el = document.createElement("div");
    var piece = document.createElement("div");
    piece.className = "zt-piece";
    piece.appendChild(icon(u.kind));
    var code = document.createElement("span");
    code.className = "zt-code";
    code.textContent = u.k.code;
    var bar = document.createElement("span");
    bar.className = "zt-bar";
    bar.appendChild(document.createElement("span"));
    piece.appendChild(code);
    piece.appendChild(bar);
    el.appendChild(piece);
    var tag = document.createElement("span");
    tag.className = "zt-tag";
    el.appendChild(tag);
    if (u.critical) {
      var badge = document.createElement("span");
      badge.className = "zt-badge";
      badge.textContent = "!";
      el.appendChild(badge);
    }
    el.setAttribute("aria-hidden", "true");
    unitsEl.appendChild(el);
    unitEls[u.id] = el;
    return el;
  }

  function hpClass(u) { return "hp" + Math.max(0, Math.ceil(u.hp / u.s.hp * 10)); }

  // Redraws square highlights, unit positions, buttons, and the status line.
  function render() {
    var cs = coachStep();
    for (var i = 0; i < cells.length; i++) {
      var b = cells[i], x = i % W, y = Math.floor(i / W);
      var u = unitAt(x, y), t = tile(x, y);
      var cls = ["zt-tile", (x + y) % 2 ? "is-alt" : ""];
      if (t === "#") { cls.push("is-block"); }
      if (t === "~") { cls.push("is-firewall"); }
      if (moves && moves[key(x, y)] && !u) { cls.push("is-move"); }
      else if (reachTiles && reachTiles[key(x, y)] && t !== "#" && !(u && u.side !== "threat")) { cls.push("is-reach"); }
      if (danger && danger.tiles[key(x, y)]) { cls.push("is-danger"); }
      if (u && u === sel) { cls.push("is-sel"); }
      if (u && isIn(targets, u)) { cls.push("is-target"); }
      if (u && u === pending) { cls.push("is-aimed"); }
      if (u && (isIn(heals, u) || isIn(recruits, u))) { cls.push("is-heal"); }
      // gold ring for the tutorial
      if (cs && phase !== "enemy" && phase !== "anim") {
        if (u && cs.kind && u.kind === cs.kind && (cs.on !== "attack" || isIn(targets, u) || !sel)) { cls.push("is-coach"); }
        if (cs.on === "attack" && cs.kind === "phish" && !sel && u && u.kind === "idp" && !u.done) { cls.push("is-coach"); }
        if (cs.on === "move" && !u && x === 3 && y === 2) { cls.push("is-coach"); }
      }
      b.className = cls.join(" ").trim();
      b.tabIndex = i === focusIdx ? 0 : -1;
      b.setAttribute("aria-label", label(x, y, u, t));
    }

    units.forEach(function (u) {
      var el = unitEl(u);
      var c = ["zt-unit", "is-" + u.side, "x" + u.x, "y" + u.y];
      if (u.critical) { c.push("is-critical"); }
      if (u.compromised) { c.push("is-compromised"); }
      if (u === pending) { c.push("is-aimed"); }
      if (u.side === "admin" && !u.done && phase === "idle") { c.push("is-ready"); }
      if (u.done && phase !== "enemy") { c.push("is-done"); }
      if (u === sel) { c.push("is-sel"); }
      if (sel && u.side === "threat" && sel.k.fixes.indexOf(u.kind) !== -1) { c.push("is-match"); }
      if (u.hp <= 0) { c.push("is-gone"); }
      if (u.hp > 0 && u.hp / u.s.hp <= 0.34) { c.push("is-low"); }
      (el.dataset.fx || "").split(" ").forEach(function (f) { if (f) { c.push(f); } });
      el.className = c.join(" ");
      el.querySelector(".zt-bar span").className = hpClass(u);
      var tag = statusTags(u)[0] || "";
      el.querySelector(".zt-tag").textContent = tag;
      el.classList.toggle("has-tag", !!tag);
    });

    mapNameEl.textContent = mode === "tutorial" ? "Tutorial" : "Round " + round + " · " + mapDef.name;
    turnEl.textContent = turn;
    onlineEl.textContent = alive("admin").length;
    openEl.textContent = alive("threat").length;
    var acting = phase === "selected" || phase === "moved";
    btn("wait").disabled = !acting;
    btn("cancel").disabled = !acting;
    btn("end").disabled = !(phase === "idle" || acting);
    ["hotfix", "key"].forEach(function (id) {
      var b = btn(id);
      b.querySelector(".zt-count").textContent = "×" + (bag ? bag[id] : 0);
      b.disabled = !acting || !bag || !bag[id] ||
        (id === "hotfix" && sel && sel.hp >= sel.s.hp && !sel.st.drift && !sel.st.exploit);
    });
    mount.classList.toggle("is-enemy", phase === "enemy");
  }

  // Screen reader label for each square, like "D3: your MDM, 16 of 16 HP".
  function label(x, y, u, t) {
    var s = String.fromCharCode(65 + x) + (y + 1) + ": ";
    if (u) {
      s += (u.side === "admin" ? "your " : u.side === "neutral" ? "unenrolled " : "incident ") +
        u.name + ", " + u.hp + " of " + u.s.hp + " HP" + (u.done ? ", already moved" : "") +
        (statusTags(u).length ? ", " + statusTags(u).join(", ").toLowerCase() : "");
      if (isIn(targets, u)) { s += ", can attack"; }
      if (isIn(heals, u)) { s += ", can heal"; }
      if (isIn(recruits, u)) { s += ", can enroll"; }
    } else if (t === "#") {
      s += mapDef.blockName.toLowerCase();
    } else {
      s += t === "~" ? "firewall" : "open";
      if (moves && moves[key(x, y)]) { s += ", can move here"; }
      if (danger && danger.tiles[key(x, y)]) { s += ", in an incident's reach"; }
    }
    return s;
  }

  // Adds a class to a piece for a moment (lunges, hit flashes, heals).
  function fx(u, cls, n) {
    var el = unitEl(u);
    el.dataset.fx = ((el.dataset.fx || "") + " " + cls).trim();
    render();
    later(function () {
      el.dataset.fx = (el.dataset.fx || "").split(" ").filter(function (f) { return f && f !== cls; }).join(" ");
      render();
    }, n);
  }

  function lunge(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "r" : "l") : (dy > 0 ? "d" : "u");
    fx(a, "lunge-" + dir, 200);
  }

  function hit(u, n, best) {
    fx(u, "is-hit", 360);
    pop(u, "−" + n, best ? "best" : "dmg");
  }

  // Floating damage or heal number over a square.
  function pop(u, text, kind) {
    var p = document.createElement("span");
    p.className = "zt-pop x" + u.x + " y" + u.y + " is-" + kind;
    var inner = document.createElement("span");
    inner.textContent = text;
    p.appendChild(inner);
    unitsEl.appendChild(p);
    setTimeout(function () { if (p.parentNode) { p.parentNode.removeChild(p); } }, 950);
  }

  // The ribbon that slides across the board between phases.
  function banner(text, side) {
    phaseEl.textContent = text;
    phaseEl.className = "zt-phase is-" + side;
    void phaseEl.offsetWidth;
    phaseEl.classList.add("is-show");
    later(function () { phaseEl.classList.remove("is-show"); }, 950);
  }

  function head(kind, name, role, side, extra) {
    var h = document.createElement("div");
    h.className = "zt-ins-head is-" + side;
    var ic = document.createElement("span");
    ic.className = "zt-ins-icon";
    ic.appendChild(icon(kind));
    var t = document.createElement("div");
    var n = document.createElement("p");
    n.className = "zt-ins-name";
    n.textContent = name;
    var r = document.createElement("p");
    r.className = "zt-ins-role";
    r.textContent = role;
    t.appendChild(n); t.appendChild(r);
    h.appendChild(ic); h.appendChild(t);
    if (extra) { h.appendChild(extra); }
    return h;
  }

  // The info panel under the board: stats for whatever you point at.
  function inspect(u, hint, fc) {
    infoEl.textContent = "";
    if (!u) {
      var p = document.createElement("p");
      p.className = "zt-hint";
      p.textContent = phase === "over" ? "Pick what to play next."
        : phase === "enemy" ? "The incidents are moving…"
        : "Tap a blue tool to move it. Tap a red incident to see its reach.";
      infoEl.appendChild(p);
      return;
    }
    var hp = document.createElement("span");
    hp.className = "zt-ins-hp";
    var hb = document.createElement("span");
    hb.className = "zt-bar";
    var hf = document.createElement("span");
    hf.className = hpClass(u);
    hb.appendChild(hf);
    var hv = document.createElement("span");
    hv.textContent = u.hp + "/" + u.s.hp + " HP";
    hp.appendChild(hb); hp.appendChild(hv);
    var who = u.compromised ? "Compromised tool · " : u.side === "admin" ? "Your tool · "
      : u.side === "neutral" ? "Not enrolled yet · " : "Incident · ";
    infoEl.appendChild(head(u.kind, u.name, who + u.k.role, u.side, hp));

    // The stat window: five numbers in a row, like a tactics game's
    // unit screen. Defense shows what it is on this square.
    var grid = document.createElement("div");
    grid.className = "zt-grid";
    var defNow = Math.max(0, u.s.def - (u.st.drift || 0)) + (tile(u.x, u.y) === "~" ? FIREWALL_DEF : 0);
    [["HP", u.hp + "/" + u.s.hp],
     ["ATK", String(u.s.atk) + (u.kind === "rogueai" ? " ×2" : "")],
     ["DEF", String(defNow)],
     ["MOV", String(moveOf(u))],
     ["RNG", u.s.rng[0] === u.s.rng[1] ? String(u.s.rng[0]) : u.s.rng[0] + "–" + u.s.rng[1]]
    ].forEach(function (pair) {
      var cell = document.createElement("div");
      cell.className = "zt-cell";
      var k = document.createElement("span");
      k.textContent = pair[0];
      var v = document.createElement("b");
      v.textContent = pair[1];
      cell.appendChild(k); cell.appendChild(v);
      grid.appendChild(cell);
    });
    infoEl.appendChild(grid);

    var rows = document.createElement("dl");
    rows.className = "zt-facts";
    function fact(name, text, tone) {
      var dt = document.createElement("dt");
      dt.textContent = name;
      var dd = document.createElement("dd");
      dd.textContent = text;
      if (tone) { dd.className = tone; }
      rows.appendChild(dt); rows.appendChild(dd);
    }
    fact("About", u.k.blurb);
    if (u.compromised) {
      fact("Special", "Its login was stolen, so it fights for the incidents. Knock it out to reset it and get it back.", "is-bad");
    } else if (u.side === "threat") {
      var fixer = fixerOf(u.kind);
      if (fixer) { fact("Weak to", KINDS[fixer].name + ", which deals +" + BEST_MATCH_BONUS + " damage", "is-good"); }
      if (u.k.effect) { fact("Special", u.k.effect.name + ". " + u.k.effect.text, "is-bad"); }
      if (u.critical) { fact("Critical", "A bigger version of this incident, with +4 HP and +1 attack."); }
    } else if (u.side === "admin") {
      var names = u.k.fixes.map(function (k) { return KINDS[k].name; });
      if (names.length) {
        fact("Best vs", names.join(" and ") + ", +" + BEST_MATCH_BONUS + " damage", "is-good");
        var immune = u.k.fixes.filter(function (k) { return k !== "shadow"; });
        if (immune.length) { fact("Immune to", immune.map(function (k) { return KINDS[k].effect.name; }).join(" and ")); }
      }
      if (u.k.heal) { fact("Support", "Pushes a profile to a teammate next to it, restoring " + u.k.heal + " HP and clearing drift or exploits."); }
    }
    var tags = statusTags(u);
    if (tags.length) { fact("Status", tags.join(", "), "is-bad"); }
    infoEl.appendChild(rows);

    if (fc) { infoEl.appendChild(forecastEl(fc)); }
    if (hint) {
      var hi = document.createElement("p");
      hi.className = "zt-hint";
      hi.textContent = hint;
      infoEl.appendChild(hi);
    }
  }

  // Short labels for any statuses a unit has right now.
  function statusTags(u) {
    var out = [];
    if (u.st.lock && u.st.lock >= turn) { out.push("Locked"); }
    if (u.st.exploit) { out.push("Exploited"); }
    if (u.st.drift) { out.push("Drift −" + u.st.drift); }
    return out;
  }

  // The battle forecast box: you on the left, the target on the right.
  function forecastEl(f) {
    var box = document.createElement("div");
    box.className = "zt-forecast";
    function side(u, cls, dmg, hits, after, note) {
      var col = document.createElement("div");
      col.className = "zt-fc " + cls;
      var n = document.createElement("p");
      n.className = "zt-fc-name";
      n.textContent = u.name;
      var line = function (k, v) {
        var r = document.createElement("p");
        var a = document.createElement("span"); a.textContent = k;
        var b = document.createElement("b"); b.textContent = v;
        r.appendChild(a); r.appendChild(b);
        col.appendChild(r);
      };
      col.appendChild(n);
      line("HP", u.hp + " → " + after);
      line("Damage", dmg === null ? "None" : dmg + (hits > 1 ? " ×" + hits : ""));
      if (note) { line("", note); }
      return col;
    }
    box.appendChild(side(f.a, "is-admin", f.dmg, f.hits, f.mine, f.best ? "Best match" : ""));
    var vs = document.createElement("span");
    vs.className = "zt-vs";
    vs.textContent = "vs";
    box.appendChild(vs);
    box.appendChild(side(f.b, "is-threat", f.back, f.backHits, f.left,
      f.left === 0 ? (f.b.compromised ? "Gets reset" : "Fixed") : f.back === null ? "Can't hit back" : ""));
    return box;
  }

  function terrain(kind, name, text) {
    infoEl.textContent = "";
    infoEl.appendChild(head(kind, name, "Map square", "terrain"));
    var bl = document.createElement("p");
    bl.className = "zt-ins-text";
    bl.textContent = text;
    infoEl.appendChild(bl);
  }

  // The last three things that happened.
  function log(line, side) {
    logLines.push({ text: line, side: side || "sys" });
    if (logLines.length > 3) { logLines.shift(); }
    logEl.textContent = "";
    logLines.forEach(function (l) {
      var li = document.createElement("li");
      li.className = "is-" + l.side;
      li.textContent = l.text;
      logEl.appendChild(li);
    });
  }

  // The win or lose card over the board.
  function end(won, title, text, nextLabel) {
    phase = "over";
    clear();
    log(title + ".", won ? "admin" : "threat");
    endEl.className = "zt-end " + (won ? "is-won" : "is-lost");
    endEl.querySelector(".zt-end-title").textContent = title;
    endEl.querySelector(".zt-end-text").textContent = text;
    btn("again").textContent = nextLabel;
    btn("retry").hidden = won;
    later(function () {
      endEl.hidden = false;
      void endEl.offsetWidth;
      endEl.classList.add("is-show");
    }, 450);
    render();
    inspect(null);
  }


  /* ----- 13. Starting rounds ----- */

  function hideStart() {
    startEl.classList.remove("is-show");
    setTimeout(function () { startEl.hidden = true; }, ms(250));
  }

  function newSeed() { return 1000 + Math.floor(Math.random() * 9000); }

  function startTutorial() { load(buildTutorial(), "tutorial"); }

  // Round n uses the nth map in a shuffled order, so back-to-back
  // rounds never repeat a map until every map has been played.
  function startRound(n, s) {
    round = n;
    seed = s || newSeed();
    var def = mapOrder[(n - 1) % mapOrder.length];
    load(buildRound(def, seed), "play");
  }

  function load(sc, m) {
    (timers || []).forEach(clearTimeout);
    timers = [];
    mode = m;
    tut = 0;
    seenNotes = {};
    bag = m === "tutorial" ? { hotfix: 0, key: 0 } : { hotfix: 1, key: 1 };
    endEl.hidden = true;
    endEl.classList.remove("is-show");
    phaseEl.classList.remove("is-show");
    unitsEl.querySelectorAll(".zt-unit, .zt-pop").forEach(function (n) { n.parentNode.removeChild(n); });
    unitEls = {};
    map = sc.map;
    mapDef = sc.def;
    units = sc.units;
    turn = 1;
    phase = "idle";
    clear();
    focusIdx = units[0].y * W + units[0].x;
    logLines = [];
    note("Field notes",
      "Every matchup here is a real IT fix. When something happens for the first time, a short note shows up here to explain it.",
      "sys");
    drawTerrain();
    log(m === "tutorial" ? "Tutorial started."
      : mapDef.name + ": " + alive("threat").length + " incidents to fix.", "sys");
    drawCoach();
    render();
    inspect(null);
    if (m === "play") { banner(mapDef.name, "admin"); }
  }

  // Start-up: shuffle the map order, draw round 1 behind the start
  // screen, and let the player pick the tutorial or a real round.
  mapOrder = shuffle(MAPS, Math.random);
  build();
  startRound(1);
  startEl.hidden = false;
  startEl.classList.add("is-show");
  mount.classList.add("is-ready");
})();
