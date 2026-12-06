import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, Vite forwards /api calls to the backend.
// In production there is no Vite: `npm run build` outputs static files to dist/,
// and something else (hint: Nginx) has to serve them and forward /api.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      "/api": process.env.API_URL || "http://localhost:5000",
    },
  },
});
