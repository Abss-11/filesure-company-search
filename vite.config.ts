import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // works from any folder on a static host
  plugins: [react()],
});
