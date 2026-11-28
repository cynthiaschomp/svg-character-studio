/**
 * Builds the proven "No-Circle Bold Cut-File Cartoon" prompt
 * engineered for crisp solid-black SVG vectorization (Cricut, Silhouette, merch).
 */

export const STARTER_CHARACTERS = [
  {
    id: 'starter-grumpy-highland-cow',
    title: 'Grumpy Highland Cow',
    idea: 'grumpy, half-asleep Highland cow clutching a steaming coffee mug with both hooves',
    file: 'starter-grumpy-highland-cow.jpg',
    createdAt: '2026-11-27T18:09:00Z',
  },
  {
    id: 'starter-exhausted-donkey',
    title: 'Exhausted Donkey',
    idea: 'frazzled, exhausted cartoon donkey sitting down holding a steaming takeaway coffee cup',
    file: 'starter-exhausted-donkey.jpg',
    createdAt: '2026-11-27T18:09:01Z',
  },
  {
    id: 'starter-sassy-cow-bow',
    title: 'Sassy Cow with Bow',
    idea: 'sassy, unimpressed Highland cow with an oversized bow leaning next to a steaming coffee cup',
    file: 'starter-sassy-cow-bow.jpg',
    createdAt: '2026-11-27T18:09:02Z',
  },
];

export function buildCharacterPrompt({ idea = '', mood = '', accessory = '', prop = '' }) {
  const cleanIdea = idea.trim() || 'grumpy Highland cow';
  const extras = [
    mood ? `${mood} expression` : '',
    accessory ? `wearing ${accessory}` : '',
    prop ? `with ${prop}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const subject = extras ? `${cleanIdea}, ${extras}` : cleanIdea;

  return [
    `Bold black-and-white cartoon vector illustration of a ${subject}.`,
    'Exaggerated comical personality, chunky hand-inked comic linework with thick smooth outer outlines and crisp inner fur or detail strokes.',
    'Strictly pure solid black ink (#000000) on a pure solid white (#FFFFFF) background, high-contrast SVG cut-file clipart style.',
    'Completely freestanding isolated character centered with generous white margin on all four sides, nothing cropped.',
    'ABSOLUTELY NO circle, NO round frame, NO ring, NO border, NO badge, NO wreath, NO background elements, NO text, NO watermark, NO gray shading, NO gradients, NO halftones, NO tiny stray dots.',
    'Clean smooth closed shapes ready for vinyl cutting, stickers, shirts, and mugs.',
  ].join(' ');
}
