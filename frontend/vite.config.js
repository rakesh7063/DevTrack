import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwind()],
  server: {
    proxy: {
      "/api":
        loadEnv(mode, process.cwd(), "").API_PROXY_TARGET ||
        "http://localhost:4000",
    },
  },
  test: { environment: "jsdom" },
}));
