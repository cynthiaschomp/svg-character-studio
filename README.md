# Character SVG Studio — Antigravity Plugin & Cut-File SVG Mod

> **`svg-character-studio`** is an Antigravity plugin (mod) and local Node.js sidecar studio that turns plain-English character ideas into bold black-and-white hand-inked cartoon illustrations **with zero circles or borders**, automatically traced via Potrace into cut-ready transparent SVGs and PNGs for Cricut, Silhouette, stickers, shirts, and mugs.

## Quick Start

### Option 1 — Let Your AI Install It
Paste this into Antigravity, Claude Code, Cursor, or any coding agent:

```text
Clone https://github.com/cynthiaschomp/svg-character-studio into ~/.gemini/config/plugins/svg-character-studio, install dependencies in sidecars/studio, and follow llms.txt to enable the /svg-character skill and side-pane studio.
```

### Option 2 — 1-Command Terminal Install

```bash
git clone https://github.com/cynthiaschomp/svg-character-studio.git ~/.gemini/config/plugins/svg-character-studio && \
cd ~/.gemini/config/plugins/svg-character-studio/sidecars/studio && \
npm install
```

Then restart Antigravity to activate the `/svg-character` slash command and the **Character SVG Studio** side-pane panel.

## What's Included

- **`/svg-character` Skill (`skills/svg-character/SKILL.md`)** — Generates freestanding, pure black-and-white cartoon characters with no circle, frame, or gray shading straight from chat, then auto-traces them into cut-ready `.svg` and transparent `.png` files.
- **Side-Pane UI Panel (`sidecars/studio/`)** — Native Antigravity auxiliary pane (`sidecar.json`) with live gallery auto-sync, **Clean SVG / Cut Lines / Dark Shirt** previews, **Line Thickness** & **Remove Tiny Dots** sliders, offline image-to-SVG upload, and 1-click `.svg` + transparent `.png` downloads.
- **Standalone CLI Tracer (`sidecars/studio/lib/trace-svg.mjs`)** — Convert any PNG/JPG/WebP into a cut-ready SVG from any AI or script:

```bash
node sidecars/studio/lib/trace-svg.mjs path/to/character.jpg my-character
```

## Example Prompts

```text
/svg-character grumpy Highland cow holding a steaming coffee mug
/svg-character anxious butterfly full of worry
/svg-character dead-tired cat with X eyes clutching a coffee mug
/svg-character overworked tired fairy holding a to-go coffee cup
```

## Requirements

- **Node.js 18+** (uses `potrace` for smooth Bezier SVG vectorization)
- **ImageMagick (`magick`)** optional — used for trimmed transparent PNG export

## License

Apache-2.0 — Created by Cynthia Schomp.
