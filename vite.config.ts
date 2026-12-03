// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Lovable's own sandbox needs the wrapper's default SSR build integration.
// Disabling Nitro globally also disables it in Lovable Preview. Keep the custom
// Node server workflow only for builds outside the Lovable sandbox.
const inLovableSandbox =
  process.env["LOVABLE_SANDBOX"] === "1" || Boolean(process.env["DEV_SERVER__PROJECT_PATH"]);

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  ...(inLovableSandbox ? {} : { nitro: false }),
});
