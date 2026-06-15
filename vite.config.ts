import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub Pages の公開URL: https://altogrow-ir.github.io/background-removal-tool/
  base: '/background-removal-tool/',
  plugins: [react()],
});
