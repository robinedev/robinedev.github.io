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
        3b. Damage types (Identity, Devices, Code)
        3c. Combat arts, which cost coffee
     4. Items: the two things your squad carries each round
     5. Field notes: the short lessons shown while you play
     6. Maps: one hand-drawn layout per round
        6b. Story mode: the team, classes, bonds, and chapters
     7. Building a round (random squad, spawns, and a laptop to recruit)
     8. Rules: movement, range, damage
     9. The tutorial coach
    10. Your turn (selecting, moving, attacking, recruiting, items)
    11. The incidents' turn (simple AI)
    12. Drawing the board and the side panels
        13b. Story mode: saving, the office, and scenes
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
    ransom: "M6 2.5h8l4 4v14H6zM14 2.5v4h4M9.5 14.5h5v4h-5zM10.5 14.5V13a1.5 1.5 0 0 1 3 0v1.5",
    // advanced classes
    zta: "M12 2.5l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6zM8.5 12l2.5 2.5 4.5-5",
    plat: "M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5",
    ir: "M7 18v-6a5 5 0 0 1 10 0v6zM4.5 21h15M12 2.5v2M4.2 6.2l1.4 1.4M19.8 6.2l-1.4 1.4M12 12v3",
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
      side: "admin", type: "code", code: "MDM", name: "MDM", role: "Device management",
      hp: 20, atk: 4, def: 1, mov: 3, rng: [1, 1], fixes: ["shadow"], heal: 6,
      blurb: "Enrolls every laptop and phone, on any OS. It can also push a profile to a neighbor to restore 6 HP."
    },
    idp: {
      side: "admin", type: "id", code: "SSO", name: "SSO", role: "Identity provider",
      hp: 17, atk: 6, def: 1, mov: 3, rng: [1, 2], fixes: ["phish", "rogueai"],
      blurb: "One sign-in for every app, run by an identity provider. Hits from up to 2 squares away."
    },
    mfa: {
      side: "admin", type: "id", code: "MFA", name: "MFA", role: "Second factor",
      hp: 24, atk: 4, def: 4, mov: 2, rng: [1, 1], fixes: ["spray"],
      blurb: "A passkey or phone prompt on top of the password. Slow, but very tough."
    },
    git: {
      side: "admin", type: "code", code: "GIT", name: "GitOps", role: "Config as code",
      hp: 16, atk: 5, def: 1, mov: 3, rng: [1, 3], fixes: ["drift", "insider", "ransom"],
      blurb: "Settings live in a git repo and every change gets reviewed. Hits from up to 3 squares away."
    },
    patch: {
      side: "admin", type: "dev", code: "UPD", name: "Patching", role: "OS and app updates",
      hp: 18, atk: 6, def: 2, mov: 4, rng: [1, 1], fixes: ["cve"],
      blurb: "Rolls out updates fast. The quickest walker on your team."
    },
    crypt: {
      side: "admin", type: "dev", code: "ENC", name: "Disk encryption", role: "FileVault, BitLocker, LUKS",
      hp: 22, atk: 5, def: 3, mov: 2, rng: [1, 1], fixes: ["theft"],
      blurb: "Locks the whole disk, so a lost laptop leaks nothing."
    },
    // The laptop you can recruit. It starts gray (neutral) on the map.
    laptop: {
      side: "neutral", type: "dev", code: "NEW", name: "New laptop", role: "Zero-touch enrollment",
      hp: 13, atk: 3, def: 1, mov: 3, rng: [1, 1], fixes: [],
      blurb: "A brand-new laptop waiting to be set up. Walk any tool next to it to enroll it and add it to your team."
    },

    // Incidents (red). Each one has a special move ("effect") that
    // mirrors what the real thing does. A tool is immune to the effect
    // of any incident it's the best match for.
    phish: {
      side: "threat", type: "id", code: "PHI", name: "Phishing", role: "Fake sign-in page",
      hp: 13, atk: 4, def: 1, mov: 4, rng: [1, 2],
      blurb: "A fake login page that hits from up to 2 squares away.",
      effect: { name: "Steals the login", short: "STOLEN",
        text: "A tool it knocks out turns red and fights for the incidents. Knock that tool out to reset it and get it back." }
    },
    spray: {
      side: "threat", type: "id", code: "PWD", name: "Password spray", role: "Guessing passwords",
      hp: 15, atk: 4, def: 1, mov: 3, rng: [1, 1],
      blurb: "Tries common passwords on every account until one works.",
      effect: { name: "Lockout", short: "LOCKED",
        text: "A tool it hits gets locked out and can't move on your next turn. It can still attack from where it stands." }
    },
    drift: {
      side: "threat", type: "code", code: "DRF", name: "Config drift", role: "Manual changes",
      hp: 17, atk: 3, def: 3, mov: 2, rng: [1, 1],
      blurb: "Settings changed by hand until nothing matches anymore.",
      effect: { name: "Drift", short: "DRIFT",
        text: "Each hit knocks 1 defense off the tool, down to −2, until MDM or a hotfix puts it back." }
    },
    shadow: {
      side: "threat", type: "dev", code: "SHD", name: "Shadow IT", role: "Unmanaged device",
      hp: 14, atk: 4, def: 1, mov: 3, rng: [1, 1],
      blurb: "A laptop nobody enrolled, holding company data.",
      effect: { name: "Off the radar", short: "",
        text: "Nobody is watching it, so it recovers 2 HP at the start of every incident turn." }
    },
    cve: {
      side: "threat", type: "code", code: "CVE", name: "Zero-day", role: "Unpatched bug",
      hp: 14, atk: 5, def: 1, mov: 3, rng: [1, 1],
      blurb: "A security hole with an exploit already out there.",
      effect: { name: "Exploit", short: "EXPLOIT",
        text: "A tool it hits loses 2 HP at the start of each of your turns until MDM or a hotfix cleans it up." }
    },
    theft: {
      side: "threat", type: "dev", code: "LST", name: "Lost laptop", role: "Data exposure",
      hp: 13, atk: 3, def: 2, mov: 3, rng: [1, 1],
      blurb: "Left on a train with whatever is on its disk.",
      effect: { name: "Data exposure", short: "",
        text: "Its hits skip defense completely, because the data is already out. Only Disk encryption blocks it." }
    },
    insider: {
      side: "threat", type: "id", code: "INS", name: "Malicious insider", role: "Bad actor with access",
      hp: 15, atk: 4, def: 2, mov: 3, rng: [1, 1],
      blurb: "Someone with real access who decides to misuse it.",
      effect: { name: "Already inside", short: "",
        text: "Firewalls guard the edge of the network, and this person is past it, so firewall squares don't protect against them." }
    },
    rogueai: {
      side: "threat", type: "code", code: "AI", name: "Rogue AI agent", role: "Too much access",
      hp: 13, atk: 3, def: 1, mov: 3, rng: [1, 2],
      blurb: "An AI agent with an admin key, doing things nobody asked for.",
      effect: { name: "Machine speed", short: "",
        text: "It works faster than any person, so it hits twice every time it attacks." }
    },
    // Story mode's final boss. Never shows up in quick battles.
    ransom: {
      side: "threat", type: "code", code: "RAN", name: "Ransomware", role: "Static's payload",
      hp: 30, atk: 6, def: 2, mov: 2, rng: [1, 1],
      blurb: "Encrypts everything it touches and leaves a note asking for money.",
      effect: { name: "Spreads", short: "",
        text: "At the start of every incident turn, each tool next to it loses 2 HP. GitOps is immune, because it can rebuild from the repo." }
    },

    // Advanced classes. Only story mode team members can certify into
    // these, once their skills are high enough (see CLASSES below).
    zta: {
      side: "admin", type: "id", code: "ZTA", name: "Zero trust architect", role: "Advanced class",
      hp: 22, atk: 7, def: 3, mov: 3, rng: [1, 2], fixes: ["phish", "spray", "insider"],
      blurb: "Checks every sign-in, every device, every time. Hits from up to 2 squares away."
    },
    plat: {
      side: "admin", type: "code", code: "PLT", name: "Platform engineer", role: "Advanced class",
      hp: 20, atk: 7, def: 2, mov: 3, rng: [1, 2], fixes: ["drift", "shadow", "rogueai"], heal: 6,
      blurb: "Builds the paved road everyone else uses. Can push a profile to a neighbor to restore 6 HP."
    },
    ir: {
      side: "admin", type: "dev", code: "IR", name: "Incident responder", role: "Advanced class",
      hp: 23, atk: 7, def: 3, mov: 4, rng: [1, 1], fixes: ["cve", "theft", "ransom"],
      blurb: "First in when something breaks. Fast, tough, and calm at 2 AM."
    }
  };

  var SQUAD_POOL = ["mdm", "idp", "mfa", "git", "patch", "crypt"];

  /* ----- 3b. Damage types -----
     Every piece is Identity, Devices, or Code. Like a rock, paper,
     scissors triangle, each type has the edge over one other type:
       Identity beats Code: a script or agent can only do what its login allows.
       Code beats Devices: automation fixes a thousand laptops as easily as one.
       Devices beat Identity: a trusted device and hardware key can't be phished.
     The edge is worth TYPE_EDGE damage either way. */

  var TYPE_EDGE = 2;
  var TYPES = {
    id: { name: "Identity", beats: "code" },
    code: { name: "Code", beats: "dev" },
    dev: { name: "Devices", beats: "id" }
  };
  // +1 if a has the edge over b, -1 if b has it over a, 0 otherwise.
  function edge(a, b) {
    if (TYPES[a.k.type] && TYPES[a.k.type].beats === b.k.type) { return 1; }
    if (TYPES[b.k.type] && TYPES[b.k.type].beats === a.k.type) { return -1; }
    return 0;
  }
  var TYPE_NOTE = "Every piece has a type: Identity, Devices, or Code. Identity beats Code, Code beats Devices, and Devices beat Identity. The winning side deals +" +
    TYPE_EDGE + " damage, and the losing side deals " + TYPE_EDGE + " less.";


  /* ----- 3c. Combat arts -----
     Special attacks that cost coffee. Every unit starts a battle with
     COFFEE cups. Each class has its own art, and story mode team members
     learn one more for every skill at rank 3 or higher.
       might: extra damage. vs + vsMight: more damage against one type.
       range: extra squares of reach. hits: number of strikes.
       pierce: ignores defense. safe: the target can't hit back.
       lock: the target can't move on the next incident turn. */

  var COFFEE = 3;
  var ARTS = {
    lock: { name: "Remote lock", cost: 1, lock: true,
      text: "A normal hit, and the target can't move on the next incident turn." },
    revoke: { name: "Revoke sessions", cost: 1, might: 3, text: "+3 damage." },
    push: { name: "Push challenge", cost: 1, safe: true, text: "The target can't hit back." },
    revert: { name: "Revert commit", cost: 1, might: 1, vs: "code", vsMight: 5,
      text: "+1 damage, or +5 against Code incidents." },
    rollout: { name: "Emergency rollout", cost: 2, hits: 2, text: "Hits twice." },
    wipe: { name: "Crypto wipe", cost: 2, pierce: true, text: "Ignores the target's defense." },
    nevertrust: { name: "Never trust", cost: 2, might: 3, safe: true, text: "+3 damage, and the target can't hit back." },
    fleet: { name: "Fleet push", cost: 2, hits: 2, range: 1, text: "Hits twice, with 1 extra square of reach." },
    contain: { name: "Contain", cost: 1, might: 2, lock: true, text: "+2 damage, and the target can't move on the next incident turn." },
    // Skill arts, learned at rank 3
    stepup: { name: "Step-up auth", cost: 1, range: 1, might: 1, text: "+1 damage, with 1 extra square of reach." },
    reimage: { name: "Reimage", cost: 1, might: 1, vs: "dev", vsMight: 5,
      text: "+1 damage, or +5 against Devices incidents." },
    oneliner: { name: "One-liner", cost: 1, might: 2, text: "+2 damage. Short, ugly, effective." }
  };
  var CLASS_ART = { mdm: "lock", idp: "revoke", mfa: "push", git: "revert", patch: "rollout",
    crypt: "wipe", zta: "nevertrust", plat: "fleet", ir: "contain" };
  var SKILL_ART = { id: "stepup", dev: "reimage", code: "oneliner" };
  var ARTS_NOTE = "Combat arts cost coffee, and each team member brings " + COFFEE +
    " cups to a battle. Pick an art below the board before you tap a target, and the forecast shows what it does.";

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
    "crypt>theft": "Disk encryption scrambles everything until the owner unlocks it. A stranger who finds the laptop gets hardware, not data.",
    "git>ransom": "When every server and laptop is described in a git repo, ransomware can't hold you hostage. You wipe what it touched and rebuild from code.",
    "ir>ransom": "Incident response means isolating what's infected first, then restoring from clean backups. Speed matters more than anything.",
    zta: "Zero trust means no sign-in is trusted just because it comes from inside the office. Every request has to prove who it is and what device it's on.",
    plat: "A platform team builds the shared tools and defaults everyone else uses, so the safe way is also the easy way.",
    ir: "An incident responder's job is to contain the damage first and ask why second."
  };

  var WHAT = {
    shadow: "Shadow IT is a device or app that IT doesn't know about, so nobody is keeping it updated or safe.",
    phish: "Phishing is a fake email or page that tricks someone into typing their password.",
    spray: "Password spraying tries a few common passwords against lots of accounts, hoping one is weak.",
    drift: "Config drift is when systems slowly stop matching how they're supposed to be set up.",
    cve: "A zero-day is a security bug attackers can use before a fix is installed. CVE is the ID number it gets.",
    theft: "A lost laptop is a data problem, because anything readable on the disk goes with it.",
    insider: "A malicious insider is someone inside the company who uses their access to cause harm.",
    rogueai: "A rogue AI agent is an automated helper that has more access than it needs and starts doing things nobody approved.",
    ransom: "Ransomware encrypts a company's files and demands payment for the key. Good backups and rebuildable systems take away its leverage."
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
    shadow: "A device that nobody manages never gets cleaned up, so problems on it keep coming back.",
    ransom: "Ransomware moves sideways from one machine to the next. Anything sitting next to it is at risk until it's contained."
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
    if (a.compromised || b.compromised) { return false; }
    if (a.side === "admin") {
      var pair = a.kind + ">" + b.kind;
      if (best && !seenNotes[pair]) {
        seenNotes[pair] = true;
        note("Why " + a.k.name + " beats " + b.k.name, WHY[pair] || WHY[a.kind] || "", "admin");
        return true;
      } else if (!best && !seenNotes["miss>" + b.kind]) {
        seenNotes["miss>" + b.kind] = true;
        var fixer = fixerOf(b.kind);
        note("Tip: try a different tool",
          b.k.name + " takes extra damage from " + (fixer ? KINDS[fixer].name : "another tool") +
          ", since that's the real-world fix for it.", "sys");
        return true;
      }
    } else if (!seenNotes["what>" + a.kind]) {
      seenNotes["what>" + a.kind] = true;
      note("What is " + a.k.name + "?", WHAT[a.kind], "threat");
      return true;
    }
    return false;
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


  /* ----- 6b. Story mode -----
     A six-week story about a new IT admin at Harbor Labs, a small
     startup. Each week has an office phase (three actions to spend on
     training, team lunches, or supplies) and then a Friday mission.
     Everything here is original to this game. */

  // The team. cls is the class they start in, sk their starting skill
  // ranks (0 to 5), joins the chapter they show up in (0 is week 1).
  var CHARS = {
    juno: { name: "Juno", cls: "mdm", sk: { id: 0, dev: 1, code: 2 }, joins: 0,
      about: "Help desk lead. Knows every laptop by its serial number." },
    theo: { name: "Theo", cls: "idp", sk: { id: 2, dev: 0, code: 1 }, joins: 0,
      about: "Identity admin. Has strong opinions about password rules." },
    priya: { name: "Priya", cls: "mfa", sk: { id: 2, dev: 1, code: 0 }, joins: 0,
      about: "Security engineer. Carries three hardware keys at all times." },
    sam: { name: "Sam", cls: "git", sk: { id: 1, dev: 0, code: 2 }, joins: 1,
      about: "Infrastructure. Would rather open a pull request than click a button." },
    lena: { name: "Lena", cls: "patch", sk: { id: 0, dev: 2, code: 1 }, joins: 2,
      about: "Endpoint engineer. Thinks of Patch Tuesday as a holiday." },
    wes: { name: "Wes", cls: "crypt", sk: { id: 1, dev: 2, code: 0 }, joins: 3,
      about: "Field tech. Has seen every way a laptop can get lost." }
  };
  var CHAR_IDS = ["juno", "theo", "priya", "sam", "lena", "wes"];
  var SQUAD_MAX = 4;   // how many go out on a mission
  var SKILL_MAX = 5;
  var WEEK_ACTIONS = 3;

  // What each class needs. A certification is free, but only in the office.
  var CLASSES = [
    { kind: "mdm", need: { code: 2 } },
    { kind: "git", need: { code: 2 } },
    { kind: "idp", need: { id: 2 } },
    { kind: "mfa", need: { id: 2 } },
    { kind: "patch", need: { dev: 2 } },
    { kind: "crypt", need: { dev: 2 } },
    { kind: "zta", need: { id: 4, dev: 2 } },
    { kind: "plat", need: { code: 4, id: 2 } },
    { kind: "ir", need: { dev: 4, code: 2 } }
  ];

  // Bonds. Points come from team lunches (+3) and from fighting next to
  // each other (+1 per attack). Each rank unlocks a short conversation
  // and a bonus when the two stand side by side.
  var BOND_RANKS = [
    { name: "C", at: 2, atk: 1, def: 0 },
    { name: "B", at: 5, atk: 1, def: 1 },
    { name: "A", at: 9, atk: 2, def: 1 }
  ];
  var LUNCH_POINTS = 3;

  var SUPPORTS = {
    "juno-theo": [
      [["theo", "You've reset nine passwords, and it's ten in the morning."],
       ["juno", "Ten. You missed one."],
       ["theo", "Juno, that isn't a brag. That's a symptom."],
       ["juno", "Of what?"],
       ["theo", "Of too many passwords."]],
      [["juno", "So. I moved the help desk tools behind single sign-on."],
       ["theo", "And?"],
       ["juno", "And nobody called me today. Not once. I reorganized my desk drawer, Theo."],
       ["theo", "I'm trying very hard not to say I told you so."],
       ["juno", "Try harder."]],
      [["theo", "When Mira goes, someone has to run the help desk side."],
       ["juno", "Is this you asking me? Because it sounds like you asking me."],
       ["theo", "It's me asking you."],
       ["juno", "Then yes. On one condition. You keep writing the password rules nobody reads."],
       ["theo", "People read them."],
       ["juno", "Theo."]]
    ],
    "juno-lena": [
      [["lena", "How do you know every serial number by heart? Is it a trick? Can you teach me?"],
       ["juno", "The asset spreadsheet is wrong. It's always been wrong. So I just remember them."],
       ["lena", "That's horrifying. I love it."]],
      [["juno", "I wrote a script. It pulls every serial number straight from MDM."],
       ["lena", "So the spreadsheet..."],
       ["juno", "Gone. Deleted. I watched it go."],
       ["lena", "How did it feel?"],
       ["juno", "Like taking off a backpack I'd been wearing for three years."]],
      [["lena", "Your inventory flagged a laptop that missed three updates."],
       ["juno", "And you had it patched before I finished my sentence."],
       ["lena", "You find it, I fix it."],
       ["juno", "Don't turn that into a catchphrase."],
       ["lena", "Too late. It's on a mug."]]
    ],
    "theo-priya": [
      [["priya", "Your password rule. Fourteen characters, one symbol, changed every ninety days."],
       ["theo", "It's strong."],
       ["priya", "It's a sticky note on a monitor. Every single time."],
       ["theo", "How many sticky notes?"],
       ["priya", "I stopped counting at thirty."]],
      [["theo", "Passkeys hit eighty percent this morning."],
       ["priya", "And phishing?"],
       ["theo", "Three attempts. Zero logins. You can't hand over a password you never type."],
       ["priya", "Say that again. Slower. I want to remember it."]],
      [["priya", "You changed your mind in a day. Most people need a month and a meeting."],
       ["theo", "You brought data. I'm weak to data."],
       ["priya", "Then here's more. Nobody at this company has typed a work password in a week."],
       ["theo", "I think I need to sit down."]]
    ],
    "priya-wes": [
      [["wes", "Laptop came back from a train station lost-and-found."],
       ["priya", "Encrypted?"],
       ["wes", "Yep."],
       ["priya", "So whoever found it got..."],
       ["wes", "A very expensive paperweight."]],
      [["priya", "You carry a screwdriver everywhere."],
       ["wes", "You carry three security keys everywhere."],
       ["priya", "In case I lose one."],
       ["wes", "And the third?"],
       ["priya", "In case I lose two."]],
      [["wes", "Used to think security was your job."],
       ["priya", "And now?"],
       ["wes", "Now I think it's whoever's holding the laptop."],
       ["priya", "Which is usually you."],
       ["wes", "Which is usually me."]]
    ],
    "sam-lena": [
      [["sam", "Your patch schedule lives in a spreadsheet."],
       ["lena", "A beautiful spreadsheet. It has colors."],
       ["sam", "What if it lived in a pull request instead?"],
       ["lena", "Does a pull request have colors?"],
       ["sam", "It can have green ones."]],
      [["lena", "The patch rings are in your repo now! Test group first, everyone after."],
       ["sam", "And when a patch breaks something?"],
       ["lena", "Revert the commit, and we're back to normal."],
       ["sam", "Look at you."]],
      [["sam", "You've opened more pull requests this month than I have."],
       ["lena", "I like it! Someone checks my work before it goes out. It's like a hug, but for code."],
       ["sam", "That's the worst description of code review I've ever heard."],
       ["lena", "You're smiling, though."],
       ["sam", "Welcome to GitOps."]]
    ],
    "sam-wes": [
      [["wes", "You ever touch actual hardware?"],
       ["sam", "As little as humanly possible."],
       ["wes", "Then who rebuilds the laptops?"],
       ["sam", "The laptops do. From the repo."],
       ["wes", "Huh."]],
      [["sam", "I watched you swap a keyboard in four minutes."],
       ["wes", "Three and a half."],
       ["sam", "So some things you still do by hand."],
       ["wes", "Some things."],
       ["sam", "Then I'll write it down, so the next person can do it in three."]],
      [["wes", "Next laptop that comes back wrong, I'm wiping it and letting your repo rebuild it."],
       ["sam", "No more fixing by hand?"],
       ["wes", "No more guessing what right looks like."],
       ["sam", "That's the nicest thing anyone's said to me all year."]]
    ]
  };
  var PAIRS = Object.keys(SUPPORTS);

  // Speakers in story scenes. "" is narration.
  var SPEAKERS = { mira: "Mira", static: "Static", "": "" };
  CHAR_IDS.forEach(function (c) { SPEAKERS[c] = CHARS[c].name; });

  // One chapter per week. beat is the step of the journey, intro plays
  // when the week starts, brief shows in the field notes when the
  // mission starts, and after plays when you win.
  var CHAPTERS = [
    { title: "First ticket", beat: "The call", map: "Open office", laptop: true, critical: -1,
      foes: ["phish", "spray", "shadow"],
      intro: [
        ["", "Harbor Labs, third floor. 8:58 on a Monday."],
        ["", "The coffee machine has a sign taped to it: OUT OF ORDER. Under it, in pen, someone has added: STILL."],
        ["juno", "You're the new admin? Great. Welcome. Don't touch the coffee machine."],
        ["juno", "I'm Juno, help desk. If it plugs in, I've fixed it. If it doesn't, someone's asked me to anyway."],
        ["mira", "Juno. Let them sit down first."],
        ["mira", "Mira Vance. I run IT here. For a little while longer, anyway."],
        ["juno", "Six weeks. She's leaving in six weeks. We're all very calm about it."],
        ["mira", "Your laptop shipped to your house, signed itself in, and set itself up before you finished breakfast. Nobody here touched it."],
        ["mira", "That's the job. Make it so nobody has to touch anything."],
        ["theo", "Mira? Sorry. Sorry to interrupt."],
        ["theo", "People are getting sign-in emails. Our logo, our colors. Except the link goes somewhere that is very much not us."],
        ["priya", "Forty-one clicks so far."],
        ["priya", "Forty-two."],
        ["mira", "They'll hit us properly on Friday. They always pick Friday afternoon, when everyone's half gone."],
        ["mira", "So. Here's your first ticket."],
        ["", "Before each mission you get three actions in the office. Train a teammate, take two of them to lunch, or put in a supply order. Then you lead the team out."]
      ],
      brief: "The fake sign-in page is back, and it brought friends. Shut it down before anyone else hands over a password.",
      after: [
        ["theo", "Forty-two people typed their password into a fake page."],
        ["priya", "And not one of them got in. Our real sign-in lives in one place. The fake page had nothing to talk to."],
        ["juno", "Rookie's first Friday, and nobody cried. New record."],
        ["mira", "Don't celebrate yet. Look at this."],
        ["", "On Mira's screen is the fake page's source code. Your logo. Your VPN's name. Mira's name, spelled correctly."],
        ["mira", "Someone did their homework on us."]
      ] },
    { title: "The runbook", beat: "Meeting the mentor", map: "Server room", laptop: true, critical: 0,
      foes: ["drift", "drift", "cve", "shadow"],
      intro: [
        ["", "Monday. Mira drops a binder on your desk. It lands like a brick."],
        ["mira", "My runbook. Twelve years of notes, and most of them say some version of \"never again.\""],
        ["mira", "Read page one. Just page one. You'll learn the rest the hard way, same as I did."],
        ["", "Page one is a single line, underlined twice: Write it down. Automate it. Never touch it by hand again."],
        ["sam", "Ah. The famous page one."],
        ["sam", "I'm Sam, infrastructure. I'm the reason the servers have names instead of numbers. You're welcome."],
        ["sam", "Mira says you're ready for the server room. Bring a jacket. And don't believe anything in there that says it's configured correctly."],
        ["juno", "He means everything in there is lying to you."],
        ["sam", "Lovingly. They lie lovingly."]
      ],
      brief: "Every server in this room was changed by hand at some point, and now no two of them agree. Put them back the way the repo says.",
      after: [
        ["sam", "There. Every server matches the repo again. If someone changes one by hand, it quietly changes itself back."],
        ["juno", "That's a little creepy."],
        ["sam", "That's peace of mind."],
        ["mira", "While you were in there, I went through the logs. Someone has been trying our doors for months. Small, patient, careful."],
        ["mira", "And they leave a note every time."],
        ["", "One word, over and over, all through the access logs."],
        ["static", "static. static. static."]
      ] },
    { title: "Free Wi-Fi", beat: "Allies and tests", map: "Coffee shop Wi-Fi", laptop: false, critical: 3,
      foes: ["phish", "spray", "theft", "rogueai"],
      intro: [
        ["lena", "Hi! Hello! I'm Lena, endpoints. You're the new admin, I've heard so much about you. Okay, we have a problem."],
        ["lena", "Half of sales is camped at the coffee shop on Fifth. Free Wi-Fi, a big deal closing today, and laptops I haven't patched since Tuesday."],
        ["priya", "So, a buffet."],
        ["lena", "So, a buffet!"],
        ["mira", "Go with them. I'll hold the office."],
        ["juno", "You're not coming?"],
        ["mira", "They don't need me in the room anymore. That's sort of the point."]
      ],
      brief: "Sales is on public Wi-Fi with a deal closing in an hour. Keep their laptops and their logins in one piece.",
      after: [
        ["lena", "Every laptop's patched, and the one that walked off was encrypted. We got lucky."],
        ["priya", "That wasn't luck. That was the baseline doing its job."],
        ["lena", "Okay, that's so much cooler. I'm saying that from now on."],
        ["", "On the table where the missing laptop sat, someone has left a business card. The front is blank."],
        ["", "On the back, in neat handwriting:"],
        ["static", "nice baseline. let's see how deep it goes."]
      ] },
    { title: "Inside job", beat: "The road of trials", map: "Home office", laptop: true, critical: 0,
      foes: ["insider", "theft", "cve", "drift", "shadow"],
      intro: [
        ["wes", "Wes. Field tech."],
        ["juno", "That's it? That's the whole introduction?"],
        ["wes", "When people leave, I get their laptops back. Lately some of them come back wrong."],
        ["mira", "Wrong how?"],
        ["wes", "Admin accounts on machines that shouldn't have any. Nobody remembers making them."],
        ["", "Mira goes quiet, in a way you haven't seen before."]
      ],
      brief: "Someone with real access is working against us from a home office. Find them, and lock down everything they touched.",
      after: [
        ["theo", "The insider was a contractor. Their access should have ended in March. It didn't."],
        ["wes", "Who set that account up?"],
        ["mira", "I did. Years ago, before we had single sign-on. Before any of this."],
        ["mira", "And I never moved my own old admin accounts over, either. They're still out there. Old keys under old doormats."],
        ["mira", "I'll clean them up tomorrow. Tonight I just need to sleep."],
        ["", "On the way home, your phone buzzes. Unknown number."],
        ["static", "she won't find all of them."]
      ] },
    { title: "2:14 AM", beat: "The ordeal", map: "Data center", laptop: false, critical: 0,
      foes: ["rogueai", "phish", "insider", "cve"],
      intro: [
        ["", "Mira's last week. Her desk is mostly boxes now."],
        ["mira", "If something happens while I'm gone, don't call me."],
        ["juno", "Wow. Okay."],
        ["mira", "Open the runbook. Then close it, because you already know more than it does."],
        ["priya", "Is it weird that this sounds like a goodbye speech?"],
        ["juno", "Extremely weird. Stop it. Both of you."],
        ["", "Thursday night, 2:14 AM. Your phone lights up the ceiling."],
        ["static", "knock knock."]
      ],
      brief: "2:14 AM. Every alarm in the data center goes off at once. Static is inside, signed in as one of Mira's old admin accounts.",
      after: [
        ["sam", "It was one of Mira's old accounts. They handed it to an AI agent with full admin rights and let it run."],
        ["juno", "We held. We actually held."],
        ["priya", "Not everywhere. They got into the backups."],
        ["", "Nobody says anything for a while. The server fans keep humming."],
        ["static", "friday. everything you own, encrypted. bring your best."]
      ] },
    { title: "Zero touch", beat: "The return", map: "Open office", laptop: true, critical: -1,
      foes: ["ransom", "spray", "rogueai", "theft", "phish"],
      intro: [
        ["", "Mira's name lights up your phone. She said not to call. She's calling you."],
        ["mira", "I heard. I'm not calling to fix it."],
        ["mira", "I'm calling to tell you something I should have said on your first day. You're ready. You've been ready for a while."],
        ["mira", "Everything that matters lives in the repo now. If they encrypt it, you rebuild it. That's what page one was for. That's what all of it was for."],
        ["theo", "Every old account is gone. Every sign-in goes through one door now, with a hardware key."],
        ["wes", "Laptops are clean. All of them."],
        ["lena", "Patched this morning. Twice, because I was nervous."],
        ["sam", "The repo's ready. Whatever they break, we put back."],
        ["priya", "Then there's nothing left to do but finish it."],
        ["juno", "Right back where we started, rookie. Let's go."]
      ],
      brief: "Static's ransomware is loose in the office. GitOps can rebuild anything it touches, so keep it close and keep everyone else back.",
      after: [
        ["", "Static's last move encrypts eleven laptops."],
        ["", "Your team rebuilds all eleven from code before lunch. Nobody touches a single one."],
        ["static", "huh."],
        ["static", "well played."],
        ["", "The number goes dark, and it stays dark."],
        ["", "Monday. Mira's desk is empty except for a badge with your name on it and a sticky note."],
        ["mira", "IT lead. Congratulations. The coffee machine is still broken. Some things you can't automate."],
        ["juno", "She's not wrong about the coffee machine."],
        ["", "8:58 AM. Across town, a new hire opens a box. Their laptop turns on, signs itself in, and gets to work."],
        ["", "Nobody touched it."],
        ["", "The end. Thanks for playing. Your team stays the way you built it, and you can start a new story from the office any time."]
      ] }
  ];


  // Lock the data tables so nothing can change the rules mid-game.
  [KINDS, ITEMS, WHY, WHAT, EFFECT_NOTE, TYPES, ARTS, CLASS_ART, SKILL_ART, CHARS, SUPPORTS].forEach(function (table) {
    Object.keys(table).forEach(function (k) {
      if (typeof table[k] === "object") { Object.freeze(table[k]); }
    });
    Object.freeze(table);
  });
  MAPS.forEach(Object.freeze);
  CHAPTERS.forEach(Object.freeze);
  CLASSES.forEach(Object.freeze);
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

  // Finds starting squares: nLeft on the left two columns, nRight on
  // the right two, and one spot in the middle for the new laptop, all
  // reachable from each other.
  function place(mapDef, r, nLeft, nRight) {
    var rows = mapDef.rows.slice();
    if (r() < 0.5) { rows.reverse(); }
    for (var tries = 0; tries < 100; tries++) {
      var left = [], right = [], mid = [];
      for (var y = 0; y < H; y++) {
        [0, 1].forEach(function (x) { if (rows[y].charAt(x) === ".") { left.push([x, y]); } });
        [6, 7].forEach(function (x) { if (rows[y].charAt(x) === ".") { right.push([x, y]); } });
        [3, 4].forEach(function (x) { if (rows[y].charAt(x) === ".") { mid.push([x, y]); } });
      }
      left = shuffle(left, r).slice(0, nLeft);
      right = shuffle(right, r).slice(0, nRight);
      var spot = shuffle(mid, r)[0];
      if (connected(rows, left.concat(right, [spot]))) {
        return { rows: rows, left: left, right: right, spot: spot };
      }
    }
    return null;
  }

  // Picks 4 random tools, one incident for each tool to fix, random
  // starting squares, and a spot in the middle for the new laptop.
  // One incident is marked critical.
  function buildRound(mapDef, s) {
    var r = rngFrom(s);
    var spots = place(mapDef, r, 4, 5);
    if (!spots) { return buildRound(mapDef, s + 1); }
    var squad = shuffle(SQUAD_POOL, r).slice(0, 4);
    var foes = shuffle(squad.map(function (k) { return pickFix(k, r); }), r);
    // From round 3 on, a fifth incident joins.
    if (round >= 3) { foes.push(pickFix(squad[0], r)); }
    var critical = Math.floor(r() * foes.length);

    var list = [];
    squad.forEach(function (k, i) { list.push(makeUnit(k, spots.left[i][0], spots.left[i][1], false)); });
    foes.forEach(function (k, i) { list.push(makeUnit(k, spots.right[i][0], spots.right[i][1], i === critical)); });
    list.push(makeUnit("laptop", spots.spot[0], spots.spot[1], false));
    return { map: spots.rows, def: mapDef, units: list };
  }

  // A random incident this tool fixes. The story boss stays out of
  // quick battles.
  function pickFix(k, r) {
    var f = KINDS[k].fixes.filter(function (x) { return x !== "ransom"; });
    return f[Math.floor(r() * f.length)];
  }

  // A story mission: your chosen team against the chapter's incidents.
  // Incidents get a little tougher every week.
  function buildChapter(ch, s) {
    var r = rngFrom(s);
    var def = MAPS.filter(function (m) { return m.name === ch.map; })[0];
    var team = squadFor();
    var spots = place(def, r, team.length, ch.foes.length);
    if (!spots) { return buildChapter(ch, s + 1); }
    var lvl = CHAPTERS.indexOf(ch);
    var list = [];
    team.forEach(function (c, i) { list.push(makeHero(c, spots.left[i][0], spots.left[i][1])); });
    ch.foes.forEach(function (k, i) {
      var b = KINDS[k];
      list.push(makeUnit(k, spots.right[i][0], spots.right[i][1], i === ch.critical,
        { hp: b.hp + lvl + (i === ch.critical ? 4 : 0),
          atk: b.atk + (lvl >= 2 ? 1 : 0) + (i === ch.critical ? 1 : 0) }));
    });
    if (ch.laptop) { list.push(makeUnit("laptop", spots.spot[0], spots.spot[1], false)); }
    return { map: spots.rows, def: def, units: list };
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
      compromised: false, coffee: COFFEE, fixed: 0, hero: null,
      st: {} // statuses: lock (turn it's locked), drift (0 to 2), exploit (true/false)
    };
  }


  // A story team member: their class's stats, plus 1 HP for every two
  // skill ranks they've earned.
  function makeHero(c, x, y) {
    var me = camp.team[c];
    var k = KINDS[me.cls];
    var ranks = me.sk.id + me.sk.dev + me.sk.code;
    var u = makeUnit(me.cls, x, y, false, { hp: k.hp + Math.floor(ranks / 2) });
    u.hero = c;
    u.name = CHARS[c].name;
    return u;
  }

  /* ----- 8. Rules ----- */

  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var map, mapDef, units, turn, phase, sel, origin, moves, targets, heals, recruits,
      danger, reachTiles, focusIdx, pending, logLines, timers, mode, tut, seed, round, mapOrder,
      armed, camp, storyCh;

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
    var d = b.s.def - (b.st.drift || 0) + bondBonus(b).def;
    if (tile(b.x, b.y) === "~" && (a.kind !== "insider" || shrugs(b, "insider"))) { d += FIREWALL_DEF; }
    return Math.max(0, d);
  }

  // Bond bonus: a story team member standing next to a teammate they've
  // bonded with. Only the best bond nearby counts.
  function bondBonus(u) {
    var out = { atk: 0, def: 0, with: null, rank: null };
    if (!u.hero || u.side !== "admin" || !camp) { return out; }
    units.forEach(function (o) {
      if (o === u || !o.hero || o.hp <= 0 || o.side !== "admin" || dist(u.x, u.y, o.x, o.y) !== 1) { return; }
      var r = bondRank(pairOf(u.hero, o.hero));
      if (r && r.atk + r.def > out.atk + out.def) { out = { atk: r.atk, def: r.def, with: o, rank: r.name }; }
    });
    return out;
  }

  function pairOf(a, b) {
    return SUPPORTS[a + "-" + b] ? a + "-" + b : SUPPORTS[b + "-" + a] ? b + "-" + a : null;
  }

  // The highest bond rank reached by a pair, or null.
  function bondRank(pair) {
    if (!pair || !camp) { return null; }
    var pts = camp.bonds[pair] || 0, out = null;
    BOND_RANKS.forEach(function (r) { if (pts >= r.at) { out = r; } });
    return out;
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

  // A unit's reach, plus any extra from a combat art.
  function rangeOf(u, art) {
    return [u.s.rng[0], u.s.rng[1] + (art && ARTS[art].range ? ARTS[art].range : 0)];
  }

  // Every square a unit could hit if it stood on any of the given squares.
  function strikeZone(u, from, art) {
    var out = {}, rg = rangeOf(u, art);
    Object.keys(from).forEach(function (k) {
      var p = k.split(","), x = +p[0], y = +p[1];
      for (var dy = -rg[1]; dy <= rg[1]; dy++) {
        for (var dx = -rg[1]; dx <= rg[1]; dx++) {
          var d = Math.abs(dx) + Math.abs(dy);
          if (d >= rg[0] && d <= rg[1] && inBounds(x + dx, y + dy) &&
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
        // A laptop nobody has enrolled yet blocks the way like a desk.
        var o = unitAt(nx, ny);
        if (o && o.side === "neutral") { continue; }
        d[key(nx, ny)] = cd + 1;
        q.push([nx, ny]);
      }
    }
    return d;
  }

  function inRange(a, ax, ay, b, art) {
    var r = dist(ax, ay, b.x, b.y), rg = rangeOf(a, art);
    return r >= rg[0] && r <= rg[1];
  }

  // Damage is attack minus defense, never less than 1. No dice.
  // On top of that: +3 for a best match, +/-2 for the type triangle,
  // a bond bonus, and whatever a combat art adds. hits is 2 for the
  // rogue AI, which strikes twice, and for some arts.
  function damage(a, b, art) {
    var best = a.side === "admin" && !!a.k.fixes && a.k.fixes.indexOf(b.kind) !== -1 && !b.compromised;
    var ar = art ? ARTS[art] : {};
    var e = edge(a, b), bond = bondBonus(a).atk;
    var atk = a.s.atk + (best ? BEST_MATCH_BONUS : 0) + e * TYPE_EDGE + bond + (ar.might || 0);
    if (ar.vs && b.k.type === ar.vs) { atk += ar.vsMight - (ar.might || 0); }
    var hits = ar.hits || (a.kind === "rogueai" && !shrugs(b, "rogueai") ? 2 : 1);
    return {
      dmg: Math.max(1, atk - (ar.pierce ? 0 : defOf(b, a))),
      best: best, edge: e, bond: bond, hits: hits
    };
  }

  function targetsFrom(u, x, y, art) {
    return units.filter(function (o) { return o.hp > 0 && foes(u, o) && inRange(u, x, y, o, art); });
  }

  // The arts this unit knows right now: its class art, plus one for
  // each skill at rank 3 or higher (story mode team members only).
  function artsOf(u) {
    if (u.side !== "admin" || !CLASS_ART[u.kind]) { return []; }
    var out = [CLASS_ART[u.kind]];
    if (u.hero && camp) {
      ["id", "dev", "code"].forEach(function (t) {
        if (camp.team[u.hero].sk[t] >= 3) { out.push(SKILL_ART[t]); }
      });
    }
    return out;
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
  function strike(a, b, art) {
    var r = damage(a, b, art);
    b.hp = Math.max(0, b.hp - r.dmg);
    var taught = teach(a, b, r.best);
    if (!taught && r.edge && !a.compromised && !b.compromised && !seenNotes.tri) {
      seenNotes.tri = true;
      note("Type " + (r.edge > 0 ? "advantage" : "disadvantage") + ": " +
        TYPES[a.k.type].name + " vs " + TYPES[b.k.type].name, TYPE_NOTE, "sys");
    } else if (!taught && r.bond && !seenNotes.bond) {
      seenNotes.bond = true;
      note("Bond bonus", a.name + " fights better next to " + bondBonus(a).with.name +
        ". The higher a bond's rank, the bigger the bonus for standing side by side.", "admin");
    }
    if (b.hp === 0 && b.side === "threat" && a.side === "admin") { a.fixed += 1; }
    lunge(a, b);
    later(function () { hit(b, r.dmg, r.best); }, 140);
    var line = a.name + (art ? " uses " + ARTS[art].name + " on " : " hits ") + b.name + " for " + r.dmg +
      (r.best ? ", best match" : "") + (r.edge > 0 ? ", type edge" : "") + ".";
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
    if (b.hp > 0 && art && ARTS[art].lock && b.side === "threat") {
      b.st.lock = turn;
      later(function () { pop(b, "Locked", "heal"); }, 420);
    }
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
    b.name = "Compromised " + (b.hero ? CHARS[b.hero].name : b.k.name);
    log((b.hero ? CHARS[b.hero].name : b.k.name) + "'s login is stolen. It now fights for the incidents.", "threat");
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
    b.name = b.hero ? CHARS[b.hero].name : b.k.name;
    log(a.name + " resets " + b.name + "'s login, and it's back on your team.", "admin");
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
  function fight(a, b, done, art) {
    var hits = damage(a, b, art).hits, n = 0;
    var safe = art && ARTS[art].safe;
    if (a.side === "admin") { bondUp(a); }
    function swing() {
      strike(a, b, art);
      n += 1;
      later(function () {
        if (n < hits && b.hp > 0 && a.hp > 0 && foes(a, b)) { swing(); return; }
        if (!safe && b.hp > 0 && a.hp > 0 && foes(a, b) && inRange(b, b.x, b.y, a)) {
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
  function forecast(a, b, art) {
    var r = damage(a, b, art);
    var left = Math.max(0, b.hp - r.dmg * r.hits);
    var safe = art && ARTS[art].safe;
    var back = left > 0 && !safe && inRange(b, b.x, b.y, a) ? damage(b, a) : null;
    return {
      a: a, b: b, dmg: r.dmg, hits: r.hits, best: r.best, edge: r.edge, bond: r.bond, art: art,
      backEdge: back ? back.edge : 0, safe: safe, left: left,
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
    sel = null; origin = null; pending = null; armed = null;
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
    reachTiles = strikeZone(sel, here, armed);
    targets = targetsFrom(sel, sel.x, sel.y, armed);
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
    var a = sel, art = armed;
    if (art) { a.coffee -= ARTS[art].cost; }
    phase = "anim";
    moves = targets = heals = recruits = reachTiles = null;
    render();
    var c = coachStep();
    if (c && c.on === "attack" && c.kind === u.kind) { tut += 1; drawCoach(); }
    fight(a, u, function () { finish(a); }, art);
  }

  // Picks a combat art (or puts it away). Targets and the red reach
  // squares change to match the art's range.
  function toggleArt(id) {
    if (!sel || (phase !== "selected" && phase !== "moved") || artsOf(sel).indexOf(id) === -1) { return; }
    if (armed !== id && sel.coffee < ARTS[id].cost) { return; }
    armed = armed === id ? null : id;
    pending = null;
    var from = {};
    if (phase === "selected") { from = moves; } else { from[key(sel.x, sel.y)] = true; }
    reachTiles = strikeZone(sel, from, armed);
    targets = targetsFrom(sel, sel.x, sel.y, armed);
    if (armed && !seenNotes.arts) { seenNotes.arts = true; note("Combat arts", ARTS_NOTE, "admin"); }
    inspect(sel, armed ? ARTS[armed].name + " is ready. " + ARTS[armed].text +
      (targets.length ? " Tap a target to see the forecast." : " Nothing is in reach yet, so move first.")
      : "Art put away.");
    render();
  }

  // First tap on a target shows the battle forecast. A second tap on
  // the same target attacks, so nothing happens by accident.
  function aim(u) {
    if (pending === u) { attack(u); return; }
    pending = u;
    inspect(u, "Tap " + u.k.code + " again to " + (armed ? "use " + ARTS[armed].name : "attack") +
      ", or tap another square to look around.", forecast(sel, u, armed));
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
      inspect(u, "Tap it to lock in this forecast.", forecast(sel, u, armed));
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
      // Ransomware hurts every tool next to it (never fatally).
      if (t.kind === "ransom") {
        alive("admin").forEach(function (u) {
          if (dist(t.x, t.y, u.x, u.y) !== 1 || shrugs(u, "ransom") || u.hp <= 1) { return; }
          var n = Math.min(2, u.hp - 1);
          u.hp -= n;
          later(function () { pop(u, "−" + n, "dmg"); fx(u, "is-hit", 360); }, 300);
          log("Ransomware spreads to " + u.name + " for " + n + ".", "threat");
          effectNote("ransom");
        });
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
    if (mode === "story") { return storyEnd(); }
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
    btn("reset").addEventListener("click", restart);
    btn("story").addEventListener("click", function () { hideStart(); startStory(); });
    btn("office").addEventListener("click", startStory);
    hubEl.addEventListener("click", onHub);
    artsEl.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-art]");
      if (b && artsEl.contains(b) && ARTS[b.dataset.art]) { toggleArt(b.dataset.art); }
    });
    btn("new").addEventListener("click", function () { startRound(round + 1); });
    btn("tutorial").addEventListener("click", startTutorial);
    btn("again").addEventListener("click", function () {
      if (mode === "story") { openHub(); } else if (mode === "tutorial") { startRound(1); } else { startRound(round + 1); }
    });
    btn("retry").addEventListener("click", restart);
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
    code.textContent = u.hero ? CHARS[u.hero].name.slice(0, 4).toUpperCase() : u.k.code;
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

    mapNameEl.textContent = mode === "tutorial" ? "Tutorial"
      : mode === "story" ? "Week " + (storyCh + 1) + " · " + CHAPTERS[storyCh].title
      : "Round " + round + " · " + mapDef.name;
    btn("new").hidden = mode === "story";
    btn("reset").hidden = false;
    drawArts();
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
    var who = u.compromised ? "Compromised tool · " : u.side === "admin" ? (u.hero ? u.k.name + " · " : "Your tool · ")
      : u.side === "neutral" ? "Not enrolled yet · " : "Incident · ";
    infoEl.appendChild(head(u.kind, u.name, who + (u.hero ? CHARS[u.hero].about : u.k.role), u.side, hp));

    // The stat window: five numbers in a row, like a tactics game's
    // unit screen. Defense shows what it is on this square.
    var grid = document.createElement("div");
    grid.className = "zt-grid";
    var bb = bondBonus(u);
    var defNow = Math.max(0, u.s.def - (u.st.drift || 0) + bb.def) + (tile(u.x, u.y) === "~" ? FIREWALL_DEF : 0);
    [["HP", u.hp + "/" + u.s.hp],
     ["ATK", String(u.s.atk + bb.atk) + (u.kind === "rogueai" ? " ×2" : "")],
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
    var ty = TYPES[u.k.type];
    if (ty && u.side !== "neutral") {
      fact("Type", ty.name + ", strong against " + TYPES[ty.beats].name + " and weak to " +
        TYPES[Object.keys(TYPES).filter(function (t) { return TYPES[t].beats === u.k.type; })[0]].name);
    }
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
      var arts = artsOf(u);
      if (arts.length) {
        fact("Arts", arts.map(function (a) { return ARTS[a].name + " (" + ARTS[a].cost + ")"; }).join(", ") +
          ". Coffee left: " + u.coffee + " of " + COFFEE + ".");
      }
      if (bb.with) { fact("Bond", "Next to " + bb.with.name + " (rank " + bb.rank + "): +" + bb.atk + " ATK" + (bb.def ? ", +" + bb.def + " DEF" : ""), "is-good"); }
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
    var mine = [];
    if (f.art) { mine.push(ARTS[f.art].name); }
    if (f.best) { mine.push("Best match"); }
    if (f.edge) { mine.push("Type " + (f.edge > 0 ? "+" : "−") + TYPE_EDGE); }
    if (f.bond) { mine.push("Bond +" + f.bond); }
    box.appendChild(side(f.a, "is-admin", f.dmg, f.hits, f.mine, mine.join(", ")));
    var vs = document.createElement("span");
    vs.className = "zt-vs";
    vs.textContent = "vs";
    box.appendChild(vs);
    box.appendChild(side(f.b, "is-threat", f.back, f.backHits, f.left,
      f.left === 0 ? (f.b.compromised ? "Gets reset" : "Fixed") : f.back === null ? "Can't hit back"
        : f.backEdge ? "Type " + (f.backEdge > 0 ? "+" : "−") + TYPE_EDGE : ""));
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


  /* ----- 13b. Story mode: progress, the office, and scenes -----
     Progress is saved in this browser's localStorage, so the story
     picks up where you left off. Nothing is ever sent anywhere. */

  var STORE_KEY = "ztt-story-v1";
  var hubEl = mount.querySelector(".zt-hub");
  var artsEl = mount.querySelector(".zt-arts");
  var hubOpen = null;     // whose class list is open in the office
  var hubMsg = "";        // the last thing that happened in the office
  var wipeArmed = false;  // "New story" needs two taps

  function newCamp() {
    var team = {};
    CHAR_IDS.forEach(function (c) {
      team[c] = { cls: CHARS[c].cls, sk: { id: CHARS[c].sk.id, dev: CHARS[c].sk.dev, code: CHARS[c].sk.code } };
    });
    return { v: 1, ch: 0, ap: WEEK_ACTIONS, team: team, bonds: {}, read: {},
      extra: { hotfix: 0, key: 0 }, deploy: ["juno", "theo", "priya"],
      scene: { src: "intro", ch: 0, i: 0 } };
  }

  function int(n, lo, hi) { return typeof n === "number" && n % 1 === 0 && n >= lo && n <= hi; }

  // Reads the save, checking every field. Anything odd means a fresh start.
  function readCamp() {
    var raw = null;
    try { raw = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null"); } catch (e) { return null; }
    if (!raw || raw.v !== 1 || !int(raw.ch, 0, CHAPTERS.length) || !int(raw.ap, 0, WEEK_ACTIONS)) { return null; }
    var c = newCamp();
    c.ch = raw.ch; c.ap = raw.ap;
    var ok = CHAR_IDS.every(function (id) {
      var t = raw.team && raw.team[id];
      if (!t || !t.sk || !KINDS[t.cls] || !CLASSES.some(function (k) { return k.kind === t.cls; })) { return false; }
      if (!["id", "dev", "code"].every(function (s) { return int(t.sk[s], 0, SKILL_MAX); })) { return false; }
      c.team[id] = { cls: t.cls, sk: { id: t.sk.id, dev: t.sk.dev, code: t.sk.code } };
      return true;
    });
    if (!ok) { return null; }
    PAIRS.forEach(function (p) {
      if (raw.bonds && int(raw.bonds[p], 0, 99)) { c.bonds[p] = raw.bonds[p]; }
      [0, 1, 2].forEach(function (r) { if (raw.read && raw.read[p + ":" + r] === true) { c.read[p + ":" + r] = true; } });
    });
    ["hotfix", "key"].forEach(function (k) { c.extra[k] = raw.extra && int(raw.extra[k], 0, WEEK_ACTIONS) ? raw.extra[k] : 0; });
    c.deploy = Array.isArray(raw.deploy) ? raw.deploy.filter(function (d, i, a) {
      return CHARS[d] && a.indexOf(d) === i;
    }).slice(0, SQUAD_MAX) : [];
    var sc = raw.scene;
    c.scene = null;
    if (sc && int(sc.i, 0, 20) && ((sc.src === "intro" || sc.src === "after") && int(sc.ch, 0, CHAPTERS.length - 1) ||
        sc.src === "talk" && SUPPORTS[sc.pair] && int(sc.rank, 0, 2))) {
      c.scene = { src: sc.src, ch: sc.ch, pair: sc.pair, rank: sc.rank, i: sc.i, next: sc.next === true,
        extra: typeof sc.extra === "string" ? sc.extra.slice(0, 400) : "" };
    }
    return c;
  }

  function saveCamp() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(camp)); } catch (e) { /* private mode: play without saving */ }
  }

  function hasSave() {
    try { return !!window.localStorage.getItem(STORE_KEY); } catch (e) { return false; }
  }

  function recruited(c) { return CHARS[c].joins <= camp.ch; }

  // Who goes out on Friday: the deploy list, or the first four people.
  function squadFor() {
    var team = camp.deploy.filter(recruited).slice(0, SQUAD_MAX);
    if (!team.length) { team = CHAR_IDS.filter(recruited).slice(0, SQUAD_MAX); }
    return team;
  }

  function className(kind) { return KINDS[kind].name; }
  function needText(need) {
    return Object.keys(need).map(function (t) { return TYPES[t].name + " " + need[t]; }).join(", ");
  }
  function meets(c, need) {
    return Object.keys(need).every(function (t) { return camp.team[c].sk[t] >= need[t]; });
  }

  // Fighting next to a bonded teammate builds the bond.
  function bondUp(a) {
    if (mode !== "story" || !a.hero) { return; }
    units.forEach(function (o) {
      if (o === a || !o.hero || o.hp <= 0 || o.side !== "admin" || dist(a.x, a.y, o.x, o.y) !== 1) { return; }
      var p = pairOf(a.hero, o.hero);
      if (!p) { return; }
      var before = bondRank(p);
      camp.bonds[p] = Math.min(99, (camp.bonds[p] || 0) + 1);
      var after = bondRank(p);
      if (after && after !== before) {
        later(function () { pop(o, "Bond " + after.name, "heal"); }, 700);
        log(a.name + " and " + o.name + " reach bond rank " + after.name + ". A new talk is waiting in the office.", "admin");
      }
    });
    saveCamp();
  }

  // Win or lose in story mode. Winning grows the team and moves the
  // story along to next week.
  function storyEnd() {
    var ch = CHAPTERS[camp.ch];
    if (!alive("threat").length) {
      var grew = [];
      units.forEach(function (u) {
        if (!u.hero || u.side !== "admin" || u.hp <= 0 || !u.fixed) { return; }
        var me = camp.team[u.hero], t = KINDS[me.cls].type;
        if (me.sk[t] < SKILL_MAX) { me.sk[t] += 1; grew.push(u.name + " (" + TYPES[t].name + " " + me.sk[t] + ")"); }
      });
      var was = camp.ch;
      camp.ch += 1;
      camp.ap = WEEK_ACTIONS;
      camp.extra = { hotfix: 0, key: 0 };
      CHAR_IDS.forEach(function (c) {
        if (CHARS[c].joins === camp.ch && camp.deploy.length < SQUAD_MAX) { camp.deploy.push(c); }
      });
      camp.scene = { src: "after", ch: was, i: 0, next: camp.ch < CHAPTERS.length,
        extra: grew.length ? "Learned on the job this week: " + grew.join(", ") + "." : "" };
      hubMsg = "";
      saveCamp();
      end(true, "Mission complete", ch.title + " is done. " +
        (grew.length ? "Anyone who fixed an incident earned a skill rank." : "Nobody had to file a ticket."),
        "Back to the office");
      return true;
    }
    if (!alive("admin").length) {
      end(false, "Mission failed",
        "The whole team is down. Try the mission again, or head back to the office and spend your actions first.",
        "Back to the office");
      return true;
    }
    return false;
  }

  function startStory() {
    camp = camp || readCamp() || newCamp();
    openHub();
  }

  function startChapter(s) {
    seed = s || newSeed();
    storyCh = camp.ch;
    var ch = CHAPTERS[camp.ch];
    load(buildChapter(ch, seed), "story");
    note("Week " + (camp.ch + 1) + ": " + ch.title, ch.brief, "story");
  }

  function sceneLines(sc) {
    if (sc.src === "talk") { return SUPPORTS[sc.pair][sc.rank]; }
    var lines = CHAPTERS[sc.ch][sc.src].slice();
    if (sc.extra) { lines.push(["", sc.extra]); }
    return lines;
  }

  function endScene() {
    var sc = camp.scene;
    camp.scene = null;
    if (sc && sc.src === "after" && sc.next) { camp.scene = { src: "intro", ch: camp.ch, i: 0 }; }
    saveCamp();
    drawHub();
  }

  function openHub() {
    (timers || []).forEach(clearTimeout);
    timers = [];
    mode = "hub";
    phase = "over";
    clear();
    startEl.hidden = true;
    endEl.hidden = true;
    coachEl.hidden = true;
    mount.classList.add("in-hub");
    hubEl.hidden = false;
    btn("reset").hidden = true;
    btn("new").hidden = true;
    hubOpen = null;
    wipeArmed = false;
    drawHub();
  }

  // Tiny DOM helper: el("p", "zt-x", "text")
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined && text !== null) { n.textContent = text; }
    return n;
  }
  function hbtn(label, action, cls, off) {
    var b = el("button", "zt-btn " + (cls || ""), label);
    b.type = "button";
    b.dataset.h = action;
    b.disabled = !!off;
    return b;
  }

  function drawHub() {
    hubEl.textContent = "";
    var done = camp.ch >= CHAPTERS.length;
    mapNameEl.textContent = done ? "Story mode · The end" : "Week " + (camp.ch + 1) + " of " + CHAPTERS.length + " · The office";

    // A story scene takes over the whole office until it's done.
    if (camp.scene) {
      var lines = sceneLines(camp.scene);
      var i = Math.min(camp.scene.i, lines.length - 1), line = lines[i];
      var box = el("div", "zt-scene");
      var title = camp.scene.src === "talk"
        ? "Bond talk · " + camp.scene.pair.split("-").map(function (c) { return CHARS[c].name; }).join(" & ") +
          " · Rank " + BOND_RANKS[camp.scene.rank].name
        : "Week " + (camp.scene.ch + 1) + " · " + CHAPTERS[camp.scene.ch].beat;
      box.appendChild(el("p", "zt-scene-kicker", title));
      var who = el("p", "zt-scene-who is-" + (line[0] === "mira" ? "mentor" : line[0] === "static" ? "villain" : line[0] ? "team" : "narr"),
        line[0] ? SPEAKERS[line[0]] : "");
      box.appendChild(who);
      box.appendChild(el("p", "zt-scene-text", line[1]));
      var foot = el("div", "zt-scene-foot");
      foot.appendChild(el("span", "zt-scene-step", (i + 1) + " / " + lines.length));
      foot.appendChild(hbtn("Skip", "skip", "zt-btn-quiet"));
      foot.appendChild(hbtn(i + 1 < lines.length ? "Next" : "Continue", "next", "zt-btn-main"));
      box.appendChild(foot);
      hubEl.appendChild(box);
      var nb = hubEl.querySelector("[data-h='next']");
      if (nb && hubEl.contains(document.activeElement)) { nb.focus(); }
      return;
    }

    if (done) {
      var fin = el("div", "zt-hub-card");
      fin.appendChild(el("p", "zt-hub-title", "Harbor Labs is safe"));
      fin.appendChild(el("p", "zt-hub-text", "Static is gone, your team runs on code, and you're the IT lead now. Your team stays the way you built it."));
      var row = el("div", "zt-hub-row");
      row.appendChild(hbtn("Replay the ending", "ending", "zt-btn-main"));
      row.appendChild(hbtn("Quick battle", "quick"));
      row.appendChild(hbtn(wipeArmed ? "Tap again to erase your story" : "New story", "wipe", wipeArmed ? "is-warn" : ""));
      fin.appendChild(row);
      hubEl.appendChild(fin);
      return;
    }

    var ch = CHAPTERS[camp.ch];
    // Header: the week, its step in the journey, and actions left.
    var head = el("div", "zt-hub-head");
    head.appendChild(el("p", "zt-hub-title", ch.beat));
    var ap = el("p", "zt-hub-ap");
    ap.appendChild(el("span", null, "Actions left "));
    for (var a = 0; a < WEEK_ACTIONS; a++) { ap.appendChild(el("span", "zt-pip" + (a < camp.ap ? " is-on" : ""))); }
    ap.appendChild(el("b", null, " " + camp.ap + "/" + WEEK_ACTIONS));
    head.appendChild(ap);
    hubEl.appendChild(head);
    var msg = el("p", "zt-hub-msg", hubMsg || (camp.ap
      ? "Spend this week's actions, then start Friday's mission. Certifying and choosing the team are free."
      : "That's the week. Time for Friday."));
    msg.setAttribute("aria-live", "polite");
    hubEl.appendChild(msg);

    // Friday's mission
    var mission = el("div", "zt-hub-card is-mission");
    mission.appendChild(el("p", "zt-hub-kicker", "Friday's mission · " + ch.map));
    mission.appendChild(el("p", "zt-hub-title", ch.title));
    mission.appendChild(el("p", "zt-hub-text", ch.brief));
    var squad = squadFor();
    mission.appendChild(el("p", "zt-hub-text is-soft", "Going out: " +
      squad.map(function (c) { return CHARS[c].name; }).join(", ") + " (up to " + SQUAD_MAX + ")." +
      (camp.extra.hotfix || camp.extra.key ? " Extra supplies: " + camp.extra.hotfix + " hotfix, " + camp.extra.key + " security key." : "")));
    var mrow = el("div", "zt-hub-row");
    mrow.appendChild(hbtn("Start Friday's mission", "go", "zt-btn-main"));
    mrow.appendChild(hbtn("Replay this week's story", "intro", "zt-btn-quiet"));
    mission.appendChild(mrow);
    hubEl.appendChild(mission);

    // The team: skills, training, classes, who goes out
    hubEl.appendChild(el("p", "zt-hub-h", "Your team"));
    hubEl.appendChild(el("p", "zt-hub-text is-soft", "Train a skill for 1 action. Skills unlock new classes, and rank 3 in any skill teaches a combat art."));
    var grid = el("div", "zt-team");
    CHAR_IDS.filter(recruited).forEach(function (c) {
      var me = camp.team[c], k = KINDS[me.cls];
      var card = el("div", "zt-hub-card zt-member" + (hubOpen === c ? " is-open" : ""));
      var top = el("div", "zt-member-top");
      var ic = el("span", "zt-ins-icon");
      ic.appendChild(icon(me.cls));
      top.appendChild(ic);
      var nm = el("div");
      nm.appendChild(el("p", "zt-member-name", CHARS[c].name));
      nm.appendChild(el("p", "zt-member-cls", k.name + " · " + TYPES[k.type].name));
      top.appendChild(nm);
      var on = camp.deploy.indexOf(c) !== -1;
      top.appendChild(hbtn(on ? "On the team" : "On the bench", "deploy:" + c, "zt-btn-tag" + (on ? " is-on" : "")));
      card.appendChild(top);
      card.appendChild(el("p", "zt-member-about", CHARS[c].about));
      ["id", "dev", "code"].forEach(function (t) {
        var r = el("div", "zt-skill");
        r.appendChild(el("span", "zt-skill-name", TYPES[t].name));
        var pips = el("span", "zt-skill-pips");
        for (var n = 0; n < SKILL_MAX; n++) { pips.appendChild(el("span", "zt-pip" + (n < me.sk[t] ? " is-on" : ""))); }
        r.appendChild(pips);
        r.appendChild(hbtn("Train", "train:" + c + ":" + t, "zt-btn-sm", !camp.ap || me.sk[t] >= SKILL_MAX));
        card.appendChild(r);
      });
      var arts = [CLASS_ART[me.cls]];
      ["id", "dev", "code"].forEach(function (t) { if (me.sk[t] >= 3) { arts.push(SKILL_ART[t]); } });
      card.appendChild(el("p", "zt-member-about", "Arts: " + arts.map(function (x) { return ARTS[x].name; }).join(", ")));
      var crow = el("div", "zt-hub-row");
      // Only count advanced classes as news. Same-type base classes are always open.
      var ready = CLASSES.filter(function (cl) { return Object.keys(cl.need).length > 1 && cl.kind !== me.cls && meets(c, cl.need); }).length;
      crow.appendChild(hbtn(hubOpen === c ? "Hide classes" : "Classes" + (ready ? " (advanced class ready)" : ""), "open:" + c,
        "zt-btn-sm" + (ready ? " is-new" : "")));
      card.appendChild(crow);
      if (hubOpen === c) {
        var list = el("ul", "zt-classes");
        CLASSES.forEach(function (cl) {
          var li = el("li", cl.kind === me.cls ? "is-current" : "");
          var txt = el("div");
          txt.appendChild(el("b", null, className(cl.kind)));
          txt.appendChild(el("span", null, " · " + TYPES[KINDS[cl.kind].type].name + " · needs " + needText(cl.need)));
          txt.appendChild(el("span", "zt-classes-blurb", KINDS[cl.kind].blurb + " Art: " + ARTS[CLASS_ART[cl.kind]].name + ", " + ARTS[CLASS_ART[cl.kind]].text.toLowerCase()));
          li.appendChild(txt);
          if (cl.kind === me.cls) { li.appendChild(el("span", "zt-tagline", "Current")); }
          else { li.appendChild(hbtn("Certify", "cert:" + c + ":" + cl.kind, "zt-btn-sm", !meets(c, cl.need))); }
          list.appendChild(li);
        });
        card.appendChild(list);
      }
      grid.appendChild(card);
    });
    hubEl.appendChild(grid);

    // Bonds: team lunches and the talks they unlock
    var pairs = PAIRS.filter(function (p) { return p.split("-").every(recruited); });
    hubEl.appendChild(el("p", "zt-hub-h", "Team lunch"));
    hubEl.appendChild(el("p", "zt-hub-text is-soft", "Lunch builds a bond by " + LUNCH_POINTS +
      " for 1 action, and fighting side by side builds it by 1. Bonded teammates standing next to each other get a bonus: C is +1 attack, B adds +1 defense, A is +2 attack and +1 defense."));
    var bl = el("ul", "zt-bonds");
    pairs.forEach(function (p) {
      var pts = camp.bonds[p] || 0, r = bondRank(p);
      var nextR = BOND_RANKS.filter(function (x) { return pts < x.at; })[0];
      var li = el("li");
      var txt = el("div");
      txt.appendChild(el("b", null, p.split("-").map(function (c) { return CHARS[c].name; }).join(" & ")));
      txt.appendChild(el("span", null, " · Bond " + (r ? r.name : "none") + " · " + pts + " pts" +
        (nextR ? ", rank " + nextR.name + " at " + nextR.at : ", maxed")));
      li.appendChild(txt);
      var btns = el("span", "zt-bonds-btns");
      BOND_RANKS.forEach(function (x, i) {
        if (pts >= x.at) {
          btns.appendChild(hbtn((camp.read[p + ":" + i] ? "" : "New: ") + x.name + " talk", "read:" + p + ":" + i,
            "zt-btn-sm" + (camp.read[p + ":" + i] ? " zt-btn-quiet" : " is-new")));
        }
      });
      btns.appendChild(hbtn("Lunch", "lunch:" + p, "zt-btn-sm", !camp.ap || !nextR));
      li.appendChild(btns);
      bl.appendChild(li);
    });
    hubEl.appendChild(bl);

    // Supplies for Friday
    hubEl.appendChild(el("p", "zt-hub-h", "Supply order"));
    var srow = el("div", "zt-hub-row");
    srow.appendChild(hbtn("Order a hotfix (" + (1 + camp.extra.hotfix) + " on Friday)", "supply:hotfix", "zt-btn-sm", !camp.ap));
    srow.appendChild(hbtn("Order a security key (" + (1 + camp.extra.key) + " on Friday)", "supply:key", "zt-btn-sm", !camp.ap));
    hubEl.appendChild(srow);

    var foot = el("div", "zt-hub-row is-foot");
    foot.appendChild(hbtn(wipeArmed ? "Tap again to erase your story" : "New story", "wipe", "zt-btn-quiet" + (wipeArmed ? " is-warn" : "")));
    foot.appendChild(hbtn("Quick battle", "quick", "zt-btn-quiet"));
    hubEl.appendChild(foot);
  }

  // Every tap in the office lands here. Actions are "verb:arg:arg".
  function onHub(e) {
    var b = e.target.closest("button[data-h]");
    if (!b || !hubEl.contains(b) || b.disabled) { return; }
    var p = b.dataset.h.split(":"), c = p[1];
    var wasWipe = wipeArmed;
    wipeArmed = false;
    if (p[0] === "next" && camp.scene) {
      camp.scene.i += 1;
      if (camp.scene.i >= sceneLines(camp.scene).length) { endScene(); return; }
      saveCamp();
    } else if (p[0] === "skip") {
      endScene(); return;
    } else if (p[0] === "go") {
      startChapter(); return;
    } else if (p[0] === "intro") {
      camp.scene = { src: "intro", ch: camp.ch, i: 0 };
    } else if (p[0] === "ending") {
      camp.scene = { src: "after", ch: CHAPTERS.length - 1, i: 0 };
    } else if (p[0] === "quick") {
      hubEl.hidden = true;
      mount.classList.remove("in-hub");
      startRound(1); return;
    } else if (p[0] === "wipe") {
      if (wasWipe) {
        try { window.localStorage.removeItem(STORE_KEY); } catch (err) { /* nothing saved */ }
        camp = newCamp();
        hubMsg = "";
      } else {
        wipeArmed = true;
      }
    } else if (p[0] === "train" && CHARS[c] && recruited(c) && TYPES[p[2]] && camp.ap) {
      var me = camp.team[c];
      if (me.sk[p[2]] < SKILL_MAX) {
        me.sk[p[2]] += 1;
        camp.ap -= 1;
        hubMsg = CHARS[c].name + " spent the day on " + TYPES[p[2]].name + " and reached rank " + me.sk[p[2]] + "." +
          (me.sk[p[2]] === 3 ? " New combat art: " + ARTS[SKILL_ART[p[2]]].name + "." : "") +
          (CLASSES.some(function (cl) { return cl.kind !== me.cls && meets(c, cl.need) && cl.need[p[2]] === me.sk[p[2]]; })
            ? " A new class is ready to certify." : "");
      }
    } else if (p[0] === "open" && CHARS[c]) {
      hubOpen = hubOpen === c ? null : c;
    } else if (p[0] === "cert" && CHARS[c] && recruited(c)) {
      var cl = CLASSES.filter(function (x) { return x.kind === p[2]; })[0];
      if (cl && meets(c, cl.need)) {
        camp.team[c].cls = cl.kind;
        hubMsg = CHARS[c].name + " is now certified as a " + className(cl.kind) + ".";
        hubOpen = null;
      }
    } else if (p[0] === "deploy" && CHARS[c] && recruited(c)) {
      var at = camp.deploy.indexOf(c);
      if (at !== -1) { camp.deploy.splice(at, 1); hubMsg = CHARS[c].name + " sits this one out."; }
      else if (camp.deploy.length >= SQUAD_MAX) { hubMsg = "The team is full. Bench someone first."; }
      else { camp.deploy.push(c); hubMsg = CHARS[c].name + " is on Friday's team."; }
    } else if (p[0] === "lunch" && SUPPORTS[c] && c.split("-").every(recruited) && camp.ap) {
      var before = bondRank(c);
      camp.bonds[c] = Math.min(99, (camp.bonds[c] || 0) + LUNCH_POINTS);
      camp.ap -= 1;
      var after = bondRank(c), names = c.split("-").map(function (x) { return CHARS[x].name; }).join(" and ");
      hubMsg = names + " grab lunch together.";
      if (after && after !== before) {
        var r = BOND_RANKS.indexOf(after);
        hubMsg += " Their bond reached rank " + after.name + ".";
        camp.read[c + ":" + r] = true;
        camp.scene = { src: "talk", pair: c, rank: r, i: 0 };
      }
    } else if (p[0] === "read" && SUPPORTS[c] && int(+p[2], 0, 2) && (camp.bonds[c] || 0) >= BOND_RANKS[+p[2]].at) {
      camp.read[c + ":" + p[2]] = true;
      camp.scene = { src: "talk", pair: c, rank: +p[2], i: 0 };
    } else if (p[0] === "supply" && ITEMS[c] && camp.ap) {
      camp.extra[c] += 1;
      camp.ap -= 1;
      hubMsg = "Supplies ordered. You'll have " + (1 + camp.extra[c]) + (c === "hotfix" ? " hotfixes" : " security keys") + " on Friday.";
    }
    saveCamp();
    drawHub();
    var again = hubEl.querySelector("[data-h='" + b.dataset.h + "']") || hubEl.querySelector("[data-h='next']");
    if (again && !again.disabled) { again.focus(); }
  }

  // Combat art buttons under the board, for the selected unit.
  var artsSig = "";
  function drawArts() {
    var acting = sel && (phase === "selected" || phase === "moved");
    var list = acting ? artsOf(sel) : [];
    var sig = list.length ? sel.id + "|" + armed + "|" + sel.coffee + "|" + list.join(",") : "";
    if (sig === artsSig) { return; }
    artsSig = sig;
    artsEl.textContent = "";
    artsEl.hidden = !list.length;
    if (!list.length) { return; }
    artsEl.appendChild(el("span", "zt-arts-cup", "Coffee " + sel.coffee + "/" + COFFEE));
    list.forEach(function (id) {
      var a = ARTS[id];
      var b = el("button", "zt-btn zt-btn-art" + (armed === id ? " is-armed" : ""), a.name + " ");
      b.type = "button";
      b.dataset.art = id;
      b.title = a.text;
      b.setAttribute("aria-pressed", armed === id ? "true" : "false");
      b.appendChild(el("span", "zt-count", "☕" + a.cost));
      b.disabled = armed !== id && sel.coffee < a.cost;
      artsEl.appendChild(b);
    });
  }


  /* ----- 13. Starting rounds ----- */

  function hideStart() {
    startEl.classList.remove("is-show");
    setTimeout(function () { startEl.hidden = true; }, ms(250));
  }

  function newSeed() { return 1000 + Math.floor(Math.random() * 9000); }

  function startTutorial() { load(buildTutorial(), "tutorial"); }

  // Restart map / Try again: the same layout as before.
  function restart() {
    if (mode === "tutorial") { startTutorial(); }
    else if (mode === "story") {
      // After a win the story has moved on, so go back to the office.
      if (storyCh !== camp.ch) { openHub(); } else { startChapter(seed); }
    }
    else if (mode === "hub") { return; }
    else { startRound(round, seed); }
  }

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
    bag = m === "tutorial" ? { hotfix: 0, key: 0 }
      : m === "story" ? { hotfix: 1 + camp.extra.hotfix, key: 1 + camp.extra.key }
      : { hotfix: 1, key: 1 };
    mount.classList.remove("in-hub");
    hubEl.hidden = true;
    artsSig = "-";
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
    if (m === "story") { banner(CHAPTERS[storyCh].title, "admin"); }
  }

  // Start-up: shuffle the map order, draw round 1 behind the start
  // screen, and let the player pick the tutorial or a real round.
  mapOrder = shuffle(MAPS, Math.random);
  build();
  startRound(1);
  if (hasSave()) {
    camp = readCamp();
    if (camp) {
      btn("story").textContent = camp.ch >= CHAPTERS.length ? "Story mode (finished)" : "Continue story · week " + (camp.ch + 1);
    }
  }
  startEl.hidden = false;
  startEl.classList.add("is-show");
  mount.classList.add("is-ready");
})();
