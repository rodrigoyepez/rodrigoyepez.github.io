# rodrigoyepezlopez.com

Personal site of Rodrigo Yepez-Lopez. Static HTML, CSS, and ES modules with no build step, no framework, and no runtime dependencies. GitHub Pages serves the repository as it is (`.nojekyll`).

## Run locally

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. Use a server rather than opening the files directly: the pages use root-relative paths and the hero shader reads image pixels.

## Pages

| Route | File |
|---|---|
| `/` | `index.html` |
| `/resume/` | `resume/index.html` (also has a print stylesheet) |
| `/work/` | `work/index.html` |
| `/publications/` | `publications/index.html` |
| `/cv/`, `/portfolio/`, `/about/` | Redirects to `/resume/`, `/work/`, `/#about` |
| Anything else | `404.html` |

The header, footer, and command palette markup are repeated in each page. A change to one needs the same change in the others.

## Styles and scripts

- `assets/css/tokens.css` holds every color, type, and layout token.
- `base.css` is shared. `home.css` covers the homepage (including the scroll-driven hero, which is CSS only), `/work/`, and `/publications/`. `resume.css` and `print.css` do what they say.
- `site.js`: copy and print buttons.
- `cmdk.js`: command palette on `⌘K`, `Ctrl+K`, or `/`.
- `ddm-demo.js`: the Drift Detection Method running on a synthetic error stream, drawn with Canvas2D.
- `bayer-horizon.js`: 8×8 Bayer ordered dither of the hero artwork.

The four scripts total under 12 KB uncompressed.

## Common updates

**Portraits.** Replace the file and keep the name. Both frames crop to 4:5.

- `assets/img/about-portrait.jpg`, homepage About section and the 404 page.
- `assets/img/resume-portrait.jpg`, résumé page.

**Résumé.** Replace `files/Rodrigo_YepezLopez_Resume.pdf` and edit `resume/index.html` to match.

**Publications.** Add the entry to `publications/index.html`, the homepage list, and `resume/index.html`, and the citation to `files/publications.bib`.

**Hero and footer art.** Each has a `.webp` that browsers load and a `.jpg` fallback. Replace both.

## License

[MIT](LICENSE)

## Homepage intro

The 2.4s blueprint intro plays once per visit (per browser tab) and is skipped for reduced motion. Open `/?intro` to replay it. Styles are in `assets/css/home.css`; the line drawing is the `.draft` SVG in `index.html`.
