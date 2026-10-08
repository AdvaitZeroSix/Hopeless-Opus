import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  assetsInclude: ["**/*.mpeg"],
  server: {
    // Same-origin API calls in dev: no CORS, and works when the dev server is
    // opened over the LAN (`vite --host`). Target matches PORT in server/.env.
    proxy: {
      "/api": "http://localhost:8000",
    },
  },
});
