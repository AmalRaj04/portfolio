// Ink-on-paper duotone variants of the project images, generated at build time (one file per
// image per format). The stall shows these until a frame is hovered.
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { site } from '../../content/site';

const INK = [0x1b, 0x1b, 0x1b];
const PAPER = [0xf1, 0xed, 0xe6];
const WIDTH = 480;

export const getStaticPaths: GetStaticPaths = () =>
  site.projects.flatMap((p) =>
    ['avif', 'webp'].map((ext) => ({
      params: { name: p.image.replace(/\.[^.]+$/, ''), ext },
      props: { file: p.image, ext },
    })),
  );

export const GET: APIRoute = async ({ props }) => {
  const { file, ext } = props as { file: string; ext: 'avif' | 'webp' };
  const src = await readFile(new URL(`../../assets/projects/${file}`, import.meta.url)).catch(() =>
    readFile(`src/assets/projects/${file}`),
  );
  const { data, info } = await sharp(src)
    .resize({ width: WIDTH })
    .greyscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // Map luminance onto the ink → paper ramp.
  const out = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < info.width * info.height; i++) {
    const t = data[i * info.channels] / 255;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(INK[c] + (PAPER[c] - INK[c]) * t);
  }
  const img = sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } });
  const body =
    ext === 'avif'
      ? await img.avif({ quality: 50 }).toBuffer()
      : await img.webp({ quality: 72 }).toBuffer();
  return new Response(new Uint8Array(body), {
    headers: { 'Content-Type': ext === 'avif' ? 'image/avif' : 'image/webp' },
  });
};
