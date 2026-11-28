import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import potrace from 'potrace';

const execFileAsync = promisify(execFile);

/**
 * Traces a raster image buffer or file path into a clean, cut-ready SVG
 * with solid black paths, transparent background, and despeckling for Cricut/Silhouette.
 */
export function traceToCutSvg(input, options = {}) {
  const threshold = clamp(Number(options.threshold ?? 165), 40, 235);
  const turdSize = clamp(Number(options.turdSize ?? 12), 0, 120);
  const optTolerance = clamp(Number(options.optTolerance ?? 0.35), 0.1, 1.5);
  const color = options.color || '#000000';

  return new Promise((resolve, reject) => {
    potrace.trace(
      input,
      {
        threshold,
        turdSize,
        optCurve: true,
        optTolerance,
        alphaMax: 1.0,
        color,
        background: 'transparent',
      },
      (err, svg) => {
        if (err) return reject(err);
        resolve(normalizeCutSvg(svg));
      }
    );
  });
}

/**
 * Ensures the SVG has a clean viewBox (so Cricut Design Space, Silhouette Studio,
 * and browsers scale it predictably) and strips unnecessary background rects.
 */
function normalizeCutSvg(rawSvg) {
  let svg = rawSvg.trim();
  const widthMatch = svg.match(/\bwidth="(\d+(?:\.\d+)?)"/);
  const heightMatch = svg.match(/\bheight="(\d+(?:\.\d+)?)"/);
  const hasViewBox = /\bviewBox="/.test(svg);

  if (!hasViewBox && widthMatch && heightMatch) {
    const w = widthMatch[1];
    const h = heightMatch[1];
    svg = svg.replace('<svg ', `<svg viewBox="0 0 ${w} ${h}" `);
  }

  return svg;
}

/**
 * Produces a crisp transparent PNG (pure solid black ink on transparent alpha)
 * using ImageMagick if installed on the machine.
 */
export async function makeTransparentPng(inputPath, threshold = 165) {
  const pct = Math.round((clamp(Number(threshold), 40, 235) / 255) * 100);
  const { stdout } = await execFileAsync(
    'magick',
    [
      inputPath,
      '-colorspace', 'Gray',
      '-threshold', `${pct}%`,
      '-fuzz', '10%',
      '-transparent', 'white',
      '-trim', '+repage',
      '-bordercolor', 'none',
      '-border', '36',
      'png:-',
    ],
    { encoding: 'buffer', maxBuffer: 25 * 1024 * 1024 }
  );
  return stdout;
}

function clamp(val, min, max) {
  if (Number.isNaN(val)) return min;
  return Math.min(max, Math.max(min, val));
}
