/* ============================================================
   contributions.js — the year-long contribution calendar
   Reads the pre-parsed calendar from /api/contributions and paints
   GitHub's graph in the site's own palette. Optional by design:
   if the endpoint fails, the panel stays hidden and the repos
   strip above it is unaffected.
   ============================================================ */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);

  const panel = $("#contributions");
  if (!panel) return;

  const els = {
    grid: $("#contribGrid"),
    months: $("#contribMonths"),
    figures: $("#contribFigures"),
    note: $("#contribNote"),
    scroll: $("#contribScroll"),
  };

  const MONTH_LONG = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  /** "December 7th" — used for the tooltip and the screen-reader label. */
  function longDate(iso) {
    const d = new Date(iso + "T00:00:00Z");
    const day = d.getUTCDate();
    const suffix = day % 10 === 1 && day !== 11 ? "st"
      : day % 10 === 2 && day !== 12 ? "nd"
      : day % 10 === 3 && day !== 13 ? "rd" : "th";
    return MONTH_LONG[d.getUTCMonth()] + " " + day + suffix;
  }

  function plural(n, word) {
    return n.toLocaleString() + " " + word + (n === 1 ? "" : "s");
  }

  function renderMonths(months) {
    if (!els.months) return;
    els.months.innerHTML = months.map((m) => `<span>${esc(m.label)}</span>`).join("");
  }

  /**
   * Size the cells to the space available, GitHub-style: as large as fits
   * without overflowing, capped so the card doesn't turn into a heatmap
   * wall on ultra-wide screens. Fewer than 53 columns of 10px means the
   * card scrolls horizontally instead.
   */
  function sizeGrid() {
    if (!els.scroll || !els.grid) return;
    const pad = els.scroll.clientWidth;
    if (!pad) return;
    const cols = 53;
    const gutter = 26 + 3; // weekday label column + its gap, in px
    const avail = pad - gutter;
    const cell = Math.max(7, Math.min(18, Math.floor(avail / cols) - 3));
    const gap = cell >= 12 ? 3 : cell >= 9 ? 2 : 2;
    // Set the sizes on the shared ancestor: --cell must reach BOTH the day
    // grid and the weekday label column, and custom properties don't
    // inherit sideways between siblings.
    const host = els.grid.closest(".contrib__inner") || els.grid;
    host.style.setProperty("--cell", cell + "px");
    host.style.setProperty("--gap", gap + "px");
    const root = document.documentElement;
    // the months header must use the same step so labels stay aligned
    if (els.months) {
      els.months.style.setProperty("--gap", gap + "px");
      [...els.months.children].forEach((span, i) => {
        const span_ = (document.__contribMonths || [])[i];
        if (span_) span.style.width = span_.span * (cell + gap) + "px";
      });
    }
    root.style.setProperty("--contrib-cell", cell + "px");
  }

  function renderGrid(data) {
    if (!els.grid) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    let html = "";

    data.weeks.forEach((week) => {
      week.forEach((day) => {
        if (!day) {
          html += '<i class="contrib__day is-empty"></i>';
          return;
        }
        const classes = ["contrib__day"];
        if (day.d === todayIso) classes.push("is-today");
        const label = day.c
          ? `${plural(day.c, "contribution")} on ${longDate(day.d)}`
          : `No contributions on ${longDate(day.d)}`;
        html += `<i class="${classes.join(" ")}" data-l="${day.l}" data-date="${esc(day.d)}" data-count="${day.c}" title="${esc(label)}"></i>`;
      });
    });

    els.grid.innerHTML = html;
  }

  function renderFigures(data) {
    if (!els.figures) return;
    const bits = [
      `<span class="contrib__figure"><b>${data.total.toLocaleString()}</b>contributions this year</span>`,
      `<span class="contrib__figure"><b>${data.currentStreak}</b>day streak</span>`,
      `<span class="contrib__figure"><b>${data.longestStreak}</b>longest</span>`,
    ];
    els.figures.innerHTML = bits.join("");
  }

  function renderNote(data) {
    if (!els.note) return;
    const active = data.activeDays;
    let txt = plural(data.total, "contribution") + " across " + plural(active, "active day");
    if (data.best && data.best.count > 0) {
      txt += " · best day " + longDate(data.best.date) + " (" + data.best.count + ")";
    }
    els.note.textContent = txt;
  }

  /** Accessible one-line summary of the whole graph. */
  function describe(data) {
    if (!els.scroll) return;
    els.scroll.setAttribute(
      "aria-label",
      `${plural(data.total, "contribution")} over the last year, ` +
        `${plural(data.activeDays, "active day")}, ` +
        `current streak ${plural(data.currentStreak, "day")}. ` +
        `Scroll horizontally to see every week.`
    );
  }

  /** Mobile: open on the most recent weeks, which is what people care about. */
  function scrollToEnd() {
    if (!els.scroll) return;
    const overflowing = els.scroll.scrollWidth > els.scroll.clientWidth + 4;
    if (!overflowing) return;
    if (window.matchMedia("(max-width: 760px)").matches) {
      els.scroll.scrollLeft = els.scroll.scrollWidth;
    }
  }

  /** Subtle pop on the newest nonzero day, so a fresh commit is noticeable. */
  function pulseLatest(data) {
    if (!els.grid) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const days = els.grid.querySelectorAll(".contrib__day[data-count]");
    for (let i = days.length - 1; i >= 0; i--) {
      if (Number(days[i].dataset.count) > 0) {
        days[i].classList.add("is-hot");
        break;
      }
    }
  }

  function render(data) {
    if (!data || !Array.isArray(data.weeks) || !data.weeks.length) return;
    document.__contribMonths = data.months || [];
    renderMonths(data.months || []);
    renderGrid(data);
    renderFigures(data);
    renderNote(data);
    describe(data);
    panel.hidden = false;
    sizeGrid();
    scrollToEnd();
    pulseLatest(data);

    if (window.gsap && window.ScrollTrigger && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.from(panel.querySelectorAll(".contrib__card"), {
        y: 24,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: { trigger: panel, start: "top 92%", once: true },
      });
    }
  }

  function hide() {
    panel.hidden = true;
  }

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    if (panel.hidden) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      sizeGrid();
      scrollToEnd();
    }, 160);
  });

  let started = false;

  async function load() {
    if (started) return;
    started = true;
    try {
      const res = await fetch("/api/contributions", { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      render(await res.json());
    } catch (err) {
      // Deliberately silent: the calendar is a bonus, not the main event.
      hide();
      if (window.console && console.info) {
        console.info("[contributions] panel omitted:", err.message);
      }
    }
  }

  // Watch the sibling GitHub strip, NOT `panel` itself: the panel starts
  // [hidden], so it has no box and an observer on it would never fire —
  // leaving it permanently invisible. #github is always laid out.
  const trigger = $("#github") || panel.parentElement;

  if ("IntersectionObserver" in window && trigger) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          io.disconnect();
          load();
        });
      },
      { rootMargin: "300px" }
    );
    io.observe(trigger);
  } else {
    load();
  }
})();
