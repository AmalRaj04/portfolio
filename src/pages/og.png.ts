// The link-preview image (1200 × 630), drawn at build time from the Walker art: paper, the ground
// line, the Walker, and the red thread running off his scarf into a paper plane. No text, so it
// does not depend on fonts being installed where the site is built.
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import portrait from '../art/walker/portrait.svg?raw';
import { neckAnchor } from '../lib/walker';

const INK = '#1B1B1B';
const RED = '#C4553F';
const PAPER = '#F1EDE6';

export const GET: APIRoute = async () => {
  const neck = neckAnchor(portrait);
  const s = 1.15; // Walker scale: 414 px tall
  const fx = 380; // feet centre
  const gy = 520; // ground
  const nx = fx + (neck.x - 60) * s;
  const ny = gy + (neck.y - 360) * s;
  const thread = `M${nx - 8 * s} ${ny + 2 * s} C${nx - 70} ${ny + 40} ${nx - 120} ${ny - 30} ${nx - 40} ${ny - 90}
    C${nx + 60} ${ny - 170} ${nx + 260} ${ny - 120} ${nx + 360} ${ny - 40} C${nx + 450} ${ny + 30} ${nx + 520} ${ny - 40} 930 ${ny - 70}`;
  const plane = `translate(946 ${ny - 76}) rotate(-12) scale(2.2)`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <style>
    [id='line'] * { fill: none; stroke: ${INK}; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
    [id='fill'] * { fill: ${INK}; }
    [id='shadow'] * { fill: ${INK}; fill-opacity: 0.12; }
    .wrap { fill: ${RED}; stroke: ${RED}; stroke-width: 1.4; }
    .red { fill: none; stroke: ${RED}; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  </style>
  <rect width="1200" height="630" fill="${PAPER}"/>
  <path d="M110 ${gy + 0.6} Q400 ${gy - 1} 640 ${gy + 0.8} T1090 ${gy}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
  <g transform="translate(${fx - 60 * s} ${gy - 360 * s}) scale(${s})">
    ${portrait
      .replace(/<\?xml[^>]*>/, '')
      .replace(/<svg[^>]*>/, '')
      .replace('</svg>', '')
      .replace(/<!--[\s\S]*?-->/g, '')}
    <g transform="translate(${neck.x} ${neck.y})">
      <path class="wrap" d="M-8 -5 C-4 -1 5 -1 9 -5 L10 3 C5 7.5 -5 7.5 -10 3 Z"/>
    </g>
  </g>
  <path class="red" d="${thread}"/>
  <g transform="${plane}"><path class="red" style="stroke-width:1.4" d="M-12 9 L14 0 L-12 -8 L-6 0 L-12 9 M-6 0 L14 0"/></g>
</svg>`;
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
