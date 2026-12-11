/* ============================================================
   github.js — "Building in public" strip
   Pulls pre-shaped data from /api/github (a cached serverless proxy,
   so the GitHub token never reaches the browser and we stay well
   under the rate limit). Degrades gracefully to a link out.
   ============================================================ */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);

  const body = $("#ghBody");
  if (!body) return;

  const els = {
    skeleton: $("#ghSkeleton"),
    content: $("#ghContent"),
    fallback: $("#ghFallback"),
    status: $("#ghStatus"),
    statusText: $("#ghStatusText"),
    avatar: $("#ghAvatar"),
    avatarLink: $("#ghAvatarLink"),
    handle: $("#ghHandle"),
    profileBtn: $("#ghProfileBtn"),
    repos: $("#ghRepos"),
    stars: $("#ghStars"),
    followers: $("#ghFollowers"),
    repoCount: $("#ghRepos"),
    langs: $("#ghLangs"),
    updated: $("#ghUpdated"),
    list: $("#ghRepos-list"),
  };

  // GitHub's language colours, with a tasteful fallback for anything unknown.
  const LANG_COLORS = {
    JavaScript: "#f1e05a",
    TypeScript: "#3178c6",
    HTML: "#e34c26",
    CSS: "#563d7c",
    Python: "#3572A5",
    Java: "#b07219",
    "C++": "#f34b7d",
    C: "#555555",
    "C#": "#178600",
    PHP: "#4F5D95",
    Ruby: "#701516",
    Go: "#00ADD8",
    Rust: "#dea584",
    Shell: "#89e051",
    Vue: "#41b883",
    Svelte: "#ff3e00",
  };

  const colorFor = (name) => LANG_COLORS[name] || "var(--gold)";

  function setStatus(text, state) {
    if (els.statusText) els.statusText.textContent = text;
    if (!els.status) return;
    els.status.classList.remove("is-loading", "is-error");
    if (state) els.status.classList.add(state);
  }

  function timeAgo(iso) {
    if (!iso) return "recently";
    const diff = Date.now() - new Date(iso).getTime();
    if (diff < 0) return "just now";
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return mins + (mins === 1 ? " minute ago" : " minutes ago");
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + (hrs === 1 ? " hour ago" : " hours ago");
    const days = Math.floor(hrs / 24);
    if (days < 7) return days + (days === 1 ? " day ago" : " days ago");
    const weeks = Math.floor(days / 7);
    if (weeks < 5) return weeks + (weeks === 1 ? " week ago" : " weeks ago");
    const months = Math.floor(days / 30);
    if (months < 12) return months + (months === 1 ? " month ago" : " months ago");
    const years = Math.floor(days / 365);
    return years + (years === 1 ? " year ago" : " years ago");
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  function showFallback(reason) {
    if (els.skeleton) els.skeleton.hidden = true;
    if (els.content) els.content.hidden = true;
    if (els.fallback) els.fallback.hidden = false;
    setStatus(reason || "Live data unavailable", "is-error");
  }

  function render(data) {
    const p = data.profile || {};
    const repos = data.repos || [];

    if (els.skeleton) els.skeleton.hidden = true;
    if (els.content) els.content.hidden = false;

    // profile
    if (els.avatar && p.avatar) {
      els.avatar.alt = (p.name || p.login || "GitHub") + " on GitHub";
      // reveal only once it decodes; the initials underneath cover a blocked
      // avatar host or a slow network
      els.avatar.addEventListener("load", () => els.avatar.classList.add("is-loaded"), { once: true });
      els.avatar.addEventListener("error", () => els.avatar.classList.remove("is-loaded"), { once: true });
      els.avatar.src = p.avatar;
    }
    if (els.avatarLink && p.url) els.avatarLink.href = p.url;
    if (els.handle) {
      els.handle.textContent = "@" + (p.login || "sujal74-cell");
      els.handle.href = p.url || "#";
    }
    if (els.profileBtn && p.url) els.profileBtn.href = p.url;
    if (els.repoCount) els.repoCount.textContent = p.publicRepos ?? "—";
    if (els.stars) els.stars.textContent = data.totalStars ?? "—";
    if (els.followers) els.followers.textContent = p.followers ?? "—";

    // repos
    if (els.list) {
      if (!repos.length) {
        els.list.innerHTML =
          '<p class="gh__repo-desc" style="padding:1.1rem;background:var(--charcoal-2)">No public repositories yet.</p>';
      } else {
        const freshCut = Date.now() - 1000 * 60 * 60 * 24 * 21; // 3 weeks
        els.list.innerHTML = repos
          .map((r) => {
            const lang = r.language
              ? `<span><i class="gh__lang-dot" style="--lang:${colorFor(r.language)}"></i>${esc(r.language)}</span>`
              : "";
            const stars = r.stars > 0
              ? `<span class="gh__repo-star">★ ${r.stars}</span>`
              : "";
            const forks = r.forks > 0 ? `<span>⑂ ${r.forks}</span>` : "";
            const topics = (r.topics || [])
              .slice(0, 3)
              .map((t) => `<span class="gh__repo-tag">${esc(t)}</span>`)
              .join("");
            const isFresh = r.pushedAt && new Date(r.pushedAt).getTime() > freshCut;

            return `
              <a class="gh__repo${isFresh ? " is-fresh" : ""}" href="${esc(r.url)}"
                 target="_blank" rel="noopener noreferrer">
                <span class="gh__repo-top">
                  <span class="gh__repo-name">${esc(r.name)}</span>
                  <span class="gh__repo-arrow" aria-hidden="true">↗</span>
                </span>
                <span class="gh__repo-desc">${esc(r.description || "No description yet.")}</span>
                ${topics ? `<span class="gh__repo-tags">${topics}</span>` : ""}
                <span class="gh__repo-meta">
                  ${lang}${stars}${forks}
                  <span title="${esc(r.pushedAt)}">updated ${timeAgo(r.pushedAt)}</span>
                </span>
              </a>`;
          })
          .join("");
      }
    }

    // languages
    if (els.langs) {
      const langs = data.languages || [];
      els.langs.innerHTML = langs
        .map(
          (l) =>
            `<span class="gh__lang"><i class="gh__lang-dot" style="--lang:${colorFor(l.name)}"></i>${esc(l.name)} <b>${l.count}</b></span>`
        )
        .join("");
    }

    // footer timestamp
    if (els.updated) {
      els.updated.textContent = "Live from GitHub · updated " + timeAgo(data.generatedAt);
    }

    setStatus("Live from GitHub", null);

    // staggered reveal
    if (window.gsap && window.ScrollTrigger && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.from(".gh__repo", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.06,
        ease: "power3.out",
        scrollTrigger: { trigger: ".gh__repos", start: "top 92%", once: true },
      });
    }
  }

  async function load() {
    setStatus("Fetching live data…", "is-loading");
    try {
      const res = await fetch("/api/github", { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("HTTP " + res.status + " from /api/github");
      const data = await res.json();
      render(data);
    } catch (err) {
      // Static hosting without the function, offline, or rate-limited.
      showFallback("Live data unavailable");
      if (window.console && console.info) {
        console.info("[github] falling back:", err.message);
      }
    }
  }

  // Wait until the strip is near the viewport so we don't spend the
  // request on someone who never scrolls this far.
  if ("IntersectionObserver" in window) {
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
    io.observe(body);
  } else {
    load();
  }
})();
