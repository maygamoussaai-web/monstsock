// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Netlify sets NETLIFY=true during its builds. There, the official Netlify
// adapter replaces Nitro (otherwise both would emit a server bundle and
// conflict). Lovable builds and local dev keep the default Nitro pipeline.
const isNetlifyBuild = process.env.NETLIFY === "true";
// Do not evaluate Netlify's Node runtime in Lovable's browser-like config loader.
const netlifyPlugins = isNetlifyBuild
  ? [(await import("@netlify/vite-plugin-tanstack-start")).default()]
  : [];

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    server: { entry: "server" },
  },
  ...(isNetlifyBuild ? { nitro: false as const, vite: { plugins: netlifyPlugins } } : {}),
});
