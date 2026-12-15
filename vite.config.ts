import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Relative base: the same build works at any address, including a GitHub Pages sub-folder.
export default defineConfig({ base: './', plugins: [react()], build: { outDir: 'docs', rollupOptions: { input: 'react.html' }, target: 'es2020', assetsInlineLimit: 0 } });
