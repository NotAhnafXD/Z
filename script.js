/* =========================================================
   Ahnaf's Personal Profile — script.js
   1. Scroll-in animations      5. Scroll progress + navbar style
   2. Dark / light theme        6. Popups (About Me cards, institution info)
   3. Mobile menu               7. Cursor glow (desktop with a mouse)
   4. Navigation (smooth scroll, sliding highlight, active link)
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const root         = document.documentElement;
  const header       = document.getElementById("siteHeader");
  const navToggle    = document.getElementById("navToggle");
  const navLinks     = document.getElementById("navLinks");
  const links        = document.querySelectorAll(".nav-link");
  const sections     = document.querySelectorAll("main section[id]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 1. Scroll-in animations ----------
     Runs first so content always appears, whatever happens below.
     .reveal       = fades/slides in by itself
     .reveal-group = its children animate one after another (see style.css) */
  const revealItems = document.querySelectorAll(".reveal, .reveal-group");
  const pendingReveals = new Set(revealItems);         // not shown yet
  let revealObserver = null;

  function showItem(el) {
    el.classList.add("is-visible");
    pendingReveals.delete(el);
    if (revealObserver) revealObserver.unobserve(el);   // animate only once
  }

  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      (entries) => entries.forEach((entry) => { if (entry.isIntersecting) showItem(entry.target); }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach(showItem);                      // very old browsers
  }

  // Safety net: anything already scrolled past (fast scroll, jump to a section) is shown right away
  function revealSkipped() {
    pendingReveals.forEach((el) => { if (el.getBoundingClientRect().bottom <= 0) showItem(el); });
  }

  /* ---------- 2. Theme (dark is the default) ---------- */
  const themeToggle = document.getElementById("themeToggle");
  const themeMeta   = document.querySelector('meta[name="theme-color"]');

  function currentTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    if (themeMeta) themeMeta.setAttribute("content", theme === "dark" ? "#050818" : "#f5f8ff");   // browser bar color
  }

  applyTheme(currentTheme());

  function switchTheme() {
    const next = currentTheme() === "light" ? "dark" : "light";
    const commit = () => {
      applyTheme(next);
      try { localStorage.setItem("theme", next); } catch (e) {}     // remember the choice
    };

    // Browsers with View Transitions: the new theme grows as a circle from the button
    if (!document.startViewTransition || reduceMotion.matches) { commit(); return; }

    const r = themeToggle.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const transition = document.startViewTransition(commit);
    transition.ready.then(() => {
      root.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
        { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
  }

  themeToggle.addEventListener("click", switchTheme);

  /* ---------- 3. Mobile menu ---------- */
  function setMenu(open) {
    navLinks.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  navToggle.addEventListener("click", () => setMenu(!navLinks.classList.contains("is-open")));

  document.addEventListener("click", (e) => {                       // tap outside = close
    if (navLinks.classList.contains("is-open") && !e.target.closest(".nav")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 720) setMenu(false); });

  /* ---------- 4. Navigation ---------- */
  const NAV_OFFSET = 100;     // space kept under the navbar when a section opens (change if you like)
  let scrollLockUntil = 0;    // pauses the highlight while a click-scroll is running
  let activeId = "";

  // Where to scroll so the section heading sits just under the navbar
  function sectionTop(section) {
    if (section.id === "home") return 0;
    const pad = parseFloat(getComputedStyle(section).paddingTop) || 0;
    return section.getBoundingClientRect().top + window.scrollY + pad - NAV_OFFSET;
  }

  // Sliding highlight behind the active link (desktop only; hidden on phones)
  const indicator = document.createElement("li");
  indicator.className = "nav-indicator";
  indicator.setAttribute("aria-hidden", "true");
  navLinks.prepend(indicator);
  let indicatorPlaced = false;

  function moveIndicator() {
    const active = document.querySelector(".nav-link.is-active");
    if (!active || getComputedStyle(indicator).display === "none") {
      indicator.classList.remove("is-ready");
      return;
    }
    const item = active.parentElement;
    indicator.style.setProperty("--x", item.offsetLeft + "px");
    indicator.style.setProperty("--w", item.offsetWidth + "px");
    if (!indicatorPlaced) {                       // first time: appear in place instead of sliding in
      indicator.style.transition = "none";
      void indicator.offsetWidth;
      requestAnimationFrame(() => {
        indicator.style.transition = "";
        indicator.classList.add("is-ready");
      });
      indicatorPlaced = true;
    } else {
      indicator.classList.add("is-ready");
    }
  }

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    links.forEach((link) => {
      const on = link.getAttribute("href") === "#" + id;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current");
    });
    moveIndicator();
  }

  // Highlight the link of the section that is currently in view
  function updateActive() {
    if (performance.now() < scrollLockUntil) return;
    const probe = window.scrollY + window.innerHeight * 0.35;
    let current = sections[0];
    sections.forEach((s) => {
      if (s.getBoundingClientRect().top + window.scrollY <= probe) current = s;
    });
    setActive(current.id);
  }

  // Every in-page link (menu, logo, hero buttons)
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href").slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      setActive(id);                                           // highlight right away
      scrollLockUntil = performance.now() + 1300;
      setTimeout(() => { scrollLockUntil = 0; updateActive(); }, 1350);
      window.scrollTo({
        top: Math.max(0, sectionTop(target)),
        behavior: reduceMotion.matches ? "instant" : "smooth",
      });
      try { history.replaceState(null, "", "#" + id); } catch (err) {}
    });
  });

  // Opening the page with #education etc. in the address, or editing the hash by hand
  function scrollToHash(smooth) {
    const id = window.location.hash.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    window.scrollTo({ top: Math.max(0, sectionTop(target)), behavior: smooth ? "smooth" : "instant" });
  }
  window.addEventListener("load", () => { scrollToHash(false); updateActive(); moveIndicator(); });
  window.addEventListener("hashchange", () => scrollToHash(true));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);

  /* ---------- 5. Scroll progress + navbar style ---------- */
  const progress = document.getElementById("scrollProgress");
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 20);

    const max = root.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
    progress.classList.toggle("is-on", y > 8);

    revealSkipped();
    updateActive();
  }

  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener("resize", () => { onScroll(); moveIndicator(); });
  onScroll();

  /* ---------- 6. Popups ---------- */
  // Reusable helper: open/close with animation, X button, click outside, Escape key.
  function createModal(modalEl, onOpen) {
    const dialog   = modalEl.querySelector(".modal-dialog");
    const closeBtn = modalEl.querySelector(".modal-close");
    let lastFocused = null;

    function open(trigger) {
      lastFocused = trigger;
      if (onOpen) onOpen(trigger);
      dialog.scrollTop = 0;
      modalEl.classList.add("is-open");
      modalEl.setAttribute("aria-hidden", "false");
      root.classList.add("modal-open");
      closeBtn.focus({ preventScroll: true });
    }

    function close() {
      if (!modalEl.classList.contains("is-open")) return;
      modalEl.classList.remove("is-open");
      modalEl.setAttribute("aria-hidden", "true");
      root.classList.remove("modal-open");
      if (lastFocused) lastFocused.focus({ preventScroll: true });
    }

    // X button or click outside the popup
    modalEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) close();
    });

    document.addEventListener("keydown", (e) => {
      if (!modalEl.classList.contains("is-open")) return;
      if (e.key === "Escape") close();                                // Escape closes the popup
      if (e.key === "Tab") { e.preventDefault(); closeBtn.focus(); }  // keep keyboard focus inside
    });

    return { open, close };
  }

  // About Me: fill the popup from the card that was clicked
  const aboutModalEl = document.getElementById("aboutModal");
  const aboutModal = createModal(aboutModalEl, (card) => {
    document.getElementById("modalIcon").innerHTML    = card.querySelector(".about-icon").innerHTML;
    document.getElementById("modalTitle").textContent = card.querySelector(".about-card-title").textContent;
    document.getElementById("modalSub").textContent   = card.querySelector(".about-card-sub").textContent;
    document.getElementById("modalText").textContent  = card.dataset.text;
    aboutModalEl.style.setProperty("--c-rgb", card.style.getPropertyValue("--c-rgb"));   // popup uses the card's color
  });
  document.querySelectorAll(".about-card").forEach((card) => {
    card.addEventListener("click", () => aboutModal.open(card));
  });

  // Education: institution info popup
  const eduModal = createModal(document.getElementById("eduModal"));
  document.getElementById("eduInfoBtn").addEventListener("click", (e) => eduModal.open(e.currentTarget));


  /* Visitor message, rating, and About Website */
  const visitorModal = createModal(document.getElementById("visitorModal"));
  const photoButton = document.getElementById("profilePhotoButton");
  photoButton.addEventListener("click", () => visitorModal.open(photoButton));
  document.getElementById("visitorMessageForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("visitorName").value.trim();
    const message = document.getElementById("visitorMessage").value.trim();
    if (!message) return;
    const text = (name ? "Message from " + name + ":\\n" : "") + message;
    window.open("https://wa.me/8801955593932?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
  });
  let selectedRating = 0;
  const starButtons = Array.from(document.querySelectorAll(".rating-stars [data-rating]"));
  const ratingSubmit = document.getElementById("submitRating");
  const ratingFeedback = document.getElementById("ratingFeedback");
  function paintStars(value) {
    starButtons.forEach((star) => {
      const active = Number(star.dataset.rating) <= value;
      star.classList.toggle("is-selected", active);
      star.setAttribute("aria-pressed", String(Number(star.dataset.rating) === value));
    });
  }
  starButtons.forEach((star) => star.addEventListener("click", () => {
    selectedRating = Number(star.dataset.rating); paintStars(selectedRating);
    ratingSubmit.disabled = false; ratingFeedback.textContent = "";
  }));
  ratingSubmit.addEventListener("click", () => {
    if (!selectedRating) return;
    try {
      const ratings = JSON.parse(localStorage.getItem("ahnafWebsiteRatings") || "[]");
      ratings.push({rating:selectedRating,date:new Date().toISOString()});
      localStorage.setItem("ahnafWebsiteRatings", JSON.stringify(ratings));
      ratingFeedback.textContent = "Thank you for your rating!";
    } catch (error) { ratingFeedback.textContent = "Thanks for rating! This browser could not save it."; }
    ratingSubmit.disabled = true;
  });
  const aboutWebsiteModal = createModal(document.getElementById("aboutWebsiteModal"));
  document.getElementById("aboutWebsiteButton").addEventListener("click", (event) => aboutWebsiteModal.open(event.currentTarget));

  /* ---------- 7. Cursor glow (desktop with a mouse only) ---------- */
  const fx = document.getElementById("cursorFx");
  const mouseOnly = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (fx && mouseOnly.matches) {
    const glowMain = fx.querySelector(".cursor-glow-main");
    const glowCore = fx.querySelector(".cursor-glow-core");
    // Things that make the glow stronger when the mouse is over them
    const HOT = "a, button, [role='button'], .btn, .nav-link, .about-card, .edu-item, .edu-hero, .social-card, .glass";

    let tx = 0, ty = 0;   // mouse position
    let mx = 0, my = 0;   // big glow position (follows slowly = soft trail)
    let cx = 0, cy = 0;   // small bright core (follows faster)
    let rafId = 0;
    let placed = false;

    function frame() {
      const slow = reduceMotion.matches ? 1 : 0.08;     // lower number = longer trail
      const fast = reduceMotion.matches ? 1 : 0.22;
      mx += (tx - mx) * slow;  my += (ty - my) * slow;
      cx += (tx - cx) * fast;  cy += (ty - cy) * fast;
      glowMain.style.transform = "translate3d(" + mx.toFixed(1) + "px," + my.toFixed(1) + "px,0)";
      glowCore.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";

      // Stop the animation loop once the glow has caught up (saves CPU/GPU)
      const settled = Math.abs(tx - mx) < 0.2 && Math.abs(ty - my) < 0.2;
      rafId = settled ? 0 : requestAnimationFrame(frame);
    }

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;            // ignore touch and pen
      tx = e.clientX;  ty = e.clientY;
      if (!placed) { mx = cx = tx; my = cy = ty; placed = true; }   // first move: appear under the cursor
      fx.classList.add("is-on");                        // fade in
      if (!rafId) rafId = requestAnimationFrame(frame);
    }, { passive: true });

    document.addEventListener("mouseover", (e) => {
      fx.classList.toggle("is-hot", !!e.target.closest(HOT));
    });

    // Mouse left the window: fade out
    document.addEventListener("mouseout", (e) => {
      if (!e.relatedTarget) fx.classList.remove("is-on", "is-hot");
    });
  }
});
