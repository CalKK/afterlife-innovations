# Afterlife Innovations website

*Where batteries begin again.*

Static site, no build step. Open `index.html` in a browser, or upload the repository contents to any static host (Vercel, Netlify, GitHub Pages, cPanel).

To make a single self-contained HTML file for sharing, run `python3 scripts/build-preview.py`.

```
index.html      page markup
styles.css      black/white theme + ember (orange) and volt (green) accents
main.js         GSAP choreography: preloader, phoenix hero, annotations, counters, registry passport
twin.js         Three.js digital twin + scroll camera path (10 stages)
vendor/         GSAP 3 (ScrollTrigger, MotionPath) + Three.js r149, bundled locally
assets/         logo layers, team photo, application illustrations, system screenshots
scripts/        build-preview.py (single-file bundle)
```

## Editing content

| What | Where |
|---|---|
| Traction numbers | `data-to` attributes in `.stats` (`index.html`) |
| Team, partners | `#team` and `.logos` in `index.html` |
| Awards carousel | `#awards` in `index.html` (`.aw-card`, images in `assets/awards/`) |
| Shop (cells, power bank) | `#shop` in `index.html`; WhatsApp link `wa.me/254796120248` |
| Registry arrow notes | `GUIDE` array in `main.js` |
| Contact & inquiry email | `#contact` and the footer in `index.html` |
| Live system links | the two `.launch-card` links in `index.html` |

## Figures to confirm
876 registered cells, the pack readings (28.71 V, −1.07 A, 3.589 V, 25.8 °C) and 88/0/0 health come from your screenshots.
The cell close-up values (S8·P2: 3.612 V, 26.1 °C, SOC 71 %, etc.), the inverter rating (1000 W) and the coating specs are illustrative — edit them in `index.html` / `twin.js`.
