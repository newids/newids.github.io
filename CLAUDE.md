# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

The GitHub Pages **user site** for `newids` (served at https://newids.github.io/). It is a Jekyll site using the
`jekyll-theme-cayman` theme, built by GitHub Pages itself on every push to `main`. There is no local build
tooling (no Gemfile, no package.json, Jekyll is not installed locally) and no tests.

Deploy = push to `main`, then check https://newids.github.io/ after GitHub Pages rebuilds.

## Files

- `index.html` — the landing page, a hand-written index of the account's public repos grouped into sections
  (최근 작업 · 교본 · Codyssey 미션 · 도구; planning, experiment and archive repos are deliberately left out). Static HTML + CSS, no JS,
  no build; entries are numbered sequentially in document order, so renumber after inserting one. Content is
  in Korean. When repos change, re-check the account's public repos (private ones must stay off the page) and
  update the entries, the per-section counts (hero stat tiles, the 목차 rail, each section head), the lede and
  meta totals, and the "갱신" date (hero eyebrow and footer) together. Colors are oklch role tokens on `:root`,
  each written once as `light-dark(light, dark)`; `color-scheme` picks the side and `data-theme` overrides it.
  Category colors derive from a per-element `--h` hue (150 · 195 · 255 · 310 were measured; no red or orange hues, by request). Every
  text/background pair was measured (WCAG + APCA) before shipping, so re-measure if you change a token or add
  a hue. Do not mark cards or callouts with a one-sided colored stripe (border-left/top, inset shadow,
  pseudo-element); use a full 1px border, a background tint, or a badge instead.
  The hero has two `.callout` boxes: the `mac` one-liner and the BTS Key DMG download. The BTS Key
  chip hardcodes the release version, so refresh it with `gh release view --repo newids/bts-key-imac`.
- `motion.css` + `motion.js` — one-shot motion effects, seven of them adapted from `Vincentwei1021/video-shotcraft` (named in the
  comments). The markup and `motion.css` hold the finished state; `motion.js` (deferred) only animates towards it and
  restores the original text (hover effects sit at the end of `motion.css` and in `initHover`), so the page is complete without JS or with `prefers-reduced-motion`. Keep it that way: never
  hide content in CSS and rely on the script to reveal it. The `.hub` map (55, 31 and four category counts) and the
  `.relay` strip repeat numbers from the page, so update them together with the counts above.
  `.entries` rows are full-width table rows: animate the cells in place, never fly, tilt or bounce whole rows.
  Every mission row (and the B2-2 card in 최근 작업) carries the same `.tag.kind` links in this order: 가이드 영상 (`.play` ▶, hue 255),
  시연 재생기 (⏯️, 195), 평가 항목 해설 (🧐, 310), then other links as plain `.tag.src`, then the GitHub icon. They point to the same pages
  as `watch/index.html` (not to the mp4), so change both together. B7-1 has no evaluation film: its 🧐 link is 평가 답변서, a document.
  E1-1, E1-2, E1-3 and E2-1 have none of the three. The mission repos keep no mp4 in git: their Actions record the films and publish them to Pages.
  Repo links are the GitHub icon `.gh` (`#i-github` symbol, with an `aria-label`), never a "저장소" text button; it sits last in
  its cell so the icons line up. The tech stack goes in `.stack` under the description, not among the links.
- `watch/` — 미션 오디세이 (https://newids.github.io/watch/), the highlight on the landing page: 14 guide films, 14 demo players and
  13 evaluation films of the Codyssey missions. Plain HTML/CSS/JS, no build: `index.html` holds every link, length and evaluation
  question (235, each with `data-t`, its start second in `evaluation.mp4`), `watch.css` + `theater.css` the look, `hall.js` the curved
  wall, `theater.js` the in-page player (`#b5-1/eval/3-1` deep links), `find.js` filters (`?kind=eval`), search and previews.
  B1-1 publishes no mp4 (its Pages serves `main` as is), so its
  guide and evaluation have an empty `data-film` and open as a page in an iframe. Videos are never copied here, only linked; `watch/img/<mission>-<kind>.webp` (720×405) are stills. When a mission re-records its
  evaluation film, update `data-t` and the lengths; an item marked `data-pending` + `data-href` is not published yet, and
  `theater.js` turns it into a link once the mp4 answers, after which replace it with a plain `href`. The colour tokens in
  `watch.css` are a copy of those in `index.html`; change both. Counts (14 · 14 · 13 · 235) repeat in `#highlight` on the landing
  page, in `README.md` and in the page's own text and meta.
- `theme.js` — the 라이트·다크·시스템 toggle in the top bar. Loaded blocking in `<head>` so
  the stored choice applies before first paint; it reads/writes `localStorage` inside try/catch.
- `README.md` — GitHub-facing summary with the main links. Keep it in sync with `index.html`.
- `_config.yml` — only sets the theme.
- `mac` — a plain POSIX `sh` script, deliberately extensionless so it is served raw at
  `https://newids.github.io/mac`. It is a short-URL alias used as
  `curl -fsSL newids.github.io/mac | sh [-s -- <args>]` and just forwards all arguments to
  `iMac-setup.sh`, fetched from `https://newids.github.io/imac-setup/` first and from the
  `newids/codyssey-imac` repo (raw.githubusercontent.com) as a fallback. The real setup logic lives
  in `codyssey-imac` and is synced into `imac-setup`, not here.
- `iMac4newid` — same pattern, forwarding to `iMac4newids.sh` (the personal variant: 세벌식 최종 only, plus
  hot corners, zsh, ssh keys, git, Terminal profile, Claude Code). Note the URL has no trailing `s`.

## Constraints

- Never add YAML front matter to `mac` or `iMac4newid`; Jekyll would then process it instead of copying it verbatim, and the
  `curl | sh` entry point would break. Keep it `sh`-compatible (no bash-isms).
- Any new raw-served helper file must follow the same pattern: no extension, no front matter, no leading
  underscore (Jekyll ignores `_`-prefixed files).
- `.serena/` is local tooling state and is untracked; do not commit it.
