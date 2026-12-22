import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // One switch for selling Pro, shared with the server (server/limits.js).
  define: { __PAYMENTS_LIVE__: JSON.stringify(process.env.PAYMENTS_LIVE === "1") },
});
