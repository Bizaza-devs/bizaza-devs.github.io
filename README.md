# bizaza-devs.github.io

<img alt="Portfolio v4: the BIZAZA wordmark over a WebGL glass prism" src="v3/img/portfolio-desktop.webp">

Personal portfolio of **Zalan Birtalan** — student developer, founder of ALAN BIRTH.

**v5.3 — mission patch & moon.** The landing is an embroidered mission patch (random colourway every visit) orbiting a dotted moon after rmoon.me, lit by the **real moon phase of today**; click it to flip it over. Scrolling lands the patch on the moon, dives in, and the moon becomes a curved field of words — notes, facts and milestones — you fly over (after labs.griflan.com). The projects live in the sideways 3D reel below. The whole site follows the visitor's time of day — night, dawn, day, dusk — like flyshare.design, with a header switch to pin Day or Night.

**v5 — remix.** Three studio sites melted into one: a Maya Khalil-style system-check boot that dissolves pixel by pixel, a thermal contour shader you can bend with the pointer and melt with a click (three channels), a new random signal on every visit (channel, seed, density, hue — five channels), then a scroll-driven 3D timeline of selected work in the spirit of gianpaolotucci.com (cards turn and drift through depth, the caption decodes, the background tints per project, a scrubber jumps between them), a calm project list whose **Order ⇄ Random** toggle re-types every column with a block cursor, a draggable jelly grid view, a Lab of 40 pieces (39 live canvas experiments in `v5/lab/*.js` + a poster) of which 4 random ones are shown, and a Propagande-style full-screen case view with a See live row. Two images were generated with Higgsfield. Still plain HTML, CSS and JavaScript, no build step.

**v4 — studio.** Black, one huge wordmark over a real-time WebGL glass prism (a single fragment shader, no libraries), numbered sections (/01 studio · /02 works · /03 about · /04 services · /05 contact), full-screen works that stack as you scroll with a "See live" row for every site, and a dated index of all projects — Politika360, Login Pages, ALAN BIRTH, Claude PurpleTeam, Second Brain and this site. Inspired by studio sites like alche.studio and propagande.studio. Still plain HTML, CSS and JavaScript, no build step.

Earlier designs stay online: [`v4.html`](v4.html) (studio), [`v3.html`](v3.html) (index), [`v2.html`](v2.html) (editorial), [`v1.html`](v1.html) (aurora).

## Features
- All content in one file: [`assets/js/data.js`](assets/js/data.js) (the site, `v3.html`, `v2.html`, `v1.html` and the CV all render from it; `archived: true` keeps a project out of v4)
- Work grid with filters (All / Web / Systems / Brand, with counts) and a Grid / List switch; the list shows a floating preview under the cursor
- Project view over the page: real screenshots, role, category, metrics, stack, previous / next, deep links, keyboard and back-button support
- Project images built by [`scripts/build-covers.py`](scripts/build-covers.py): headless-Chrome screenshots of alanbirth.com, the Vivaldi panel and this site, plus the **real link graph of my Obsidian vault** (dots and lines only, no note names)
- Latest public repos pulled live from GitHub
- Info: about, timeline, stack (grey = learning right now), interests
- **Work activity** — the v2 chart module (GitHub contributions vs Claude Code prompts, ring, radar, gauge, sparklines), recoloured for v3
- Claude data: `python scripts/claude_stats.py` aggregates local Claude Code session logs into `data/claude.json` — **only anonymous daily counts**; refreshed daily by `scripts/update-activity.ps1`
- Downloadable one-page CV (PDF), generated from the same data: `scripts/build-cv.ps1`
- Light / dark theme, responsive down to 320 px, visible keyboard focus, respects `prefers-reduced-motion`
- One load moment: the box logo stamps in, then the project images wipe up

## Structure
| Path | What |
|---|---|
| `index.html`, `v5/` | the live site (v5) — `v5/style.css`, `v5/main.js`, `v5/gl.js` (thermal shader), `v5/lab.js` (experiments), `v5/img/` |
| `v4.html`, `v4/` | the "studio" design (WebGL prism), kept for reference |
| `v3.html`, `v3/` | the "index" design, kept for reference; project images live in `v3/img/` (`scripts/build-covers.py`) |
| `v2.html`, `v2/` | the "editorial" design, kept for reference (`v2/activity.{js,css}` is still used by v3) |
| `v1.html`, `assets/css`, `assets/js/main.js` | the first "Aurora" design, kept for reference |
| `assets/js/data.js`, `assets/js/github.js`, `data/claude.json` | shared data |
| `v2/activity-test.html` | standalone test page for the activity module |

## Run locally
```bash
python -m http.server 5173
# open http://localhost:5173
```

Rebuild the project images (needs Chrome, Pillow, numpy; the local server must be running):
```bash
python scripts/build-covers.py          # graph + screenshots
```

## Deploy
GitHub Pages → Settings → Pages → Deploy from branch → `main` / root.
The site is served at `https://bizaza-devs.github.io`.

## Data sources
- GitHub REST API (public, unauthenticated, cached 10 min in `sessionStorage`)
- Contribution calendar: [github-contributions-api](https://github.com/grubersjoe/github-contributions-api)
