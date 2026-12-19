import { defineConfig } from "vitest/config"

export default defineConfig({
  root: "..",
  cacheDir: "frontend/node_modules/.vite",
  test: {
    include: ["controller/tests/**/*.test.js"],
    experimental: { fsModuleCachePath: "frontend/node_modules/.vitest-cache" },
  },
})
