# Hoy (`gethoy.app`) — Clone

A faithful, responsive front-end clone of [https://gethoy.app/](https://gethoy.app/), built with **HTML, CSS, Vanilla JavaScript**, procedural **SVG avatars**, and a **WebGL / 2D dot-matrix drop catcher** (`field.js`), with all original images stored locally.

## Features

- **Floating Glass Navigation Bar:**
  - Switches smoothly from top links (`why Hoy?`, `follow on X`, `what's new 1.0.1`, `Buy Pro`) to sticky download CTAs (`Download for Mac`, `iOS / iPadOS Beta`) on scroll, with an 8-layer progressive backdrop blur header band.
  - Hover label swaps on `Download for Mac` (`It's free`), `iOS / iPadOS Beta` (`On TestFlight`), and `Buy Pro` (`$29 $39`).
- **Interactive Scroll Film (`1456svh`):**
  - Depth-of-field floating crowd of photo & procedural SVG letter faces (`face.js`) around Dominik's avatar.
  - Scaled macOS menu bar & interactive Hoy glass card (`hoy.js`) with Oklab ambient glow, live clock, `HOY30OFF` copy-to-clipboard promo chip, WebGL dot-matrix `"Drop to Me"` drop catcher (`field.js`), voice note equalizer & transcript reveal, screen recording playback, checklist, FaceTime menu, and Finder channel folders.
  - Ending link CTA and physics-simulated avatar & greeting pill fountain (`.burst`).
- **Scroll-Lit Pricing Section:**
  - Word-by-word scroll highlight across free & Hoy Pro tiers with vertical drift and `Buy Pro · $29 $39` CTA.
- **iPhone & iPad Showcase:**
  - Pure-CSS drawn iPhone frame with Dynamic Island, live clock status bar, `"Channels"` list, unread tile animations, and pulsing activity indicators.
- **FAQ & Responsive Breakpoints:**
  - 8 native `<details>` / `<summary>` FAQ items, responsive breakpoints at `860px`, `720px`, `560px`, `370px`, and `299px`, plus automatic `prefers-color-scheme` light/dark theme support.

## Project Structure

```text
gethoy/
├── index.html
├── README.md
└── assets/
    ├── site.css        # Design tokens, typography, navbar, FAQ, footer, responsive rules
    ├── hoy.css         # Scroll film, Hoy macOS UI, Finder view, iPhone frame & responsive styles
    ├── site.js         # Header scroll float & section reveal observer
    ├── face.js         # Procedural SVG letter faces & color helpers
    ├── field.js        # WebGL / 2D interactive dot-matrix drop catcher
    ├── hoy.js          # Scroll timeline, camera keyframes, physics burst, iPhone live updates
    └── img/            # 51 local images (crowd, drop-photo, screen, people/, finder/, phone/, icons)
```

## Running Locally

Start a static HTTP server inside this folder (or from the parent workspace):

```bash
python -m http.server 8765
```

- If started inside `gethoy/`, open [http://localhost:8765/](http://localhost:8765/)
- If started from the parent folder, open [http://localhost:8765/gethoy/](http://localhost:8765/gethoy/)
- You can also jump directly to any scroll keyframe using `?at=4.3` or `?at=10.8`.
