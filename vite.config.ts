import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base relativa: la build funziona anche in una sottocartella (es. GitHub Pages)
export default defineConfig({ base: './', plugins: [react()] });
