/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import type { Plugin } from "vite";

// Vite >= 8.4 emits hashed preload markers (`__VITE_PRELOAD__<hash>`) in chunks
// at generateBundle time, but vite-prerender-plugin only stubs the bare
// `__VITE_PRELOAD__` global before evaluating the bundle in Node. Stub the
// hashed variants too so prerendering doesn't hit a ReferenceError. Preloading
// is irrelevant while prerendering, so an empty array is fine.
function prerenderPreloadMarkerShim(): Plugin {
  return {
    name: "prerender-preload-marker-shim",
    apply: "build",
    generateBundle: {
      order: "pre",
      handler(_opts, bundle) {
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== "chunk") continue;
          for (const [marker] of chunk.code.matchAll(/__VITE_PRELOAD__[\da-f]{32}/gu)) {
            (globalThis as Record<string, unknown>)[marker] = [];
          }
        }
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  base: "/getwifi/",
  plugins: [
    prerenderPreloadMarkerShim(),
    preact({
      prerender: {
        enabled: true,
        renderTarget: "#app",
      },
    }),
  ],
  css: { preprocessorOptions: { scss: { quietDeps: true } } },
  test: {
    environment: "happy-dom",
    pool: "vmThreads",
    restoreMocks: true,
    setupFiles: ["src/test/setup.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      // Generated i18n output (typesafe-i18n) is not ours to test.
      exclude: ["src/i18n/**", "src/**/*.test.{ts,tsx}", "src/vite-env.d.ts", "src/test/**"],
    },
  },
});
