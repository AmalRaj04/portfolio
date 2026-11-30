import type { ImageMetadata } from 'astro';

// Project images live in src/assets/projects/; site.ts refers to them by file name.
const files = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/projects/*.{jpg,jpeg,png,webp,avif}',
  {
    eager: true,
  },
);

export function projectImage(fileName: string): ImageMetadata {
  const hit = Object.entries(files).find(([path]) => path.endsWith(`/${fileName}`));
  if (!hit) throw new Error(`Project image not found in src/assets/projects/: ${fileName}`);
  return hit[1].default;
}
