import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/** Shared Vite config factory for each isolated SR Clothing portal app. */
export function createPortalViteConfig({ portalDir, port, outDir }) {
  return defineConfig({
    root: path.resolve(rootDir, portalDir),
    envDir: rootDir,
    publicDir: path.resolve(rootDir, 'public'),
    plugins: [react()],
    css: {
      postcss: rootDir,
    },
    resolve: {
      alias: {
        '@': path.resolve(rootDir, 'src'),
      },
    },
    server: {
      port,
      strictPort: true,
      watch: {
        ignored: ['**/server/**', '**/supabase/**', '**/.ai/**', '**/ref/**', '**/dist/**'],
      },
    },
    preview: {
      port,
      strictPort: true,
    },
    build: {
      outDir: path.resolve(rootDir, outDir),
      emptyOutDir: true,
    },
  });
}
