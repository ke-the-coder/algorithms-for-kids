import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Folds the built script and stylesheet into index.html.
 *
 * Every game has to work when someone double-clicks its index.html on a shared
 * drive. Browsers refuse to load module scripts from file:// URLs, but an
 * inline module is fine, so the build ships as one self-contained file.
 */
function singleFile(): Plugin {
  return {
    name: 'algorithms-for-kids-single-file',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlName = Object.keys(bundle).find((name) => name.endsWith('.html'));
      if (!htmlName) return;
      const html = bundle[htmlName];
      if (html.type !== 'asset') return;
      let source = String(html.source);

      for (const [name, file] of Object.entries(bundle)) {
        if (file.type === 'chunk' && file.isEntry) {
          const code = file.code.replace(/<\/script/gi, '<\\/script');
          const tag = new RegExp(`<script[^>]*src="[^"]*${escapeRegExp(name)}"[^>]*></script>`);
          source = source.replace(tag, () => `<script type="module">\n${code}</script>`);
          delete bundle[name];
        } else if (file.type === 'asset' && name.endsWith('.css')) {
          const css = String(file.source).replace(/<\/style/gi, '<\\/style');
          const tag = new RegExp(`<link[^>]*href="[^"]*${escapeRegExp(name)}"[^>]*>`);
          source = source.replace(tag, () => `<style>\n${css}</style>`);
          delete bundle[name];
        }
      }
      html.source = source;
    },
  };
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * One build and test setup for every game. Pass the game folder by path:
 *   npm run dev -- games/river-crossing
 * scripts/build.mjs builds every game with this file.
 */
export default defineConfig({
  base: './',
  resolve: {
    alias: { '@shared': fileURLToPath(new URL('./shared', import.meta.url)) },
  },
  plugins: [singleFile()],
  build: {
    target: 'es2020',
    // Older tablets don't understand nested CSS rules; have the build flatten them.
    cssTarget: ['chrome87', 'edge88', 'firefox78', 'safari14'],
    cssCodeSplit: false,
    modulePreload: false,
    assetsInlineLimit: 100_000_000,
  },
  test: {
    include: ['games/*/tests/**/*.test.ts', 'shared/tests/**/*.test.ts'],
    environment: 'node',
  },
});
