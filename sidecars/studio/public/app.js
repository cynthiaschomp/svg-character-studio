const state = {
  items: [],
  knownIds: new Set(),
  activeItem: null,
  activeSvg: '',
  viewMode: 'checker',
  mood: 'grumpy and half-asleep',
  accessory: '',
  prop: 'a steaming coffee mug',
  threshold: 165,
  turdSize: 12,
};

const els = {
  idea: document.getElementById('ideaInput'),
  promptPreview: document.getElementById('promptPreview'),
  copyChatCmdBtn: document.getElementById('copyChatCmdBtn'),
  copyPromptBtn: document.getElementById('copyPromptBtn'),
  status: document.getElementById('statusBanner'),
  activeTitle: document.getElementById('activeTitle'),
  previewStage: document.getElementById('previewStage'),
  modeTabs: document.getElementById('modeTabs'),
  thresholdRange: document.getElementById('thresholdRange'),
  thresholdVal: document.getElementById('thresholdVal'),
  speckleRange: document.getElementById('speckleRange'),
  speckleVal: document.getElementById('speckleVal'),
  downloadSvgBtn: document.getElementById('downloadSvgBtn'),
  downloadPngBtn: document.getElementById('downloadPngBtn'),
  galleryGrid: document.getElementById('galleryGrid'),
  uploadInput: document.getElementById('uploadInput'),
};

function buildChatCommand() {
  const cleanIdea = els.idea.value.trim() || 'grumpy Highland cow';
  const extras = [
    state.mood ? `${state.mood} expression` : '',
    state.accessory ? `wearing ${state.accessory}` : '',
    state.prop ? `with ${state.prop}` : '',
  ]
    .filter(Boolean)
    .join(', ');
  return `/svg-character ${extras ? `${cleanIdea}, ${extras}` : cleanIdea}`;
}

function buildFullPrompt() {
  const subject = buildChatCommand().replace(/^\/svg-character\s+/, '');
  return [
    `Bold black-and-white cartoon vector illustration of a ${subject}.`,
    'Exaggerated comical personality, chunky hand-inked comic linework with thick smooth outer outlines and crisp inner fur or detail strokes.',
    'Strictly pure solid black ink (#000000) on a pure solid white (#FFFFFF) background, high-contrast SVG cut-file clipart style.',
    'Completely freestanding isolated character centered with generous white margin on all four sides, nothing cropped.',
    'ABSOLUTELY NO circle, NO round frame, NO ring, NO border, NO badge, NO wreath, NO background elements, NO text, NO watermark, NO gray shading, NO gradients, NO halftones, NO tiny stray dots.',
    'Clean smooth closed shapes ready for vinyl cutting, stickers, shirts, and mugs.',
  ].join(' ');
}

function setStatus(msg, tone = '') {
  if (!msg) {
    els.status.className = 'status-banner';
    els.status.textContent = '';
    return;
  }
  els.status.className = `status-banner visible ${tone}`.trim();
  els.status.textContent = msg;
}

function updatePromptPreview() {
  els.promptPreview.textContent = buildChatCommand();
}

function renderStage() {
  els.previewStage.className = `preview-stage ${state.viewMode}`;
  if (!state.activeItem) return;

  if (state.viewMode === 'original') {
    els.previewStage.innerHTML = `<img src="/gallery/${encodeURIComponent(state.activeItem.file)}" alt="${state.activeItem.title}" />`;
  } else if (state.activeSvg) {
    els.previewStage.innerHTML = state.activeSvg;
  } else {
    els.previewStage.innerHTML = '<p class="hint">Tracing clean cut lines...</p>';
  }
}

function renderGallery() {
  els.galleryGrid.innerHTML = '';
  for (const item of state.items) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `gallery-card ${state.activeItem?.id === item.id ? 'active' : ''}`;
    card.innerHTML = `
      <div class="gallery-thumb">
        <img src="/gallery/${encodeURIComponent(item.file)}" alt="${item.title}" loading="lazy" />
      </div>
      <div class="gallery-title">${item.title}</div>
    `;
    card.addEventListener('click', () => selectItem(item));
    els.galleryGrid.appendChild(card);
  }
}

