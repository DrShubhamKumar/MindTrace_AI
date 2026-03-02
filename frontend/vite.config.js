import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "MindTrace AI",
        short_name: "MindTrace",
        description: "Track Today. Protect Tomorrow.",
        theme_color: "#020617",
        background_color: "#020617",
        display: "standalone",
        start_url: "/",
      },
    }),
  ],
  server: {
    port: 5173,
  },
});
