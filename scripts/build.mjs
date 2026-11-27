// Builds every game in games/ into one self-contained HTML file.
//   node scripts/build.mjs            -> games/<slug>/dist/index.html (scratch, git-ignored)
//   node scripts/build.mjs --release  -> play/<slug>/index.html (committed)
import { build } from 'vite';
import { existsSync, readdirSync } from 'node:fs';

const release = process.argv.includes('--release');
// A game joins the build once it has an index.html; a new game can start as docs only.
const slugs = readdirSync('games', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(`games/${entry.name}/index.html`))
  .map((entry) => entry.name);

for (const slug of slugs) {
  await build({
    root: `games/${slug}`,
    configFile: 'vite.config.ts',
    build: { outDir: release ? `../../play/${slug}` : 'dist', emptyOutDir: true },
  });
}
