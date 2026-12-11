/* ============================================================
   main.js — Sujal Shah portfolio
   Core interactions. GSAP optional (graceful fallbacks included).
   ============================================================ */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = window.matchMedia("(hover: none), (max-width: 900px)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";

  document.documentElement.classList.add("js-ready");
  document.body.classList.remove("no-js");

  if (hasGSAP && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.ScrollToPlugin) gsap.registerPlugin(ScrollToPlugin);
  }

  /* ---------------------------------------------------------
     0. SMOOTH SCROLL (native smooth + optional ScrollTo)
  --------------------------------------------------------- */
  const SCROLL_OFFSET = 76;

  function scrollToTarget(hash) {
    const el = hash === "#home" || hash === "#top" ? document.body : $(hash);
    if (!el) return false;

    const y =
      hash === "#home"
        ? 0
        : el.getBoundingClientRect().top + window.pageYOffset - SCROLL_OFFSET;

    if (hasGSAP && window.ScrollToPlugin && !reduced) {
      gsap.to(window, {
        duration: 1.15,
        scrollTo: { y: y, autoKill: true },
        ease: "power2.inOut",
      });
    } else {
      window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
    }
    return true;
  }

  /* ---------------------------------------------------------
     1. PRELOADER
  --------------------------------------------------------- */
  (function preloader() {
    const el = $("#preloader");
    const fill = $("#preloaderFill");
    const count = $("#preloaderCount");
    if (!el) {
      document.body.classList.remove("is-loading");
      return;
    }

    let p = 0;
    const start = performance.now();

    function tick(now) {
      const t = Math.min((now - start) / 1500, 1);
      const eased = 1 - Math.pow(1 - t, 2.2);
      p = Math.round(eased * 100);
      if (count) count.textContent = String(p).padStart(2, "0");
      if (fill) fill.style.width = p + "%";
      if (t < 1) requestAnimationFrame(tick);
      else finish();
    }

    function finish() {
      el.classList.add("is-done");
      document.body.classList.remove("is-loading");
      introAnimations();
      if (location.hash) {
        setTimeout(() => scrollToTarget(location.hash), 240);
      }
    }

    setTimeout(() => requestAnimationFrame(tick), 220);
  })();

  /* ---------------------------------------------------------
     2. HERO ENTRANCE
  --------------------------------------------------------- */
  function introAnimations() {
    const lines = $$(".hero__title .line__i");
    const ups = $$(".hero .reveal-up");
    const portrait = $("#portrait");

    if (reduced) {
      [...lines, ...ups].forEach((n) => (n.style.opacity = 1));
      return;
    }

    if (hasGSAP) {
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.from(".hero__eyebrow", { y: 18, opacity: 0, duration: 0.9 }, 0)
        .to(lines, { y: "0%", duration: 1.25, stagger: 0.09 }, 0.06)
        .from(".notebook", { y: 26, opacity: 0, rotate: -5, duration: 1, ease: "back.out(1.5)" }, 0.62)
        .to(ups, { y: 0, opacity: 1, duration: 0.95, stagger: 0.085 }, 0.42)
        .from(
          portrait,
          { y: 54, opacity: 0, scale: 0.965, duration: 1.5, ease: "power3.out" },
          0.35
        )
        .from(".portrait__caption", { y: 14, opacity: 0, duration: 0.7 }, 1.15)
        .from(".hero__foot, .hero__side-note", { opacity: 0, duration: 0.9 }, 1.2);
    } else {
      lines.forEach((l) => (l.style.transform = "translateY(0)"));
      ups.forEach((n, i) => {
        n.style.transition = `opacity .8s ${0.15 + i * 0.08}s ease, transform .8s ${0.15 + i * 0.08}s cubic-bezier(.22,1,.36,1)`;
        n.style.opacity = 1;
        n.style.transform = "none";
      });
    }
  }

  /* ---------------------------------------------------------
     3. NOTEBOOK — rotating identities
  --------------------------------------------------------- */
  (function notebook() {
    const words = $$(".notebook__word");
    if (!words.length) return;
    let i = 0;

    const paint = () => {
      words.forEach((w, k) => {
        w.classList.toggle("is-active", k === i);
        w.classList.toggle("is-past", k < i);
        w.style.removeProperty("transform");
        w.style.removeProperty("opacity");
      });
    };

    paint();

    const next = () => {
      i = (i + 1) % words.length;
      paint();
    };

    let timer = setInterval(next, 2500);

    document.addEventListener("visibilitychange", () => {
      clearInterval(timer);
      if (!document.hidden) timer = setInterval(next, 2500);
    });
  })();

  /* ---------------------------------------------------------
     4. NAV — sticky state, dark/light, active link, mobile
  --------------------------------------------------------- */
  (function nav() {
    const navEl = $("#nav");
    const toggle = $("#navToggle");
    const links = $$(".nav__link");

    const onScroll = () => {
      const y = window.pageYOffset;
      navEl.classList.toggle("is-stuck", y > 40);

      // which theme is under the nav?
      const probe = 90;
      const sections = $$("[data-theme]");
      let theme = "light";
      sections.forEach((s) => {
        const r = s.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) theme = s.dataset.theme;
      });
      navEl.classList.toggle("is-dark", theme === "dark");

      const max = document.documentElement.scrollHeight - window.innerHeight;
      const prog = $("#scrollProgress");
      if (prog) prog.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    toggle &&
      toggle.addEventListener("click", () => {
        const open = navEl.classList.toggle("is-open");
        toggle.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        document.body.style.overflow = open ? "hidden" : "";
      });

    // smooth anchor navigation everywhere
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const hash = a.getAttribute("href");
      if (!hash || hash === "#") return;
      if (scrollToTarget(hash)) {
        e.preventDefault();
        history.replaceState(null, "", hash === "#home" ? " " : hash);
        if (navEl.classList.contains("is-open")) {
          navEl.classList.remove("is-open");
          toggle.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
          document.body.style.overflow = "";
        }
      }
    });

    // active section — any nav item whose target spans the viewport anchor
    const navTargets = links
      .map((l) => ({ link: l, hash: l.getAttribute("href") }))
      .filter((t) => t.hash && t.hash.startsWith("#") && document.querySelector(t.hash));

    const setActive = () => {
      const anchor = window.innerHeight * 0.38;
      let hit = null;
      navTargets.forEach((t) => {
        const el = document.querySelector(t.hash);
        const r = el.getBoundingClientRect();
        if (r.top <= anchor && r.bottom > anchor) hit = t.link;
      });
      links.forEach((l) => l.classList.toggle("is-active", l === hit));
    };

    setActive();
    window.addEventListener("scroll", setActive, { passive: true });
    window.addEventListener("resize", setActive);
  })();

  /* ---------------------------------------------------------
     5. SECTION REVEALS
  --------------------------------------------------------- */
  (function reveals() {
    if (reduced) {
      $$(".reveal-up").forEach((n) => {
        n.style.opacity = 1;
        n.style.transform = "none";
      });
      $$("[data-reveal-lines] .line__i").forEach((n) => (n.style.transform = "none"));
      return;
    }

    if (hasGSAP && window.ScrollTrigger) {
      // headline line reveals
      $$("[data-reveal-lines]").forEach((head) => {
        gsap.to($$(".line__i", head), {
          y: "0%",
          duration: 1.15,
          ease: "power4.out",
          stagger: 0.08,
          scrollTrigger: { trigger: head, start: "top 88%", once: true },
        });
      });

      const groups = [
        [".panel__lede", 0.1],
        [".wcard", 0.08],
        [".skill-list__item", 0.07],
        [".stat", 0.1],
        [".pcard", 0.1],
        [".contact__line", 0.06],
        [".mini-list li", 0.05],
        [".chips li", 0.02],
      ];

      groups.forEach(([sel, stagger]) => {
        const nodes = $$(sel);
        if (!nodes.length) return;
        const parent = nodes[0].parentElement;
        gsap.from(nodes, {
          y: 26,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: stagger,
          scrollTrigger: { trigger: parent, start: "top 86%", once: true },
        });
      });

      gsap.from(".feature", {
        y: 44,
        opacity: 0,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: { trigger: ".feature", start: "top 84%", once: true },
      });

      gsap.from(".college", {
        y: 30,
        opacity: 0,
        duration: 1,
        scrollTrigger: { trigger: ".college", start: "top 88%", once: true },
      });

      gsap.from(".panel__head .eyebrow", {
        x: -16,
        opacity: 0,
        duration: 0.8,
        scrollTrigger: { trigger: ".panel__head", start: "top 88%", once: true },
      });
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            en.target.style.transition = "opacity .9s ease, transform .9s cubic-bezier(.22,1,.36,1)";
            en.target.style.opacity = 1;
            en.target.style.transform = "none";
            io.unobserve(en.target);
          });
        },
        { threshold: 0.12 }
      );
      $$(".reveal-up").forEach((n) => io.observe(n));
      $$("[data-reveal-lines] .line__i").forEach((n) => {
        n.style.transform = "none";
      });
    }

    // threshold text
    const th = $$(".threshold__line span");
    if (th.length && hasGSAP && window.ScrollTrigger) {
      gsap.from(th, {
        yPercent: 105,
        opacity: 0,
        duration: 1.2,
        stagger: 0.1,
        ease: "power4.out",
        scrollTrigger: { trigger: ".threshold", start: "top 78%", once: true },
      });
    }
  })();

  /* ---------------------------------------------------------
     6. CURSOR + MAGNETIC BUTTONS
  --------------------------------------------------------- */
  (function cursor() {
    if (isTouch || reduced) return;
    const c = $("#cursor");
    if (!c) return;
    const dot = $(".cursor__dot", c);
    const ring = $(".cursor__ring", c);
    let mx = window.innerWidth / 2,
      my = window.innerHeight / 2;
    let rx = mx,
      ry = my;

    window.addEventListener(
      "mousemove",
      (e) => {
        mx = e.clientX;
        my = e.clientY;
        c.classList.add("is-on");
        dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
      },
      { passive: true }
    );

    (function loop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
      requestAnimationFrame(loop);
    })();

    const hoverables = "a, button, .door, .pcard, .wcard, .notebook, input, textarea";
    document.addEventListener("mouseover", (e) => {
      if (e.target.closest(hoverables)) c.classList.add("is-hover");
    });
    document.addEventListener("mouseout", (e) => {
      if (e.target.closest(hoverables)) c.classList.remove("is-hover");
    });
    document.addEventListener("mouseleave", () => c.classList.add("is-hide"));
    document.addEventListener("mouseenter", () => c.classList.remove("is-hide"));
  })();

  (function magnetic() {
    if (isTouch || reduced) return;
    $$(".magnetic").forEach((el) => {
      const strength = el.classList.contains("btn--lg") ? 0.24 : 0.3;
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * strength;
        const y = (e.clientY - r.top - r.height / 2) * strength;
        el.style.transform = `translate(${x}px, ${y}px)`;
        const s = el.querySelector("span");
        if (s) s.style.transform = `translate(${x * 0.22}px, ${y * 0.28}px)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transform = "";
        const s = el.querySelector("span");
        if (s) s.style.transform = "";
      });
    });
  })();

  /* ---------------------------------------------------------
     7. PORTRAIT PARALLAX
  --------------------------------------------------------- */
  (function parallax() {
    const portrait = $("#portrait");
    const img = $("#portraitImg");
    if (!portrait || reduced) return;

    if (!isTouch) {
      let tx = 0,
        ty = 0,
        cx = 0,
        cy = 0;
      window.addEventListener(
        "mousemove",
        (e) => {
          tx = (e.clientX / window.innerWidth - 0.5) * 14;
          ty = (e.clientY / window.innerHeight - 0.5) * 14;
        },
        { passive: true }
      );
      (function loop() {
        cx += (tx - cx) * 0.07;
        cy += (ty - cy) * 0.07;
        portrait.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
        if (img) img.style.transform = `scale(1.06) translate3d(${-cx * 0.35}px, ${-cy * 0.35}px, 0)`;
        requestAnimationFrame(loop);
      })();
    }

    if (hasGSAP && window.ScrollTrigger) {
      gsap.to(portrait, {
        yPercent: 12,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(".hero__arc", {
        rotate: 24,
        scale: 1.08,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });
    }
  })();

  /* ---------------------------------------------------------
     8. COUNTERS
  --------------------------------------------------------- */
  (function counters() {
    const nodes = $$(".counter");
    if (!nodes.length) return;

    const run = (el) => {
      const to = parseFloat(el.dataset.to || "0");
      const dec = parseInt(el.dataset.decimals || "0", 10);
      const dur = 1700;
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min((now - t0) / dur, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (to * eased).toFixed(dec);
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = to.toFixed(dec);
      };
      requestAnimationFrame(step);
    };

    if (reduced) {
      nodes.forEach((n) => (n.textContent = parseFloat(n.dataset.to).toFixed(parseInt(n.dataset.decimals || 0, 10))));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            run(en.target);
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    nodes.forEach((n) => io.observe(n));
  })();

  /* ---------------------------------------------------------
     9. TIMELINE — giant year, dots, progress
  --------------------------------------------------------- */
  (function timeline() {
    const milestones = $$(".milestone");
    const yearText = $(".year__text");
    const yearGhost = $(".year__ghost");
    const label = $("#timelineLabel");
    const bar = $("#yearProgress");
    if (!milestones.length || !yearText) return;

    milestones.forEach((m, i) => {
      if (i === 0) m.classList.add("is-in");
    });

    // dots reveal + active state
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          en.target.classList.toggle("is-in", en.isIntersecting || en.boundingClientRect.top < 0);
        });
      },
      { rootMargin: "-38% 0px -42% 0px", threshold: 0 }
    );
    milestones.forEach((m) => io.observe(m));

    let current = "";
    let yearTween = null;

    function setYear(year, lbl, instant) {
      if (label && lbl) label.textContent = lbl;
      if (year === current && !instant) return;
      current = year;

      const ghost = $(".year__ghost");

      // instant path: reduced motion, no GSAP, or the very first paint
      if (instant || reduced || !hasGSAP) {
        if (yearTween) yearTween.kill();
        yearTween = null;
        yearText.style.transform = "";
        yearText.style.opacity = "";
        yearText.textContent = year;
        if (ghost) ghost.textContent = year;
        return;
      }

      // Never drop an update: kill any roll in flight and roll the latest
      // year in immediately, so the big number always matches the chapter.
      if (yearTween) yearTween.kill();

      gsap.set(yearText, { yPercent: -55, opacity: 0 });
      yearText.textContent = year;
      if (ghost) ghost.textContent = year;
      yearTween = gsap.to(yearText, {
        yPercent: 0,
        opacity: 1,
        duration: 0.55,
        ease: "power3.out",
      });
    }

    if (hasGSAP && window.ScrollTrigger) {
      milestones.forEach((m) => {
        ScrollTrigger.create({
          trigger: m,
          start: "top 62%",
          end: "bottom 62%",
          onEnter: () => setYear(m.dataset.year, m.dataset.label),
          onEnterBack: () => setYear(m.dataset.year, m.dataset.label),
        });
      });

      ScrollTrigger.create({
        trigger: ".story__timeline",
        start: "top 70%",
        end: "bottom 70%",
        scrub: true,
        onUpdate: (self) => {
          if (bar) bar.style.width = (self.progress * 100).toFixed(1) + "%";
        },
      });

      // milestone content stagger
      if (!reduced) {
        milestones.forEach((m) => {
          gsap.from($$("h3, p, .milestone__date, .milestone__tags", m), {
            y: 22,
            opacity: 0,
            duration: 0.85,
            stagger: 0.07,
            ease: "power3.out",
            scrollTrigger: { trigger: m, start: "top 84%", once: true },
          });
        });
      }
    }

    // mobile shows the year inline, so keep it in sync with the active chapter
    if (window.matchMedia("(max-width: 900px)").matches) {
      const ioYear = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            yearText.textContent = en.target.dataset.year;
            if (label) label.textContent = en.target.dataset.label;
            if (yearGhost) yearGhost.textContent = en.target.dataset.year;
          });
        },
        { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
      );
      milestones.forEach((m) => ioYear.observe(m));
    }

    // initial year
    setYear(milestones[0].dataset.year, milestones[0].dataset.label, true);
    if (reduced || !hasGSAP) yearText.textContent = milestones[0].dataset.year;
  })();

  /* ---------------------------------------------------------
     10. GALLERY + LIGHTBOX
  --------------------------------------------------------- */
  (function gallery() {
    const items = $$(".gallery__item");
    const box = $("#lightbox");
    if (!items.length || !box) return;

    const img = $("#lightboxImg");
    const cap = $("#lightboxCaption");
    const count = $("#lightboxCount");
    const thumbs = $("#lightboxThumbs");
    const btnPrev = $("#lightboxPrev");
    const btnNext = $("#lightboxNext");
    const btnClose = $("#lightboxClose");

    let index = 0;
    let lastFocus = null;

    // build the thumbnail rail from the same source of truth
    const data = items.map((el) => {
      const i = el.querySelector("img");
      return {
        src: i.getAttribute("src"),
        alt: i.getAttribute("alt") || "",
        caption: el.querySelector(".gallery__caption").textContent.trim(),
      };
    });

    if (thumbs) {
      data.forEach((d, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "lightbox__thumb";
        b.setAttribute("aria-label", "View photo " + (i + 1));
        b.innerHTML = '<img src="' + d.src + '" alt="" loading="lazy" />';
        b.addEventListener("click", () => show(i));
        thumbs.appendChild(b);
      });
    }

    function show(i) {
      index = (i + data.length) % data.length;
      const d = data[index];
      box.classList.remove("is-ready");

      const paint = () => {
        img.src = d.src;
        img.alt = d.alt;
        if (cap) cap.textContent = d.caption;
        if (count) count.textContent = String(index + 1).padStart(2, "0") + " / " + String(data.length).padStart(2, "0");
        $$(".lightbox__thumb", box).forEach((t, k) => t.classList.toggle("is-active", k === index));
        box.classList.add("is-ready");
      };

      if (img.getAttribute("src")) {
        // brief cross-fade between frames
        img.style.opacity = "0";
        setTimeout(paint, 120);
      } else {
        paint();
      }
    }

    function open(i) {
      lastFocus = document.activeElement;
      box.classList.add("is-open");
      box.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      show(i);
      if (btnClose) btnClose.focus();
      if (hasGSAP && !reduced) {
        gsap.fromTo(
          ".lightbox__stage",
          { y: 26, scale: 0.985, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.6, ease: "power3.out" }
        );
      }
    }

    function close() {
      box.classList.remove("is-open", "is-ready");
      box.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    items.forEach((el) =>
      el.addEventListener("click", () => open(parseInt(el.dataset.index, 10) || 0))
    );

    btnPrev && btnPrev.addEventListener("click", () => show(index - 1));
    btnNext && btnNext.addEventListener("click", () => show(index + 1));
    btnClose && btnClose.addEventListener("click", close);
    $$("[data-lb-close]", box).forEach((el) => el.addEventListener("click", close));

    document.addEventListener("keydown", (e) => {
      if (!box.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        show(index + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        show(index - 1);
      } else if (e.key === "Tab") {
        // keep focus inside the dialog
        const focusables = $$("button", box).filter((b) => b.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // swipe on touch
    let sx = null;
    box.addEventListener("touchstart", (e) => {
      sx = e.changedTouches[0].clientX;
    }, { passive: true });
    box.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 55) show(index + (dx < 0 ? 1 : -1));
      sx = null;
    }, { passive: true });

    // subtle staggered reveal of the grid
    if (hasGSAP && window.ScrollTrigger && !reduced) {
      gsap.from(".gallery__item", {
        y: 30,
        opacity: 0,
        duration: 0.9,
        stagger: 0.06,
        ease: "power3.out",
        scrollTrigger: { trigger: ".gallery__grid", start: "top 88%", once: true },
      });
    }
  })();

  /* ---------------------------------------------------------
     10b. CONTACT MARQUEE
  --------------------------------------------------------- */
  (function contactMarquee() {
    const ct = $(".contact__marquee-track");
    if (ct && !reduced && hasGSAP) {
      gsap.to(ct, { xPercent: -50, duration: 26, ease: "none", repeat: -1 });
    }
  })();

  /* ---------------------------------------------------------
     11. CARD TILT (subtle, non-touch)
  --------------------------------------------------------- */
  (function tilt() {
    if (isTouch || reduced) return;
    $$(".pcard, .wcard").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(1100px) rotateY(${px * 4}deg) rotateX(${-py * 4}deg) translateY(-6px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  })();

  /* ---------------------------------------------------------
     12. CODE WINDOW — typing caret only, plus scroll parallax
  --------------------------------------------------------- */
  (function codeWindow() {
    const win = $("#codeWindow");
    if (!win) return;
    if (hasGSAP && window.ScrollTrigger && !reduced) {
      gsap.from(win, {
        y: 40,
        scale: 0.97,
        opacity: 0,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: { trigger: win, start: "top 86%", once: true },
      });
    }
  })();

  /* ---------------------------------------------------------
     13. MISC
  --------------------------------------------------------- */
  // refresh ScrollTrigger once fonts + images settle
  if (hasGSAP && window.ScrollTrigger) {
    window.addEventListener("load", () => ScrollTrigger.refresh());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
  }

  // expose a tiny helper for doors.js
  window.__sujal = { scrollToTarget, hasGSAP, reduced };
})();