async function selectItem(item) {
  state.activeItem = item;
  state.activeSvg = '';
  els.activeTitle.textContent = item.title;
  renderGallery();
  renderStage();
  await revectorizeActive();
}

async function revectorizeActive() {
  if (!state.activeItem) return;
  try {
    const res = await fetch('/api/vectorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        file: state.activeItem.file,
        threshold: state.threshold,
        turdSize: state.turdSize,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not trace SVG.');
    state.activeSvg = data.svg;
    renderStage();
  } catch (err) {
    setStatus(err.message, 'error');
  }
}

async function syncGallery(isInitial = false) {
  try {
    const res = await fetch('/api/gallery');
    const data = await res.json();
    const incoming = data.items || [];
    const newest = incoming.find((item) => !state.knownIds.has(item.id));

    state.items = incoming;
    state.knownIds = new Set(incoming.map((item) => item.id));

    if (isInitial && incoming.length > 0) {
      await selectItem(incoming[0]);
    } else if (!isInitial && newest) {
      setStatus(`New character added from chat: ${newest.title}`, 'ok');
      await selectItem(newest);
    } else {
      renderGallery();
    }
  } catch {
    // Silent retry on next poll
  }
}

// Chip selectors
document.querySelectorAll('.chip-row[data-group]').forEach((row) => {
  const group = row.dataset.group;
  row.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    row.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    state[group] = btn.dataset.val;
    updatePromptPreview();
  });
});

els.idea.addEventListener('input', updatePromptPreview);

// View mode tabs
els.modeTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  els.modeTabs.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
  btn.classList.add('active');
  state.viewMode = btn.dataset.mode;
  renderStage();
});

// Sliders (debounced)
let sliderTimer;
function handleSlider() {
  state.threshold = Number(els.thresholdRange.value);
  state.turdSize = Number(els.speckleRange.value);
  els.thresholdVal.textContent = String(state.threshold);
  els.speckleVal.textContent = String(state.turdSize);
  clearTimeout(sliderTimer);
  sliderTimer = setTimeout(revectorizeActive, 180);
}
els.thresholdRange.addEventListener('input', handleSlider);
els.speckleRange.addEventListener('input', handleSlider);

// Copy /svg-character command for Antigravity chat
els.copyChatCmdBtn.addEventListener('click', async () => {
  const cmd = buildChatCommand();
  await navigator.clipboard.writeText(cmd);
  setStatus('Copied! Paste into Antigravity chat — your character will appear here automatically.', 'ok');
});

// Copy full prompt
els.copyPromptBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(buildFullPrompt());
  setStatus('Full style prompt copied to clipboard.', 'ok');
});

// Upload any image -> instant cut-ready SVG
els.uploadInput.addEventListener('change', async () => {
  const file = els.uploadInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    setStatus('Tracing your image into a clean cut-ready SVG...');
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: file.name.replace(/\.[^.]+$/, ''),
          dataUrl: reader.result,
          threshold: state.threshold,
          turdSize: state.turdSize,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      state.items = data.items;
      state.knownIds = new Set(data.items.map((x) => x.id));
      state.activeItem = data.item;
      state.activeSvg = data.svg;
      els.activeTitle.textContent = data.item.title;
      renderGallery();
      renderStage();
      setStatus('Converted to a clean transparent SVG!', 'ok');
    } catch (err) {
      setStatus(err.message, 'error');
    }
  };
  reader.readAsDataURL(file);
  els.uploadInput.value = '';
});

// Downloads
els.downloadSvgBtn.addEventListener('click', () => {
  if (!state.activeSvg || !state.activeItem) return;
  const slug = state.activeItem.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'character';
  const blob = new Blob([state.activeSvg], { type: 'image/svg+xml;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${slug}-cut-ready.svg`;
  link.click();
  URL.revokeObjectURL(link.href);
});

els.downloadPngBtn.addEventListener('click', () => {
  if (!state.activeItem) return;
  const url = `/api/transparent-png?file=${encodeURIComponent(state.activeItem.file)}&threshold=${state.threshold}`;
  window.location.href = url;
});

updatePromptPreview();
syncGallery(true);
setInterval(() => syncGallery(false), 2000);
