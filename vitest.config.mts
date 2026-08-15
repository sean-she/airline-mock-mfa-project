import { defineConfig } from "vitest/config";

/**
 * `resolve.tsconfigPaths` is what makes the `@/*` alias resolve the same way it
 * does under `next dev`. The bundled Next guide reaches for `vite-tsconfig-paths`
 * instead, which this Vite is new enough to have absorbed — it warns on startup
 * that the plugin is redundant.
 *
 * There is no `@vitejs/plugin-react` either: its Babel 8 peer conflicts with the
 * one Next already pulls in, and esbuild compiles the JSX on its own from the
 * tsconfig's `"jsx": "react-jsx"`. The plugin's other job is fast refresh, which
 * tests have no use for.
 */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["__tests__/**/*.test.{ts,tsx}"],
  },
});
