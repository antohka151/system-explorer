import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { userStatePlugin } from './plugins/userStatePlugin';

const domainsDir = path.resolve(__dirname, 'domains');

export default defineConfig(({ mode }) => ({
  plugins: [react(), userStatePlugin(domainsDir), ...(mode === 'artifact' ? [viteSingleFile()] : [])],
  build: mode === 'artifact' ? { outDir: 'dist-artifact', chunkSizeWarningLimit: 4000 } : {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          flow: ['@xyflow/react', '@dagrejs/dagre'],
          markdown: ['react-markdown', 'remark-gfm'],
        },
      },
    },
  },
  server: {
    // Saving progress writes user-state.json; never let that trigger a reload.
    watch: { ignored: ['**/domains/**/user-state.json', '**/*.tmp'] },
  },
}));
