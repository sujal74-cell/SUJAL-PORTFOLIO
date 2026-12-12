# Sujal Shah — Portfolio

A cinematic, interactive personal portfolio for **Sujal Shah** — first-year Information
Technology student at Pimpri Chinchwad College of Engineering (PCCOE), Pune.

Live: **https://sujalshahport74.vercel.app**

## What's inside

| Section | Highlights |
| --- | --- |
| Hero | Warm cream editorial layout, oversized type, spiral notebook that cycles identities (IT Student → Web Developer → Programmer → Tech Enthusiast), parallax portrait, magnetic pill buttons |
| Doors | Four physical CSS 3D doors — Web Development (royal blue), Programming (purple), My Projects (emerald), My Story (burnt orange). Gilt nameplates, keyholes, hinges, cursor-reactive lighting, 108° hinge-opening animation, then a smooth hand-off scroll into the section |
| Web Development | HTML, Basic Web Development, Responsive Design, Website Development — animated visuals, no progress bars, no inflated claims |
| Programming | Python, Programming Fundamentals, Problem Solving with a live code-window visual |
| App Development / UI-UX | Honest "direction I'm exploring" framing with a device mock and wireframe visual |
| My Story | Split-screen timeline: giant animated year on the left, scroll-linked progress, milestones (Before 2026 → 2026 → 2026 onwards → Future 2030) |
| Education | Animated counters — 91% (10th), 82% (12th), 97.57 MHT-CET percentile — plus PCCOE, IT, expected graduation 2030 |
| Projects | Featured **LinkOra** with large preview, stack, GitHub and Live links; plus Geeta Bill, Inventory Management and EcoSwitch |
| Gallery | "Through my lens." — photo grid with a full-screen lightbox (arrows, thumbnails, captions, keyboard + swipe) |
| Building in public | Live GitHub strip: latest repos, languages, stars and last-push times, via a cached serverless proxy |
| Consistency | "A year of commits." — the GitHub contribution calendar, recoloured to the site palette, with totals, streaks and a best day |
| Contact | "Got an idea? / Let's build something together." with the only configured channels: email and GitHub |

## Stack

Pure HTML, CSS and vanilla JavaScript — no build step, no framework. GSAP and
ScrollTrigger are vendored in `vendor/gsap/` so the site has **no runtime CDN
dependency** (fonts are the only external request). Deploys to Vercel as a static site.

```
index.html        all markup / sections
css/style.css     design tokens, layout, sections
css/doors.css     the 3D door system
js/main.js        preloader, nav, reveals, notebook, timeline, counters, gallery, cursor
js/doors.js       door tilt, opening logic and section hand-off
js/github.js      "Building in public" strip (talks to /api/github)
js/contributions.js  contribution calendar (talks to /api/contributions)
api/github.js     cached serverless proxy for the GitHub API
api/contributions.js  contribution calendar, parsed from GitHub profile HTML
vendor/gsap/      gsap, ScrollTrigger, ScrollToPlugin
assets/           profile portrait, project screenshots, photos
```

## The GitHub proxy

`/api/github` keeps the strip live without exposing a token or burning the rate
limit. Unauthenticated GitHub allows 60 requests/hour per IP, which a shared
link uses up quickly, so the function:

- caches the response at the CDN for 30 minutes (serving stale for a day while
  it revalidates), and memoises for 5 minutes per warm instance;
- uses a `GITHUB_TOKEN` if one is present, lifting the ceiling to 5,000/hour;
- falls back to stale data rather than erroring, and the section degrades to a
  plain "see everything on GitHub" link if the upstream fails.

Set the token in Vercel under **Settings → Environment Variables**
(`GITHUB_TOKEN`, a fine-grained PAT with read-only public access). It is
optional — the strip works without it, just with the lower limit.

The section only fetches when it scrolls near the viewport, so visitors who
never reach it cost nothing.

## The contribution calendar

`/api/contributions` powers the "A year of commits." panel below the repos strip.
The contribution calendar is not in GitHub's REST API at all, and the GraphQL
field that exposes it (`contributionsCollection`) needs a token with the
`read:user` scope — so this function reads the public profile page instead:

```
https://github.com/users/sujal74-cell/contributions
```

Each day is a `<td data-date data-level>` with its count in the paired
`<tool-tip>` ("42 contributions on December 7th"). The parser walks both,
builds Sunday-aligned week columns, derives totals, streaks and the best day,
then caches the result with the same 30-minute CDN window as the repos endpoint.

That caching **is** the "live tracking": commit to GitHub and the calendar
updates on the next visit after the window rolls over. No cron job, no redeploy,
nothing to keep in sync — the site is a thin read of GitHub's own numbers.

Because this depends on GitHub's markup rather than a stable API, the panel is
strictly optional: if the endpoint fails or the markup changes, the panel stays
hidden with no gap left behind and the repos strip above it is unaffected. The
parser is the thing to check first if the calendar ever goes missing.

The grid is drawn responsively — cells scale between 7px and 18px to fit the
card, and on narrow screens it scrolls horizontally, opening on the most recent
weeks rather than a year ago.

## Editing the timeline

The Future milestone is intentionally open. In `index.html`, find the
`<!-- EDIT: future milestone -->` comment and replace the copy — every milestone follows
the same `data-year` / `data-label` / `data-ghost` pattern, so adding a new chapter is a
copy-paste of one `<article class="milestone">` block.

## Visitor analytics

Visitor counts come from **Vercel Web Analytics**, which is built into the
platform the site already runs on — no third-party script, no database, no
cookie banner, and nothing about the data exposed in the page. The numbers are
readable only in the Vercel dashboard, behind your login:

> **Vercel → your project → Analytics** tab

`index.html` carries the no-framework install in `<head>`:

```html
<script>
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
</script>
<script defer src="/_vercel/insights/script.js"></script>
```

The first tag is just a queue stub, so no visit is lost while the real script
loads; Vercel serves the second from its own edge. Locally that path 404s,
which is expected — it only exists on Vercel.

**Two conditions matter, and the dashboard one is easy to forget:**

1. Web Analytics must be **enabled** in the project (Analytics tab → Enable).
   The project carries a `webAnalytics` id either way, so an id alone does not
   mean it is switched on — check the Analytics tab actually shows data.
2. Data only appears once the script is deployed, so a visit before this
   change was never counted.

To confirm it is working, load the live site and look for a request to
`/_vercel/insights/view` in the browser's Network tab.

Vercel keeps the raw data for a limited window on the free plan and rolls it
into daily and monthly aggregates — good enough for "how many people visited",
not an archival analytics system. If a permanent, self-owned record is ever
needed, that is the point at which a small database pays for itself.

## Local preview

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## Accessibility & performance

- Keyboard-operable doors and navigation; visible focus states
- `prefers-reduced-motion` respected throughout (animations collapse, no cursor hijack)
- No horizontal overflow from 320px to ultrawide
- Lazy-loaded imagery, GPU-friendly transforms only
