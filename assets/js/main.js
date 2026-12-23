/* =============================================================
   Three jobs: remember which steep you like, fetch the comment
   thread when someone asks for it, and keep that thread in step
   with the steep. Nothing else.
   ============================================================= */
(function () {
  "use strict";

  var KEY = "steep";
  var UTTERANCES = "https://utteranc.es";
  var root = document.documentElement;

  function get() {
    try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function save(v) {
    try { window.localStorage.setItem(KEY, v); } catch (e) {}
  }

  function box() {
    return document.getElementById("comments");
  }

  /* utterances paints its own frame on a white canvas whatever theme
     it is given, so the comment panel stays light in both steeps and
     is framed as a deliberate inset card in main.css. That also means
     the frame never needs rebuilding when the steep changes. */
  function mount() {
    var el = box();
    if (!el) { return; }
    var slot = el.querySelector(".comments-mount");
    if (!slot) { return; }

    while (slot.firstChild) { slot.removeChild(slot.firstChild); }

    var s = document.createElement("script");
    s.src = UTTERANCES + "/client.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.setAttribute("repo", el.getAttribute("data-repo"));
    s.setAttribute("issue-term", el.getAttribute("data-issue-term"));
    s.setAttribute("label", el.getAttribute("data-label"));
    s.setAttribute("theme", "github-light");
    slot.appendChild(s);

    el.setAttribute("data-loaded", "true");
  }

  function apply(theme) {
    root.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "night" ? "#1a1510" : "#e2d5ba");
    }
    var btn = document.getElementById("steep");
    if (btn) {
      btn.textContent = theme === "night" ? "night steep" : "day steep";
      btn.setAttribute("aria-label",
        "Switch to " + (theme === "night" ? "day" : "night") + " steep");
    }
  }

  /* Tag filtering on the blog, driven by the URL hash so that a
     filtered view is just a link you can send to someone. */
  function tags() {
    var bar = document.getElementById("tag-filter");
    var list = document.getElementById("entries");
    if (!bar || !list) { return; }

    var chips = bar.querySelectorAll(".tag-chip");
    var entries = list.querySelectorAll(".entry");
    var empty = document.getElementById("tag-empty");
    var search = document.getElementById("tag-search");

    function wanted() {
      var h = (window.location.hash || "").replace(/^#/, "").toLowerCase();
      return h === "all" ? "" : h;
    }

    function apply() {
      var tag = wanted();
      var typed = search ? search.value.trim().toLowerCase() : "";
      var shown = 0;
      var i;

      for (i = 0; i < entries.length; i++) {
        var owned = " " + (entries[i].getAttribute("data-tags") || "") + " ";
        var ok = true;
        if (tag) { ok = owned.indexOf(" " + tag + " ") !== -1; }
        if (ok && typed) { ok = owned.indexOf(typed) !== -1; }
        entries[i].hidden = !ok;
        if (ok) { shown++; }
        entries[i].classList.toggle("is-first", ok && shown === 1);
      }

      for (i = 0; i < chips.length; i++) {
        var own = chips[i].getAttribute("data-tag") || "";
        var on = own === tag;
        chips[i].classList.toggle("is-on", on);
        if (on) { chips[i].setAttribute("aria-current", "true"); }
        else { chips[i].removeAttribute("aria-current"); }
        chips[i].hidden = Boolean(typed) && Boolean(own) &&
          own.indexOf(typed) === -1;
      }

      if (empty) { empty.hidden = shown !== 0; }
    }

    if (search) { search.addEventListener("input", apply); }
    window.addEventListener("hashchange", apply);
    apply();
  }

  // ---- how a request moves: expandable stages -------------------
  // Panels start visible in the markup, so with JavaScript off the
  // whole thing reads as plain text. We collapse them here instead.
  function flow() {
    var root = document.getElementById("flow");
    if (!root) { return; }

    var steps = [].slice.call(root.querySelectorAll(".flow-step"));
    if (!steps.length) { return; }

    function panelOf(btn) {
      return document.getElementById(btn.getAttribute("aria-controls"));
    }

    function closeAll() {
      steps.forEach(function (b) {
        b.setAttribute("aria-expanded", "false");
        b.classList.remove("is-open");
        var p = panelOf(b);
        if (p) { p.hidden = true; }
      });
    }

    closeAll();

    steps.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var wasOpen = btn.getAttribute("aria-expanded") === "true";
        closeAll();
        if (wasOpen) { return; }
        btn.setAttribute("aria-expanded", "true");
        btn.classList.add("is-open");
        var p = panelOf(btn);
        if (p) { p.hidden = false; }
      });
    });
  }

  // ---- collapsible groups: journey timeline, system walk -----------
  // Both ship fully expanded so a reader without JavaScript sees every
  // panel. JS turns them into an accordion with every panel closed.
  function accordion(rootId, headClass) {
    var root = document.getElementById(rootId);
    if (!root) { return; }

    var heads = [].slice.call(root.querySelectorAll("." + headClass));
    if (!heads.length) { return; }

    function panelOf(btn) {
      return document.getElementById(btn.getAttribute("aria-controls"));
    }

    function closeAll() {
      heads.forEach(function (b) {
        b.setAttribute("aria-expanded", "false");
        b.classList.remove("is-open");
        var p = panelOf(b);
        if (p) { p.hidden = true; }
      });
    }

    function open(btn) {
      btn.setAttribute("aria-expanded", "true");
      btn.classList.add("is-open");
      var p = panelOf(btn);
      if (p) { p.hidden = false; }
    }

    closeAll();

    heads.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var wasOpen = btn.getAttribute("aria-expanded") === "true";
        closeAll();
        if (!wasOpen) { open(btn); }
      });
    });
  }

  // ---- earlier roles ------------------------------------------------
  // The group ships open so a reader without JavaScript sees the whole
  // career. JS folds it away behind one button.
  function earlier() {
    var btn = document.getElementById("earlier-toggle");
    if (!btn) { return; }

    var list = document.getElementById(btn.getAttribute("aria-controls"));
    if (!list) { return; }

    function set(open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.classList.toggle("is-open", open);
      list.hidden = !open;
    }

    set(false);

    btn.addEventListener("click", function () {
      set(btn.getAttribute("aria-expanded") !== "true");
    });
  }

  // ---- countdown to the first post ---------------------------------
  // The clock ships hidden and the date is in the prose above it, so
  // without JavaScript a reader still learns when the blog starts.
  function launch() {
    var root = document.getElementById("launch");
    if (!root) { return; }

    var at = Date.parse(root.getAttribute("data-at"));
    if (isNaN(at)) { return; }

    var clock = document.getElementById("launch-clock");
    var live = document.getElementById("launch-live");
    var cells = {};
    [].forEach.call(root.querySelectorAll("[data-unit]"), function (el) {
      cells[el.getAttribute("data-unit")] = el;
    });
    if (!cells.days) { return; }

    var timer = null;

    // The markup ships the Eastern time, which is what a reader with
    // JavaScript off sees. Everyone else gets it in their own zone.
    var when = root.querySelector("time[datetime]");
    if (when && window.Intl && Intl.DateTimeFormat) {
      try {
        when.textContent = new Intl.DateTimeFormat(undefined, {
          weekday: "long",
          day: "numeric",
          month: "long",
          hour: "numeric",
          minute: "2-digit",
          timeZoneName: "short"
        }).format(new Date(at));
      } catch (e) {
        /* leave the Eastern text in place */
      }
    }

    function pad(n) { return n < 10 ? "0" + n : String(n); }

    function tick() {
      var left = at - Date.now();

      if (left <= 0) {
        if (clock) { clock.hidden = true; }
        if (live) { live.hidden = false; }
        if (timer) { clearTimeout(timer); }
        return;
      }

      var secs = Math.floor(left / 1000);
      var days = Math.floor(secs / 86400);

      cells.days.textContent = String(days);
      cells.hours.textContent = pad(Math.floor(secs / 3600) % 24);
      cells.minutes.textContent = pad(Math.floor(secs / 60) % 60);
      cells.seconds.textContent = pad(secs % 60);

      var label = cells.days.nextElementSibling;
      if (label) { label.textContent = days === 1 ? "day" : "days"; }

      if (clock) { clock.hidden = false; }
      timer = setTimeout(tick, 1000 - (Date.now() % 1000));
    }

    tick();
  }

  /* "Eastern Time" in the markup becomes "Eastern Standard Time" or
     "Eastern Daylight Time", depending on the date */
  function zone() {
    var el = document.getElementById("tz");
    if (!el) { return; }
    try {
      new Intl.DateTimeFormat("en-US", {
        timeZone: el.getAttribute("data-zone"),
        timeZoneName: "long"
      }).formatToParts(new Date()).forEach(function (part) {
        if (part.type === "timeZoneName") { el.textContent = part.value; }
      });
    } catch (e) { /* the plain name in the markup still stands */ }
  }

  function start() {
    zone();
    tags();
    flow();
    launch();
    accordion("journey", "journey-toggle");
    earlier();

    var saved = get();
    if (saved !== "day" && saved !== "night") {
      saved = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "night" : "day";
    }
    apply(saved);

    var btn = document.getElementById("steep");
    if (btn) {
      btn.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "night" ? "day" : "night";
        apply(next);
        save(next);
      });
    }

    var el = box();
    if (!el) { return; }
    var opener = el.querySelector(".comments-open");

    /* pages that already have a thread open it straight away */
    if (el.getAttribute("data-autoload") === "true") {
      if (opener) { opener.hidden = true; }
      mount();
      return;
    }

    if (opener) {
      opener.addEventListener("click", function () {
        opener.hidden = true;
        mount();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
