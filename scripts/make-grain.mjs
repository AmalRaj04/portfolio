// Generates public/textures/paper-grain.png: a 256px tileable grain.
// Neutral grey noise around mid-grey with alpha, so it reads as fibre, not colour.
// Run once: node scripts/make-grain.mjs
import sharp from 'sharp';

const size = 256;
const buf = Buffer.alloc(size * size * 4);
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

for (let i = 0; i < size * size; i++) {
  // mix of fine noise and occasional darker fibre specks
  const n = rand();
  const speck = rand() < 0.02 ? 0.5 : 0;
  const v = Math.round(255 * Math.min(1, Math.max(0, n * 0.6 + 0.2 - speck)));
  buf[i * 4] = v;
  buf[i * 4 + 1] = v;
  buf[i * 4 + 2] = v;
  buf[i * 4 + 3] = 255;
}

await sharp(buf, { raw: { width: size, height: size, channels: 4 } })
  .blur(0.4)
  .greyscale()
  .png({ compressionLevel: 9, palette: true, colours: 16 })
  .toFile('public/textures/paper-grain.png');
console.log('wrote public/textures/paper-grain.png');
