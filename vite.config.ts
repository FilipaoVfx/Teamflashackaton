import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // MapLibre v6 carga su worker con una URL relativa al módulo; el pre-bundle de Vite la rompe.
  optimizeDeps: { exclude: ["maplibre-gl"] },
  server: {
    proxy: { "/api": "http://127.0.0.1:8787" },
    allowedHosts: true, // permite túneles (cloudflared/ngrok) para que el público use el QR
  },
});
