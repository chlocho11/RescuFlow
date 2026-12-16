// Logic and data helpers for vitest.config.
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: fileURLToPath(new URL("../../../", import.meta.url)),
  plugins: [react()],
  resolve: {
    dedupe: ["react", "react-dom", "react-router"],
    alias: {
      "@testing-library/react": fileURLToPath(
        new URL(
          "../../../../user-web/node_modules/@testing-library/react",
          import.meta.url,
        ),
      ),
      "@testing-library/user-event": fileURLToPath(
        new URL(
          "../../../../user-web/node_modules/@testing-library/user-event",
          import.meta.url,
        ),
      ),
      "@testing-library/jest-dom": fileURLToPath(
        new URL(
          "../../../../user-web/node_modules/@testing-library/jest-dom",
          import.meta.url,
        ),
      ),
      react: fileURLToPath(
        new URL("../../../../user-web/node_modules/react", import.meta.url),
      ),
      "lucide-react": fileURLToPath(
        new URL(
          "../../../../user-web/node_modules/lucide-react",
          import.meta.url,
        ),
      ),
      "react-dom": fileURLToPath(
        new URL("../../../../user-web/node_modules/react-dom", import.meta.url),
      ),
    },
  },
  server: {
    fs: { allow: [fileURLToPath(new URL("../../../../", import.meta.url))] },
  },
  test: {
    include: ["src/features/ai/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    pool: "threads",
    maxWorkers: 1,
    setupFiles: ["./src/features/ai/testSetup.ts"],
  },
});
