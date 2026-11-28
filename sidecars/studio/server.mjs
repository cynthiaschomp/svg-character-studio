import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STARTER_CHARACTERS, buildCharacterPrompt } from './lib/prompt-builder.mjs';
import { traceToCutSvg, makeTransparentPng } from './lib/vectorizer.mjs';
import { generateCharacterImage } from './lib/ai-generator.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const GALLERY_DIR = path.join(PUBLIC_DIR, 'gallery');
const INDEX_FILE = path.join(GALLERY_DIR, 'index.json');
const PORT = Number(process.env.PORT || 4177);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function titleFromFilename(file) {
  return path
    .basename(file, path.extname(file))
    .replace(/^starter-/, '')
    .replace(/-\d{10,}$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

async function loadGallery() {
  let saved = [];
  try {
    const raw = await fs.readFile(INDEX_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) saved = parsed;
  } catch {
    saved = [...STARTER_CHARACTERS];
  }

  // Auto-discover any new images dropped into public/gallery/ (e.g. from Antigravity chat)
  const dirEntries = await fs.readdir(GALLERY_DIR);
  const imageFiles = dirEntries.filter((f) => IMAGE_EXTS.has(path.extname(f).toLowerCase()));
  const knownFiles = new Set(saved.map((item) => item.file));
  let changed = saved.length === 0;

  for (const file of imageFiles) {
    if (!knownFiles.has(file)) {
      const stat = await fs.stat(path.join(GALLERY_DIR, file));
      const id = path.basename(file, path.extname(file));
      saved.unshift({
        id,
        title: titleFromFilename(file),
        idea: titleFromFilename(file),
        file,
        createdAt: stat.mtime.toISOString(),
      });
      changed = true;
    }
  }

  // Filter out any deleted files
  const existingSet = new Set(imageFiles);
  const cleaned = saved.filter((item) => existingSet.has(item.file));
  if (cleaned.length !== saved.length) changed = true;

  if (changed) {
    await fs.writeFile(INDEX_FILE, JSON.stringify(cleaned, null, 2));
  }
  return cleaned;
}

async function addGalleryItem(item) {
  const items = await loadGallery();
  const next = [item, ...items.filter((x) => x.id !== item.id)];
  await fs.writeFile(INDEX_FILE, JSON.stringify(next, null, 2));
  return next;
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 20 * 1024 * 1024) throw new Error('File is too large (max 20 MB).');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf-8') || '{}');
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function safeGalleryPath(fileName) {
  const base = path.basename(fileName || '');
  return path.join(GALLERY_DIR, base);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const pathname = url.pathname;

    if (req.method === 'GET' && pathname === '/api/gallery') {
      const items = await loadGallery();
      const hasEnvGemini = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
      const hasEnvOpenAI = Boolean(process.env.OPENAI_API_KEY);
      return sendJson(res, 200, { items, envKeys: { gemini: hasEnvGemini, openai: hasEnvOpenAI } });
    }

    if (req.method === 'POST' && pathname === '/api/vectorize') {
      const body = await readJsonBody(req);
      const filePath = safeGalleryPath(body.file);
      const svg = await traceToCutSvg(filePath, {
        threshold: body.threshold,
        turdSize: body.turdSize,
        optTolerance: body.optTolerance,
      });
      return sendJson(res, 200, { svg });
    }

    if (req.method === 'GET' && pathname === '/api/transparent-png') {
      const file = url.searchParams.get('file') || '';
      const threshold = Number(url.searchParams.get('threshold') || 165);
      const filePath = safeGalleryPath(file);
      const pngBuffer = await makeTransparentPng(filePath, threshold);
      const downloadName = path.basename(file, path.extname(file)) + '-transparent.png';
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="${downloadName}"`,
      });
      return res.end(pngBuffer);
    }

    if (req.method === 'POST' && pathname === '/api/upload') {
      const body = await readJsonBody(req);
      const match = String(body.dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
      if (!match) return sendJson(res, 400, { error: 'Please upload a PNG, JPG, or WebP image.' });

      const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const id = `char-${Date.now()}`;
      const file = `${id}.${ext}`;
      const buffer = Buffer.from(match[2], 'base64');
      await fs.writeFile(path.join(GALLERY_DIR, file), buffer);

      const title = (body.title || 'Uploaded Character').trim().slice(0, 60);
      const item = { id, title, idea: title, file, createdAt: new Date().toISOString() };
      const items = await addGalleryItem(item);
      const svg = await traceToCutSvg(path.join(GALLERY_DIR, file), {
        threshold: body.threshold,
        turdSize: body.turdSize,
      });
      return sendJson(res, 200, { item, items, svg });
    }

    if (req.method === 'POST' && pathname === '/api/generate') {
      const body = await readJsonBody(req);
      const prompt = buildCharacterPrompt({
        idea: body.idea,
        mood: body.mood,
        accessory: body.accessory,
        prop: body.prop,
      });

      const { buffer, ext } = await generateCharacterImage({
        prompt,
        provider: body.provider || 'gemini',
        apiKey: body.apiKey || '',
      });

      const id = `char-${Date.now()}`;
      const file = `${id}.${ext}`;
      const fullPath = path.join(GALLERY_DIR, file);
      await fs.writeFile(fullPath, buffer);

      const title = (body.idea || 'New Character').trim().slice(0, 60);
      const item = { id, title, idea: body.idea || title, file, prompt, createdAt: new Date().toISOString() };
      const items = await addGalleryItem(item);
      const svg = await traceToCutSvg(fullPath, {
        threshold: body.threshold,
        turdSize: body.turdSize,
      });
      return sendJson(res, 200, { item, items, svg, prompt });
    }

    // Serve static files from public/
    const relPath = pathname === '/' ? '/index.html' : pathname;
    const resolved = path.normalize(path.join(PUBLIC_DIR, relPath));
    if (!resolved.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    const content = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Something went wrong.' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Character SVG Studio running at http://127.0.0.1:${PORT}`);
});
