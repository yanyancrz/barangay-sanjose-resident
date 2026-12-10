import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const { KABARANGAY_PROXY_TARGET } = loadEnv(mode, process.cwd(), 'KABARANGAY_');
  const proxy = {
    '/api': { target: KABARANGAY_PROXY_TARGET || 'https://kabarangay-api.runasp.net', changeOrigin: true },
  };
  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
  };
});
