// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // TODO: set to the real deployed URL (used for canonical + OG tags).
  site: 'https://example.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  image: { responsiveStyles: false },
  // The dev toolbar sits over the progress line while working on the walk.
  devToolbar: { enabled: false },
});
