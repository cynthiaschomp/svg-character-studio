/**
 * Calls Google Gemini (Nano Banana / Gemini Image) or OpenAI (gpt-image-1)
 * to generate a bold no-circle cartoon character image.
 * Uses user-provided key or local environment variables — never stores secrets in code.
 */

export async function generateCharacterImage({ prompt, provider = 'gemini', apiKey = '' }) {
  if (provider === 'openai') {
    const key = apiKey.trim() || process.env.OPENAI_API_KEY || '';
    if (!key) {
      throw new Error('No OpenAI API key set yet. Click "API Key" in the top bar to add one.');
    }
    return generateWithOpenAI(prompt, key);
  }

  const key = apiKey.trim() || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (!key) {
    throw new Error('No Gemini API key set yet. Click "API Key" in the top bar to add one.');
  }
  return generateWithGemini(prompt, key);
}

async function generateWithGemini(prompt, apiKey) {
  const model = 'gemini-2.5-flash-image';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini returned status ${res.status}`;
    throw new Error(msg);
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((p) => p.inlineData?.data);
  if (!imagePart) {
    throw new Error('Gemini did not return an image. Try rewording your character idea.');
  }

  const mimeType = imagePart.inlineData.mimeType || 'image/png';
  const ext = mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'jpg' : 'png';
  return {
    buffer: Buffer.from(imagePart.inlineData.data, 'base64'),
    ext,
    mimeType,
  };
}

async function generateWithOpenAI(prompt, apiKey) {
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-image-1',
      prompt,
      size: '1024x1024',
      quality: 'high',
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error?.message || `OpenAI returned status ${res.status}`;
    throw new Error(msg);
  }

  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) {
    throw new Error('OpenAI did not return image data.');
  }

  return {
    buffer: Buffer.from(b64, 'base64'),
    ext: 'png',
    mimeType: 'image/png',
  };
}
