import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig(({ mode }) => ({
  plugins: [svelte(), viteSingleFile()],
  // Set by the release workflow; local builds show "dev"
  define: { __APP_VERSION__: JSON.stringify(process.env.APP_VERSION || "dev") },
  // Component tests need Svelte's browser build, not its server build
  resolve: mode === "test" ? { conditions: ["browser"] } : undefined,
  test: {
    include: ["src/**/*.test.ts"],
  },
}));
