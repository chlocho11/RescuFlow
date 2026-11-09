import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  base: "/admin/",
  envDir: fileURLToPath(new URL("../user-web", import.meta.url)),
  plugins: [react()],
  resolve: { dedupe: ["react", "react-dom", "react-router"] },
  publicDir: fileURLToPath(new URL("../user-web/public", import.meta.url)),
  server: { fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] } },
});
