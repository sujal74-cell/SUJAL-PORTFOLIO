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
| Contact | "Got an idea? / Let's build something together." with the only configured channels: email and GitHub |

## Stack

Pure HTML, CSS and vanilla JavaScript — no build step, no framework. GSAP and
ScrollTrigger are vendored in `vendor/gsap/` so the site has **no runtime CDN
dependency** (fonts are the only external request). Deploys to Vercel as a static site.

```
index.html        all markup / sections
css/style.css     design tokens, layout, sections
css/doors.css     the 3D door system
js/main.js        preloader, nav, reveals, notebook, timeline, counters, cursor, magnetics
js/doors.js       door tilt, opening logic and section hand-off
vendor/gsap/      gsap, ScrollTrigger, ScrollToPlugin
assets/           profile portrait, project screenshots, photos
```

## Editing the timeline

The Future milestone is intentionally open. In `index.html`, find the
`<!-- EDIT: future milestone -->` comment and replace the copy — every milestone follows
the same `data-year` / `data-label` / `data-ghost` pattern, so adding a new chapter is a
copy-paste of one `<article class="milestone">` block.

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
