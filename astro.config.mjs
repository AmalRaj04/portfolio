// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // The deployed address (used for canonical and link-preview tags).
  site: 'https://amalraj-here.vercel.app',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  image: { responsiveStyles: false },
  // The dev toolbar sits over the progress line while working on the walk.
  devToolbar: { enabled: false },
});
