/**
 * GET /api/contributions
 *
 * The contribution calendar, parsed from GitHub's public profile HTML.
 *
 * Why scrape instead of using the API:
 *   - the contribution calendar is NOT in the REST API at all;
 *   - the GraphQL API exposes it via `contributionsCollection`, but that needs
 *     a token with the `read:user` scope, and this site must work with no
 *     token configured;
 *   - https://github.com/users/<login>/contributions is public, unauthenticated,
 *     and contains the exact same numbers GitHub renders in the profile graph.
 *
 * Robustness: GitHub can and does change this markup. The client treats this
 * endpoint as optional — if it 503s, the strip simply omits the calendar and
 * keeps its repos, so a markup change degrades one panel instead of breaking
 * the section.
 *
 * "Live tracking" is a consequence of caching, not of a cron job: the CDN
 * revalidates every 30 minutes and serves stale for a day, so a new commit
 * shows up on the next visit after the window rolls over, with no deploy.
 */

const USER = "sujal74-cell";
const SOURCE = `https://github.com/users/${USER}/contributions`;
const CACHE_SECONDS = 1800;
const MEMORY_MS = 10 * 60 * 1000;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

let memo = { at: 0, payload: null };

function headers(extra) {
  return Object.assign(
    {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=86400`,
      "X-Content-Type-Options": "nosniff",
    },
    extra || {}
  );
}

/** "42 contributions on December 7th" → 42 */
function countFromTip(tip) {
  const m = /^([\d,]+)\s+contribution/i.exec(tip || "");
  return m ? Number(m[1].replace(/,/g, "")) : 0;
}

function parseCalendar(html) {
  const tips = new Map();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g)) {
    tips.set(m[1], m[2].replace(/<[^>]*>/g, "").trim());
  }

  const days = [];
  for (const tag of html.matchAll(/<td\b[^>]*\bdata-date="[^"]*"[^>]*>/g)) {
    const s = tag[0];
    const date = (/\bdata-date="([^"]+)"/.exec(s) || [])[1];
    const level = (/\bdata-level="([^"]+)"/.exec(s) || [])[1];
    const id = (/\bid="([^"]+)"/.exec(s) || [])[1];
    if (!date) continue;
    const tip = tips.get(id) || "";
    days.push({ d: date, c: countFromTip(tip), l: Number(level) || 0, k: tip ? 1 : 0 });
  }
  if (!days.length) return null;

  days.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));

  const total = days.reduce((n, x) => n + x.c, 0);
  const activeDays = days.filter((x) => x.c > 0).length;

  let longest = 0;
  let run = 0;
  days.forEach((x) => {
    run = x.c > 0 ? run + 1 : 0;
    if (run > longest) longest = run;
  });

  // current streak, counted back from today. An empty "today" is just a young
  // day, so start at yesterday rather than reporting a broken streak.
  const todayIso = new Date().toISOString().slice(0, 10);
  let idx = days.length - 1;
  while (idx >= 0 && days[idx].d > todayIso) idx--;
  if (idx >= 0 && days[idx].d === todayIso && days[idx].c === 0) idx--;
  let current = 0;
  while (idx >= 0 && days[idx].c > 0) {
    current++;
    idx--;
  }

  const best = days.reduce((a, b) => (b.c > a.c ? b : a), days[0]);

  // Sunday-aligned week columns, null where a day falls outside the window
  const weeks = [];
  let week = null;
  days.forEach((x) => {
    const wd = new Date(x.d + "T00:00:00Z").getUTCDay();
    if (!week || wd === 0) {
      week = { days: new Array(7).fill(null) };
      weeks.push(week);
    }
    week.days[wd] = { d: x.d, c: x.c, l: x.l };
  });

  // month labels with a column span, so the header lines up with the columns
  const marks = [];
  weeks.forEach((w, i) => {
    const first = w.days.find(Boolean);
    if (!first) return;
    const m = Number(first.d.slice(5, 7)) - 1;
    if (!marks.length || marks[marks.length - 1].m !== m) marks.push({ m, week: i });
  });
  const months = marks.map((mk, i) => ({
    label: MONTHS[mk.m],
    span: (i + 1 < marks.length ? marks[i + 1].week : weeks.length) - mk.week,
  }));

  return {
    total,
    activeDays,
    currentStreak: current,
    longestStreak: longest,
    best: { date: best.d, count: best.c },
    from: days[0].d,
    to: days[days.length - 1].d,
    weeks: weeks.map((w) => w.days),
    months,
    partial: days.some((x) => !x.k),
  };
}

async function fetchHtml() {
  const res = await fetch(SOURCE, {
    headers: {
      // a browser UA is not spoofing here — this is the public profile page,
      // and it keeps the response identical to what any visitor would see
      "User-Agent": "Mozilla/5.0 (compatible; sujal-portfolio/1.0)",
      Accept: "text/html",
    },
  });
  if (!res.ok) {
    const err = new Error(`GitHub ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.text();
}

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.status(204).setHeader("Allow", "GET, OPTIONS").end();
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.status(405).setHeader("Allow", "GET, OPTIONS");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  if (Date.now() - memo.at < MEMORY_MS && memo.payload) {
    Object.entries(headers({ "X-Cache": "HIT-MEMORY" })).forEach(([k, v]) => res.setHeader(k, v));
    res.status(200).end(JSON.stringify(memo.payload));
    return;
  }

  try {
    const html = await fetchHtml();
    const cal = parseCalendar(html);
    if (!cal) {
      const err = new Error("Contribution calendar markup not recognised");
      err.status = 502;
      throw err;
    }

    const payload = Object.assign({}, cal, {
      login: USER,
      source: SOURCE,
      generatedAt: new Date().toISOString(),
    });
    memo = { at: Date.now(), payload };

    Object.entries(headers({ "X-Cache": "MISS" })).forEach(([k, v]) => res.setHeader(k, v));
    res.status(200).end(JSON.stringify(payload));
  } catch (err) {
    if (memo.payload) {
      Object.entries(headers({ "X-Cache": "STALE" })).forEach(([k, v]) => res.setHeader(k, v));
      res.status(200).end(JSON.stringify(memo.payload));
      return;
    }
    Object.entries(headers({ "Cache-Control": "no-store", "X-Cache": "ERROR" })).forEach(([k, v]) =>
      res.setHeader(k, v)
    );
    res.status(503).end(
      JSON.stringify({ error: "Contribution data unavailable", detail: String(err.message || err) })
    );
  }
};
