import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { cp } from 'node:fs/promises';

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

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'opensci-copy-skill-bundle',
      apply: 'build',
      async closeBundle() {
        const out = resolve(root, 'dist');
        await Promise.all(
          SKILL_BUNDLE.map((item) =>
            cp(resolve(root, item), resolve(out, item), { recursive: true }),
          ),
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
        scientific: resolve(root, 'examples/scientific/index.html'),
        robotics: resolve(root, 'examples/robotics/index.html'),
        product: resolve(root, 'examples/product/index.html'),
        presenter: resolve(root, 'presenter.html'),
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
