import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { cp, mkdir } from 'node:fs/promises';

const root = process.cwd();

const SKILL_BUNDLE = [
  'README.md',
  'README.zh-CN.md',
  'CONTRIBUTING.md',
  'LICENSE',
  'SKILL.md',
  'skills',
  'references',
  'docs',
];

const WORK_EVIDENCE = [
  'examples/editorial/assets.manifest.json',
  'examples/editorial/assets/ATTRIBUTION.md',
  'examples/editorial/DESIGN-NOTES.md',
];

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'opensci-copy-skill-bundle',
      apply: 'build',
      async closeBundle() {
        const out = resolve(root, 'dist');
        await Promise.all(
          [...SKILL_BUNDLE, ...WORK_EVIDENCE].map(async (item) => {
            const target = resolve(out, item);
            await mkdir(dirname(target), { recursive: true });
            return cp(resolve(root, item), target, { recursive: true });
          }),
        );
      },
    },
  ],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 8192,
    target: 'es2022',
    rollupOptions: {
      input: {
        landing: resolve(root, 'index.html'),
        landingEn: resolve(root, 'en/index.html'),
        gallery: resolve(root, 'gallery.html'),
        scientific: resolve(root, 'examples/scientific/index.html'),
        robotics: resolve(root, 'examples/robotics/index.html'),
        product: resolve(root, 'examples/product/index.html'),
        journal: resolve(root, 'examples/journal/index.html'),
        signals: resolve(root, 'examples/signals/index.html'),
        editorial: resolve(root, 'examples/editorial/index.html'),
        eastClimate: resolve(root, 'examples/east-climate/index.html'),
        presenter: resolve(root, 'presenter.html'),
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
