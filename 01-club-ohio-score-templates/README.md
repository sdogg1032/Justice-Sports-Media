# JSM Score Templates

Code-generated Photoshop score graphics for [Justice Sports Media](https://justicesportsmedia.com), a youth and college soccer photography brand from Hilliard, Ohio.

A Node.js script (`src/build.mjs`) draws every element on a canvas and writes **layered PSDs with live text layers** plus transparent PNG overlays, so a game-day score graphic is just: drop in a photo, type the score and scorers, export.

Built with Grok Bot.

## What's in here

| Folder | Size | Use |
|---|---|---|
| `feed-1080x1350/` | 4:5 | Instagram feed posts |
| `story-1080x1920/` | 9:16 | Instagram Stories / Reels (key content kept between y=250 and y=1580) |

Each folder has:
- `JSM-score-template-v2-<size>.psd`: layered file with editable team names, score, scorers (three lines per team), event line, and crest slots
- `overlay-halftime.png`, `overlay-final.png`, `overlay-blank.png`: transparent overlays to place over any photo
- `preview-*-EXAMPLE.jpg`: example renders (example data only)

`brand/` holds the JSM wordmark and logo files used by the generator.

## Colors

Current palette is Club Ohio: green `#00A950`, black `#0A0A0A`, white, silver `#C0C0C8`. Change the constants at the top of `build.mjs` to re-skin for any team.

## Build

```bash
cd src
npm install
npm run build
```

Uses [`ag-psd`](https://github.com/Agamnentzar/ag-psd) to write PSDs and [`@napi-rs/canvas`](https://github.com/Brooooooklyn/canvas) to draw. Fonts: Bebas Neue and Montserrat (Google Fonts). Paths at the top of `build.mjs` point at the author's machine; edit them for yours.
