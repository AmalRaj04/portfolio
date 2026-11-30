// Generates placeholder project "screenshots" into src/assets/projects/.
// Replace these with real images (same file names, or update site.ts + front matter).
// Run once: node scripts/make-placeholder-images.mjs
import sharp from 'sharp';

const W = 1600;
const H = 1000;

const window = (bg, bar, body) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${bg}"/>
  <g transform="translate(140 110)">
    <rect width="1320" height="780" rx="14" fill="#FBFAF7"/>
    <rect width="1320" height="56" rx="14" fill="${bar}"/>
    <rect y="40" width="1320" height="16" fill="${bar}"/>
    <circle cx="34" cy="28" r="8" fill="#FBFAF7" opacity=".6"/>
    <circle cx="60" cy="28" r="8" fill="#FBFAF7" opacity=".6"/>
    <circle cx="86" cy="28" r="8" fill="#FBFAF7" opacity=".6"/>
    <g transform="translate(0 56)">${body}</g>
  </g>
</svg>`;

const lines = (x, y, n, w, gap, color, h = 10) =>
  Array.from(
    { length: n },
    (_, i) =>
      `<rect x="${x}" y="${y + i * gap}" width="${w - (i % 3) * 60 - (i === n - 1 ? w * 0.4 : 0)}" height="${h}" rx="${h / 2}" fill="${color}"/>`,
  ).join('');

const images = {
  'quiet-reader': window(
    '#C9CFC3',
    '#7A8B7F',
    `
    <rect x="410" y="70" width="500" height="34" rx="6" fill="#2B2B29"/>
    ${lines(410, 140, 14, 500, 34, '#B9BDB2')}
    <rect x="410" y="640" width="160" height="10" rx="5" fill="#7A8B7F"/>`,
  ),
  tidewatch: window(
    '#C3CCD4',
    '#6F8597',
    `
    ${Array.from(
      { length: 6 },
      (_, i) => `
      <g transform="translate(80 ${60 + i * 105})">
        <circle cx="14" cy="22" r="10" fill="${i === 3 ? '#C98B5A' : '#7FA38D'}"/>
        <rect x="44" y="12" width="220" height="20" rx="6" fill="#3A4652"/>
        <polyline points="420,34 520,20 620,30 720,8 820,26 920,14 1020,30 1120,18" fill="none" stroke="#6F8597" stroke-width="4"/>
      </g>`,
    ).join('')}`,
  ),
  inkwell: window(
    '#E0CDA9',
    '#B8925A',
    `
    <g fill="none" stroke="#2B2B29" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M500 560 L500 330 L660 210 L820 330 L820 560 Z"/>
      <path d="M610 560 L610 450 L710 450 L710 560"/>
      <path d="M540 380 L590 380 L590 420 L540 420 Z" stroke-dasharray="180 400"/>
    </g>
    <line x1="300" y1="560" x2="1020" y2="560" stroke="#B8925A" stroke-width="5"/>`,
  ),
  'parcel-cli': window(
    '#B9C2B0',
    '#2A2A28',
    `
    <rect width="1320" height="724" fill="#2A2A28"/>
    ${lines(60, 60, 3, 520, 44, '#9DB38A', 14)}
    ${lines(60, 230, 8, 900, 44, '#D8D4C8', 14)}
    <rect x="60" y="610" width="22" height="30" fill="#D8D4C8"/>`,
  ),
  'field-notes': window(
    '#D9B8A6',
    '#B07A62',
    `
    <text x="120" y="250" font-family="Georgia, serif" font-size="190" fill="#2B2B29">Aa</text>
    <text x="520" y="250" font-family="Georgia, serif" font-style="italic" font-size="110" fill="#B07A62">Field notes</text>
    ${lines(120, 360, 8, 1060, 36, '#CFC6BC')}`,
  ),
};

for (const [name, svg] of Object.entries(images)) {
  await sharp(Buffer.from(svg))
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(`src/assets/projects/${name}.jpg`);
  console.log('wrote', name);
}
