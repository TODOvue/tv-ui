import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import dts from 'vite-plugin-dts';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { components } from './src/generated-catalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const localTvDemoPath = path.resolve(__dirname, '../tv-demo');

export default defineConfig(({ command, mode }) => {
  const isDemo = command === 'serve' || mode === 'demo';
  const useLocalDemo = command === 'serve' && process.env.VITE_USE_LOCAL_TV_DEMO === 'true';

  if (useLocalDemo && !fs.existsSync(localTvDemoPath)) {
    throw new Error('VITE_USE_LOCAL_TV_DEMO requires ../tv-demo');
  }

  const aliases = useLocalDemo
    ? {
        '@todovue/tv-demo/demo': path.resolve(localTvDemoPath, 'src/demo/Demo.vue'),
        '@todovue/tv-demo/style.css': path.resolve(localTvDemoPath, 'src/style.scss'),
        '@todovue/tv-demo': path.resolve(localTvDemoPath, 'src/entry.ts'),
      }
    : {};

  return {
    base: '/',
    publicDir: isDemo ? 'public' : false,
    resolve: {
      alias: aliases,
    },
    // Lazy demos import a UMD dependency that Vite's initial scan cannot see.
    optimizeDeps: {
      include: ['@todovue/tv-demo > vue3-markdown-it'],
    },
    plugins: [
      vue(),
      isDemo && {
        name: 'tv-ui-demo-pages',
        writeBundle({ dir }) {
          const index = path.join(dir, 'index.html');
          for (const { link } of components) {
            const folder = path.join(dir, link);
            fs.mkdirSync(folder, { recursive: true });
            fs.copyFileSync(index, path.join(folder, 'index.html'));
          }
          fs.copyFileSync(index, path.join(dir, '404.html'));
        },
      },
      // Load the ESM entries of the individual packages in Node >=20.19.
      !isDemo && {
        name: 'tv-ui-commonjs-entry',
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'tv-ui.cjs',
            source: "module.exports = require('./tv-ui.es.js');\n",
          });
        },
      },
      !isDemo &&
        dts({
          entryRoot: 'src',
          beforeWriteFile(filePath, content) {
            if (path.basename(filePath) === 'entry.d.ts') {
              return { filePath: path.resolve(__dirname, 'dist/tv-ui.d.ts'), content };
            }
          },
        }),
    ],
    build: isDemo
      ? {
          outDir: 'dist-demo',
          emptyOutDir: true,
        }
      : {
          lib: {
            entry: 'src/entry.ts',
            fileName: () => 'tv-ui.es.js',
            cssFileName: 'tv-ui',
            formats: ['es'],
          },
          rollupOptions: {
            external: ['vue', /^@todovue\//],
          },
        },
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler',
        },
      },
    },
  };
});
