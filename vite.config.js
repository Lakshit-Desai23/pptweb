import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Build the whole site into one index.html (also runs as a claude.ai page)
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: { target: 'es2019', assetsInlineLimit: 100000000, chunkSizeWarningLimit: 5000 },
});
