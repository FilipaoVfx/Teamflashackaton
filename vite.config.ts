import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": "http://localhost:8787" },
    allowedHosts: true, // permite túneles (cloudflared/ngrok) para que el público use el QR
  },
});
