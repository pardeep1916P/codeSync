import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';
  const enableLogs = process.env.VITE_ENABLE_LOGS === 'true' || !isProd;

  return {
    plugins: [react()],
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
          content: resolve(__dirname, 'src/content/index.ts'),
          interceptor: resolve(__dirname, 'src/content/interceptor.ts'),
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
            // Keep background, content, and interceptor scripts with clean static names
            if (chunkInfo.name === 'background' || chunkInfo.name === 'content' || chunkInfo.name === 'interceptor') {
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
