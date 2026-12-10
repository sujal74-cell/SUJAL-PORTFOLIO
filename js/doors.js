/* ============================================================
   doors.js — interactive 3D doors
   Cursor-reactive tilt + light, click-to-open hinge animation,
   then a cinematic hand-off scroll into the target section.
   ============================================================ */
(function () {
  "use strict";

  const doors = Array.from(document.querySelectorAll(".door"));
  if (!doors.length) return;

  const row = document.querySelector(".doors__row");
  const head = document.querySelector(".doors__head");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = window.matchMedia("(hover: none), (max-width: 900px)").matches;
  const scrollToTarget =
    (window.__sujal && window.__sujal.scrollToTarget) ||
    function (hash) {
      const el = document.querySelector(hash);
      if (!el) return false;
      window.scrollTo({ top: el.offsetTop - 70, behavior: "smooth" });
      return true;
    };

  let busy = false;

  /* ---------- 1. CURSOR TRACKING (light + tilt) ---------- */
  doors.forEach((door) => {
    const wrap = door.querySelector(".door__wrap");

    door.addEventListener(
      "pointermove",
      (e) => {
        if (isTouch || reduced || busy) return;
        const r = door.getBoundingClientRect();
        const mx = ((e.clientX - r.left) / r.width) * 2 - 1; // -1 .. 1
        const my = ((e.clientY - r.top) / r.height) * 2 - 1;
        door.style.setProperty("--mx", mx.toFixed(3));
        door.style.setProperty("--my", my.toFixed(3));
      },
      { passive: true }
    );

    door.addEventListener("pointerleave", () => {
      if (busy) return;
      door.style.setProperty("--mx", 0);
      door.style.setProperty("--my", 0);
      if (wrap) wrap.style.removeProperty("will-change");
    });

    // keyboard: Enter / Space via the trigger button (native), plus the leaf itself
    door.querySelector(".door__leaf").addEventListener("click", () => openDoor(door));
  });

  /* ---------- 2. OPEN / NAVIGATE ---------- */
  function resetAll() {
    doors.forEach((d) => d.classList.remove("is-open"));
    row && row.classList.remove("is-processing");
    const walls = document.querySelector(".doors");
    walls && walls.classList.remove("is-entering");
    busy = false;
  }

  function openDoor(door) {
    if (busy) return;
    if (door.classList.contains("is-open")) {
      const hash = door.dataset.doorTarget;
      scrollToTarget(hash);
      return;
    }
    busy = true;
    row && row.classList.add("is-processing");
    const walls = document.querySelector(".doors");
    walls && walls.classList.add("is-entering");

    door.classList.add("is-open");
    door.style.setProperty("--mx", 0);
    door.style.setProperty("--my", 0);

    // small hinge "thud" on the page for tactility
    if (navigator.vibrate) navigator.vibrate(12);

    const target = door.dataset.doorTarget;
    const delay = reduced ? 120 : 1150; // let the door swing, then travel

    setTimeout(() => {
      if (target) scrollToTarget(target);
    }, delay);

    // after arriving, quietly close the door behind us
    setTimeout(
      () => {
        resetAll();
      },
      delay + (reduced ? 400 : 1400)
    );
  }

  doors.forEach((door) => {
    const trigger = door.querySelector(".door__trigger");
    trigger &&
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        openDoor(door);
      });
  });

  /* ---------- 3. ESCAPE / CLICK-AWAY to close ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !busy) {
      const open = document.querySelector(".door.is-open");
      if (open) resetAll();
    }
  });

  /* ---------- 4. HEADING REVEAL HOOK ---------- */
  if (head) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            head.classList.add("is-in");
            io.unobserve(head);
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(head);
  }

  /* ---------- 5. SUBTLE IDLE LIGHT SWEEP ---------- */
  // Slowly drifts a highlight across the doors when the section is in view
  // so the wall never looks static — disabled for reduced motion.
  if (!reduced) {
    const sec = document.querySelector(".doors");
    if (sec) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) {
              sec.classList.add("is-live");
              io.unobserve(sec);
            }
          });
        },
        { threshold: 0.15 }
      );
      io.observe(sec);
    }
  }

  /* ---------- 6. FLOOR LIGHT ELEMENT ---------- */
  const doorsSection = document.querySelector(".doors");
  if (doorsSection && !doorsSection.querySelector(".doors__floor")) {
    const floor = document.createElement("div");
    floor.className = "doors__floor";
    floor.setAttribute("aria-hidden", "true");
    doorsSection.appendChild(floor);
  }

  /* ---------- 7. REDUCED MOTION: keep it obvious ---------- */
  if (reduced) {
    doors.forEach((d) => d.classList.add("no-tilt"));
  }
})();
