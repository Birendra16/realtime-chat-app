import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react(), tailwindcss()],
    // The backend only accepts this address, so stop instead of moving to another port.
    server: { port: 5173, strictPort: true },
    test: { environment: 'jsdom' },
});
