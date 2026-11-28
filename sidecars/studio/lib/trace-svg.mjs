#!/usr/bin/env node
/**
 * CLI helper for the Antigravity /svg-character skill:
 * Converts a generated character image into:
 *   1. A cut-ready transparent SVG (Potrace)
 *   2. A transparent PNG (ImageMagick)
 *   3. Drops a copy into the Studio sidecar gallery so it appears live in the side pane.
 *
 * Usage: node trace-svg.mjs <input-image> <slug> [threshold] [turdSize]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { traceToCutSvg, makeTransparentPng } from './vectorizer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');
const GALLERY_DIR = path.join(STUDIO_ROOT, 'public', 'gallery');
const EXPORTS_DIR = path.join(STUDIO_ROOT, 'exports');

const [, , inputPath, rawSlug = 'character', rawThreshold = '165', rawTurd = '12'] = process.argv;
if (!inputPath) {
  console.error('Usage: node trace-svg.mjs <input-image> <slug> [threshold] [turdSize]');
  process.exit(1);
}

const slug = rawSlug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'character';
const stamp = Date.now();
const ext = path.extname(inputPath).toLowerCase() || '.jpg';
const galleryFile = `${slug}-${stamp}${ext}`;
const galleryPath = path.join(GALLERY_DIR, galleryFile);
const svgPath = path.join(EXPORTS_DIR, `${slug}-${stamp}.svg`);
const pngPath = path.join(EXPORTS_DIR, `${slug}-${stamp}-transparent.png`);

await fs.mkdir(GALLERY_DIR, { recursive: true });
await fs.mkdir(EXPORTS_DIR, { recursive: true });
await fs.copyFile(inputPath, galleryPath);

const threshold = Number(rawThreshold);
const turdSize = Number(rawTurd);
const svg = await traceToCutSvg(galleryPath, { threshold, turdSize });
await fs.writeFile(svgPath, svg, 'utf-8');

let pngCreated = null;
try {
  const pngBuf = await makeTransparentPng(galleryPath, threshold);
  await fs.writeFile(pngPath, pngBuf);
  pngCreated = pngPath;
} catch {
  // ImageMagick optional
}

console.log(JSON.stringify({ galleryPath, svgPath, pngPath: pngCreated }, null, 2));
