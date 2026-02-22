// vite.config.js
// Vite ist unser Build-Tool. Es startet einen Dev-Server und bündelt den Code.
// Wir verwenden das Tailwind CSS v4 Vite-Plugin, das Tailwind automatisch verarbeitet.

import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    tailwindcss(), // Tailwind CSS v4 als Vite-Plugin – kein tailwind.config.js nötig!
  ],
});
