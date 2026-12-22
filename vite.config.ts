// @lovable.dev/vite-tanstack-config already includes the following - do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { build } from "esbuild";
import { buildSourceChanges, buildSourceCommit } from "./scripts/build-source-commit.mjs";
import { sourceFingerprint } from "./scripts/source-fingerprint.mjs";

const provenance = buildSourceCommit();

export default defineConfig({
  vite: {
    plugins: [
      {
        name: "bulk-worker-bundle",
        resolveId(id) {
          if (id === "virtual:sor-bulk-worker") return "\0" + id;
        },
        async load(id) {
          if (id !== "\0virtual:sor-bulk-worker") return;
          const result = await build({
            entryPoints: ["src/lib/bulk.worker.ts"],
            bundle: true,
            format: "esm",
            platform: "browser",
            target: "es2022",
            write: false,
            minify: true,
            legalComments: "inline",
            metafile: true,
          });
          for (const path of Object.keys(result.metafile.inputs)) this.addWatchFile(path);
          return "export default " + JSON.stringify(result.outputFiles[0].text);
        },
      },
    ],
    define: {
      __SOR_SOURCE_FINGERPRINT__: JSON.stringify(sourceFingerprint()),
      __SOR_SOURCE_COMMIT__: JSON.stringify(provenance.commit),
      __SOR_SOURCE_COMMIT_STATUS__: JSON.stringify(provenance.status),
      __SOR_SOURCE_CHANGES__: JSON.stringify(buildSourceChanges()),
    },
  },
  // The MCP routes are committed and owned here so raw input can be checked
  // before the SDK strips unknown tool arguments.
});
