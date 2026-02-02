import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/courier/",
  server: {
    port: 5175,
    host: true,
    proxy: {
      "/api": "http://localhost:8000"
    }
  }
});
