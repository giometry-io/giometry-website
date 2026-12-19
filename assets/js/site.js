/* Giometry.io: page behaviour. No dependencies; each feature is independent
   and does nothing if its markup is missing. */
(function () {
  "use strict";

  // Zoho Forms → your form → Share → Embed → copy the iframe src.
  // Leave it empty and every [data-open-demo] link keeps its mailto behaviour.
  var ZOHO_FORM_URL =
    "https://forms.zohopublic.in/giometry1/form/giomertydemoenquiry/formperma/Ck4tZst6yYWZswlaLfmE2y2_1dUujRg86J4QTo5nk44";

  var THEME_KEY = "gio-theme";
  var THEME_COLORS = { light: "#f6f4ee", dark: "#051819" };
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  /* ---------- Theme ---------- */
  function initTheme() {
    var button = document.getElementById("theme-toggle");
    var meta = document.getElementById("theme-color");
    if (!button) return;

    function apply(theme, animate) {
      if (animate && !reduceMotion) {
        root.classList.add("theme-anim");
        window.setTimeout(function () { root.classList.remove("theme-anim"); }, 360);
      }
      root.dataset.theme = theme;
      button.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
      if (meta) meta.setAttribute("content", THEME_COLORS[theme]);
    }

    function toggle() {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      apply(next, true);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    }

    apply(root.dataset.theme === "dark" ? "dark" : "light", false);
    button.addEventListener("click", toggle);

    // T switches theme, unless the reader is typing somewhere.
    document.addEventListener("keydown", function (event) {
      if (event.key !== "t" && event.key !== "T") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      var target = event.target;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      toggle();
    });

    // Follow the OS only while the reader has not picked a theme themselves.
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (event) {
      var saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
      if (!saved) apply(event.matches ? "dark" : "light", true);
    });
  }

  /* ---------- Nav: scrolled border, progress hairline, current section, mobile menu ---------- */
  function initNav() {
    var nav = document.getElementById("nav");
    if (!nav) return;
    var progress = nav.querySelector(".nav__progress span");
    var links = Array.prototype.slice.call(nav.querySelectorAll(".nav__links a"));
    var menuButton = document.getElementById("menu-toggle");
    var menu = document.getElementById("mobile-menu");

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        var max = document.documentElement.scrollHeight - window.innerHeight;
        nav.classList.toggle("is-scrolled", window.scrollY > 8);
        if (progress) progress.style.setProperty("--p", max > 0 ? clamp(window.scrollY / max, 0, 1).toFixed(4) : "0");
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var sections = links
      .map(function (link) { return document.querySelector(link.getAttribute("href")); })
      .filter(Boolean);
    if ("IntersectionObserver" in window && sections.length) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (link) {
            link.setAttribute("aria-current", link.getAttribute("href") === "#" + entry.target.id ? "true" : "false");
          });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      sections.forEach(function (section) { observer.observe(section); });
    }

    if (!menuButton || !menu) return;
    function setMenu(open) {
      menu.hidden = !open;
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menuButton.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
    }
    menuButton.addEventListener("click", function () { setMenu(menu.hidden); });
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !menu.hidden) { setMenu(false); menuButton.focus(); }
    });
    window.matchMedia("(min-width: 1021px)").addEventListener("change", function (event) {
      if (event.matches) setMenu(false);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (item) { item.classList.add("is-in"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    items.forEach(function (item) { observer.observe(item); });
  }

  /* ---------- Hero: hand-drawn circle pinned to line 44, typed viva answer ---------- */
  function initHero() {
    window.requestAnimationFrame(function () { root.classList.add("is-ready"); });
    var editor = document.querySelector(".shot__editor");
    if (!editor) return;

    var mark = editor.querySelector(".mark");
    var circle = editor.querySelector(".hand-circle");

    // Drawn around the marked code, so it follows the real glyph positions
    // whatever the font metrics or viewport width.
    function placeCircle() {
      if (!mark || !circle) return;
      var markRect = mark.getBoundingClientRect();
      var editorRect = editor.getBoundingClientRect();
      // circle the code only, not the numbered pin that follows it
      var pin = mark.querySelector(".pin");
      var codeRight = pin ? pin.getBoundingClientRect().left - 12 : markRect.right;
      var codeWidth = codeRight - markRect.left;
      circle.style.width = codeWidth + 40 + "px";
      circle.style.height = markRect.height + 10 + "px";
      circle.style.left = markRect.left - editorRect.left - 20 + "px";
      circle.style.top = markRect.top - editorRect.top - 5 + "px";
    }
    placeCircle();
    window.addEventListener("resize", placeCircle);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeCircle);

    var typed = document.getElementById("viva-typed");
    if (!typed) return;
    var text = typed.getAttribute("data-text") || "";
    if (reduceMotion) { typed.textContent = text; return; }
    var index = 0;
    function typeNext() {
      index += 1;
      typed.textContent = text.slice(0, index);
      if (index >= text.length) return;
      // a human rhythm: a pause after punctuation, small jitter between keys
      var delay = /[.,]/.test(text.charAt(index - 1)) ? 240 : 20 + Math.random() * 34;
      window.setTimeout(typeNext, delay);
    }
    window.setTimeout(typeNext, 900);
  }

  /* ---------- rings: dial ticks and list ↔ ring highlight ---------- */
  function initRings() {
    var svg = document.getElementById("rings-svg");
    if (!svg) return;
    var dial = svg.querySelector(".dial");
    var ns = "http://www.w3.org/2000/svg";
    var TICKS = 120;
    for (var i = 0; i < TICKS; i++) {
      var angle = (i / TICKS) * Math.PI * 2;
      var major = i % 10 === 0;
      var inner = major ? 246 : 250;
      var line = document.createElementNS(ns, "line");
      line.setAttribute("x1", (260 + Math.cos(angle) * inner).toFixed(2));
      line.setAttribute("y1", (260 + Math.sin(angle) * inner).toFixed(2));
      line.setAttribute("x2", (260 + Math.cos(angle) * 256).toFixed(2));
      line.setAttribute("y2", (260 + Math.sin(angle) * 256).toFixed(2));
      if (major) line.setAttribute("class", "is-major");
      dial.appendChild(line);
    }

    var items = document.querySelectorAll(".rings__list li");
    function activate(ring) {
      svg.setAttribute("data-active", ring);
      items.forEach(function (item) { item.classList.toggle("is-active", item.getAttribute("data-ring") === ring); });
    }
    items.forEach(function (item) {
      item.addEventListener("pointerenter", function () { activate(item.getAttribute("data-ring")); });
    });
    var list = document.querySelector(".rings__list");
    if (list) list.addEventListener("pointerleave", function () { activate("2"); });
    activate("2");
  }

  /* ---------- method: progress rail follows the scroll ---------- */
  function initMethod() {
    var steps = document.getElementById("steps");
    if (!steps) return;
    var items = steps.querySelectorAll("li");
    var ticking = false;
    function update() {
      ticking = false;
      var rect = steps.getBoundingClientRect();
      var line = window.innerHeight * 0.62;
      var progress = clamp((line - rect.top) / rect.height, 0, 1);
      steps.style.setProperty("--p", progress.toFixed(4));
      items.forEach(function (item) {
        var itemRect = item.getBoundingClientRect();
        item.classList.toggle("is-past", itemRect.top + 20 < line);
      });
    }
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    update();
  }

  /* ---------- programme: the build in view lifts its layer of the stack ---------- */
  function initBuilds() {
    var list = document.getElementById("builds");
    var stack = document.getElementById("stack");
    var caption = document.getElementById("stack-cap");
    if (!list || !stack) return;
    var builds = Array.prototype.slice.call(list.querySelectorAll(".build"));
    var plates = Array.prototype.slice.call(stack.querySelectorAll(".plate"));
    var hovered = null;
    var current = null;

    function activate(id) {
      if (id === current) return;
      current = id;
      var assembled = id === "all";
      stack.setAttribute("data-active", id || "");
      stack.classList.toggle("has-active", Boolean(id) && !assembled);
      list.classList.toggle("has-active", Boolean(id));
      builds.forEach(function (build) { build.classList.toggle("is-active", build.getAttribute("data-build") === id); });
      plates.forEach(function (plate) { plate.classList.toggle("is-active", !assembled && plate.getAttribute("data-build") === id); });
      if (caption) {
        var build = builds.filter(function (b) { return b.getAttribute("data-build") === id; })[0];
        caption.textContent = assembled
          ? "All seven, assembled"
          : build ? "Capstone " + build.querySelector(".build__n").textContent + " · " + build.querySelector("h3").textContent
          : "The flagship, one layer per capstone";
      }
    }

    // The anchor line sits lower on narrow screens, where the stack is pinned on top.
    function anchorLine() {
      return window.innerWidth <= 1020 ? window.innerHeight * 0.62 : window.innerHeight * 0.5;
    }

    var ticking = false;
    function fromScroll() {
      ticking = false;
      if (hovered) return;
      var line = anchorLine();
      var listRect = list.getBoundingClientRect();
      if (listRect.bottom < 0 || listRect.top > window.innerHeight) return;
      var best = null;
      var bestDistance = Infinity;
      builds.forEach(function (build) {
        var rect = build.getBoundingClientRect();
        var distance = Math.abs(rect.top + rect.height / 2 - line);
        if (distance < bestDistance) { bestDistance = distance; best = build; }
      });
      if (best) activate(best.getAttribute("data-build"));
    }
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(fromScroll);
    }, { passive: true });

    builds.forEach(function (build) {
      build.addEventListener("pointerenter", function () {
        hovered = build.getAttribute("data-build");
        activate(hovered);
      });
    });
    list.addEventListener("pointerleave", function () { hovered = null; fromScroll(); });
    activate("1");
    fromScroll();
  }

  /* ---------- Walkthrough form modal (Zoho) ---------- */
  // Zoho's page paints within a couple of seconds but its load event can take
  // much longer, so the placeholder lifts after SHOW_AFTER_MS either way and a
  // slow load only adds a hint bar; it never covers a form that may be usable.
  var SHOW_AFTER_MS = 3500;
  var SLOW_AFTER_MS = 15000;
  var MODAL_STATES = ["is-loaded", "is-shown", "is-slow", "is-offline"];

  function initDemoModal() {
    if (!ZOHO_FORM_URL) return;
    var modal = document.getElementById("demo-modal");
    var frame = document.getElementById("demo-frame");
    var closeButton = document.getElementById("demo-close");
    var errorPanel = document.getElementById("demo-error");
    var errorTitle = document.getElementById("demo-error-title");
    var errorText = document.getElementById("demo-error-text");
    var retryButton = document.getElementById("demo-retry");
    if (!modal || !frame || typeof modal.showModal !== "function") return;

    var opener = null;
    var timers = [];

    function setState(state) {
      MODAL_STATES.forEach(function (name) { modal.classList.toggle(name, name === "is-" + state); });
      var showError = state === "slow" || state === "offline";
      if (errorPanel) errorPanel.hidden = !showError;
      if (!showError || !errorTitle || !errorText) return;
      errorTitle.textContent = state === "offline" ? "You're offline." : "The form is taking a while.";
      errorText.textContent = state === "offline"
        ? "Reconnect and try again, or email Iyappan directly and we'll set up the walkthrough."
        : "If it doesn't appear, try again or email Iyappan directly.";
    }

    function clearTimers() {
      timers.forEach(window.clearTimeout);
      timers = [];
    }

    function loadForm() {
      clearTimers();
      if (!navigator.onLine) { setState("offline"); return; }
      modal.classList.remove.apply(modal.classList, MODAL_STATES);
      if (errorPanel) errorPanel.hidden = true;
      frame.src = ZOHO_FORM_URL;
      timers.push(window.setTimeout(function () {
        if (!modal.classList.contains("is-loaded")) setState("shown");
      }, SHOW_AFTER_MS));
      timers.push(window.setTimeout(function () {
        if (!modal.classList.contains("is-loaded")) setState("slow");
      }, SLOW_AFTER_MS));
    }

    frame.addEventListener("load", function () {
      if (!frame.src || frame.src === "about:blank") return;
      clearTimers();
      setState("loaded");
    });

    document.querySelectorAll("[data-open-demo]").forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        opener = link;
        var started = frame.src && frame.src !== "about:blank";
        if (!started || modal.classList.contains("is-offline")) loadForm();
        modal.showModal();
        closeButton.focus();
      });
    });

    if (retryButton) retryButton.addEventListener("click", loadForm);
    closeButton.addEventListener("click", function () { modal.close(); });
    modal.addEventListener("click", function (event) {
      if (event.target === modal) modal.close(); // backdrop click
    });
    modal.addEventListener("close", function () {
      if (opener) opener.focus();
    });
  }

  initTheme();
  initNav();
  initReveal();
  initHero();
  initRings();
  initMethod();
  initBuilds();
  initDemoModal();
})();
