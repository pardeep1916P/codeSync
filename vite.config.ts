import { build, defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

/**
 * Bundles MV3 content scripts (`content.js`, `interceptor.js`) as self-contained
 * classic IIFE scripts so Chrome never fails on ES module `import` statements.
 */
function bundleClassicContentScripts(mode: string, isProd: boolean): Plugin {
  const classicEntries = [
    {
      name: 'CodeSyncContent',
      entry: resolve(__dirname, 'src/content/index.ts'),
      fileName: 'content.js',
    },
    {
      name: 'CodeSyncInterceptor',
      entry: resolve(__dirname, 'src/content/interceptor.ts'),
      fileName: 'interceptor.js',
    },
  ];

  return {
    name: 'bundle-classic-content-scripts',
    apply: 'build',
    buildStart() {
      for (const item of classicEntries) {
        this.addWatchFile(item.entry);
      }
    },
    async closeBundle() {
      for (const item of classicEntries) {
        await build({
          configFile: false,
          mode,
          envDir: __dirname,
          publicDir: false,
          logLevel: 'warn',
          resolve: {
            alias: {
              '@': resolve(__dirname, './src'),
            },
          },
          build: {
            outDir: 'dist',
            emptyOutDir: false,
            modulePreload: false,
            minify: isProd,
            lib: {
              entry: item.entry,
              name: item.name,
              formats: ['iife'],
              fileName: () => item.fileName,
            },
            rollupOptions: {
              output: {
                extend: true,
              },
            },
          },
        });
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';
  const enableLogs = process.env.VITE_ENABLE_LOGS === 'true' || !isProd;

  return {
    plugins: [react(), bundleClassicContentScripts(mode, isProd)],
    resolve: {
      alias: {
        '@': resolve(__dirname, './src'),
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      modulePreload: false,
      minify: isProd ? 'oxc' : false,
      rolldownOptions: {
        input: {
          popup: resolve(__dirname, 'src/popup/index.html'),
          options: resolve(__dirname, 'src/options/index.html'),
          background: resolve(__dirname, 'src/background/index.ts'),
        },
        output: {
          ...(isProd && !enableLogs
            ? {
                minify: {
                  compress: {
                    dropConsole: true,
                    dropDebugger: true,
                  },
                },
              }
            : {}),
          entryFileNames: (chunkInfo) => {
            // Keep background service worker with a clean static name (loaded as type: "module")
            if (chunkInfo.name === 'background') {
              return '[name].js';
            }
            return 'assets/[name]-[hash].js';
          },
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
        },
      },
    },
  };
});
