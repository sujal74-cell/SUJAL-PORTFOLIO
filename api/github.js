/**
 * GET /api/github
 *
 * Cached proxy for the public GitHub data shown in the "Building in public" strip.
 *
 * Why a function instead of calling api.github.com from the browser:
 *   - unauthenticated GitHub API calls are limited to 60/hour per IP, which a
 *     shared link easily burns through;
 *   - an optional GITHUB_TOKEN (set in Vercel env vars) lifts that to 5,000/hour;
 *   - the CDN caches the response, so a hundred visitors cost one upstream call.
 *
 * The token is never exposed to the client — this is the whole point of the
 * proxy. If no token is configured the function still works unauthenticated,
 * just with the lower ceiling (mitigated by caching).
 */

const USER = "sujal74-cell";
const CACHE_SECONDS = 1800; // CDN cache: 30 min, serve stale for a day while revalidating
const MEMORY_MS = 5 * 60 * 1000; // per-instance memo: 5 min

// Module scope survives warm invocations, so burst traffic skips the upstream call.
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

async function gh(path) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const res = await fetch(`https://api.github.com${path}`, {
    headers: Object.assign(
      {
        Accept: "application/vnd.github+json",
        "User-Agent": "sujal-portfolio",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      token ? { Authorization: `Bearer ${token}` } : {}
    ),
  });

  if (!res.ok) {
    const err = new Error(`GitHub ${res.status} for ${path}`);
    err.status = res.status;
    err.rateLimit = res.headers.get("x-ratelimit-remaining");
    throw err;
  }
  return res.json();
}

function shape(user, repos) {
  // newest activity first, forks excluded — this is a "what I've been building" strip
  const owned = repos
    .filter((r) => !r.fork && !r.archived)
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));

  const top = owned.slice(0, 5).map((r) => ({
    name: r.name,
    description: r.description || null,
    url: r.html_url,
    language: r.language || null,
    stars: r.stargazers_count || 0,
    forks: r.forks_count || 0,
    pushedAt: r.pushed_at,
    homepage: r.homepage || null,
    topics: Array.isArray(r.topics) ? r.topics.slice(0, 4) : [],
  }));

  // language spread across everything owned, by repo count
  const counts = new Map();
  owned.forEach((r) => {
    if (!r.language) return;
    counts.set(r.language, (counts.get(r.language) || 0) + 1);
  });
  const languages = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }))
    .slice(0, 6);

  return {
    profile: {
      login: user.login,
      name: user.name || user.login,
      url: user.html_url,
      avatar: user.avatar_url,
      bio: user.bio || null,
      publicRepos: user.public_repos,
      followers: user.followers,
      following: user.following,
      createdAt: user.created_at,
    },
    repos: top,
    languages,
    totalStars: owned.reduce((n, r) => n + (r.stargazers_count || 0), 0),
    lastPush: top.length ? top[0].pushedAt : null,
    generatedAt: new Date().toISOString(),
  };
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

  const fresh = Date.now() - memo.at < MEMORY_MS;

  if (fresh && memo.payload) {
    res.status(200).setHeader("X-Cache", "HIT-MEMORY");
    Object.entries(headers()).forEach(([k, v]) => res.setHeader(k, v));
    res.end(JSON.stringify(memo.payload));
    return;
  }

  try {
    const [user, repos] = await Promise.all([
      gh(`/users/${USER}`),
      gh(`/users/${USER}/repos?per_page=100&sort=pushed`),
    ]);

    const payload = shape(user, repos);
    memo = { at: Date.now(), payload };

    res.status(200);
    Object.entries(headers({ "X-Cache": "MISS" })).forEach(([k, v]) => res.setHeader(k, v));
    res.end(JSON.stringify(payload));
  } catch (err) {
    // Serve stale rather than nothing if we have it.
    if (memo.payload) {
      res.status(200);
      Object.entries(headers({ "X-Cache": "STALE" })).forEach(([k, v]) => res.setHeader(k, v));
      res.end(JSON.stringify(memo.payload));
      return;
    }

    const status = err.status === 404 ? 404 : 503;
    res.status(status);
    Object.entries(
      headers({
        "Cache-Control": "no-store",
        "X-Cache": "ERROR",
      })
    ).forEach(([k, v]) => res.setHeader(k, v));
    res.end(
      JSON.stringify({
        error: "GitHub data unavailable",
        detail: String(err.message || err),
      })
    );
  }
};
