---
name: svg-character
description: Create bold black-and-white cartoon cut-file characters with NO circle or border straight from Antigravity chat, and automatically trace them into cut-ready SVGs and transparent PNGs for Cricut, Silhouette, stickers, shirts, and mugs. Use whenever the user runs /svg-character or asks to create a fun SVG character, cut file, Highland cow, donkey, or cartoon clipart character.
---

# Character SVG Studio (`/svg-character`)

Generate freestanding, bold black-and-white hand-inked cartoon characters **with zero circles or borders** directly inside Antigravity chat, then automatically convert them into cut-ready transparent `.svg` and `.png` files and push them live into the **Character SVG Studio** side pane.

## Workflow

### Step 1: Generate the Character Image (No External API Key Needed)
Invoke the built-in `image-generator` subagent with the user's character idea wrapped in this exact proven style brief:

> Generate a single standalone cartoon character illustration of **[USER'S CHARACTER IDEA]**.
>
> **Strict visual rules:**
> - Bold black-and-white hand-inked comic/cartoon cut-file style with chunky smooth outer outlines, exaggerated comical personality, expressive eyes, and crisp inner fur/detail strokes.
> - Strictly pure solid black ink (`#000000`) on a pure solid white (`#FFFFFF`) background.
> - ZERO gray tones, ZERO gradients, ZERO halftones, ZERO soft shadows, ZERO background elements.
> - Completely freestanding isolated character centered with generous white margin on all four sides, nothing cropped.
> - **ABSOLUTELY NO circle, NO round frame, NO ring, NO border, NO badge, NO wreath, NO text, NO watermark.**
> - Clean smooth closed shapes ready for Cricut/Silhouette vinyl cutting, stickers, shirts, and mugs.
>
> Save the image into the artifact directory and reply with the saved file path.

If the user asks for multiple characters (e.g., "make 3 cows"), launch `image-generator` subagents in parallel.

### Step 2: Trace to Cut-Ready SVG + Transparent PNG & Sync to Studio Side Pane
Once `image-generator` replies with `<generated_image_path>`, run the bundled Potrace converter:

```bash
node ~/.gemini/config/plugins/svg-character-studio/sidecars/studio/lib/trace-svg.mjs "<generated_image_path>" "<short-kebab-slug>"
```

This automatically:
1. Copies the character into the sidecar's `public/gallery/` folder so the **Character SVG Studio** side pane updates live.
2. Saves a clean, transparent, cut-ready `.svg` (Potrace smooth Bezier curves, despeckled for easy vinyl weeding) to `~/.gemini/config/plugins/svg-character-studio/sidecars/studio/exports/`.
3. Saves a trimmed transparent `.png` alongside it.

### Step 3: Present the Result to the User
1. Inspect the generated image briefly with `read_file` to verify there is **no circle/frame** and no gray shading before handing it off. If a circle sneaks in, regenerate once automatically.
2. Reply concisely with:
   - Clickable `file://` links to the cut-ready `.svg` and transparent `.png`.
   - The side-pane pill so the user can inspect **Cut Lines**, adjust **Line Thickness** or **Remove Tiny Dots**, and download right inside Antigravity:
     `[Character SVG Studio](sidecar://svg-character-studio/studio/)`
