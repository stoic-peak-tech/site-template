import { defineConfig } from 'astro/config';
import { siteConfig } from './src/site.config.ts';

export default defineConfig({
  site: siteConfig.url,
  output: 'static',
  vite: {
    build: {
      // Keep classic @media (max-width) syntax for browsers older than 2023.
      cssTarget: ['chrome90', 'safari14', 'firefox90'],
    },
  },
});
