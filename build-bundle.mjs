/**
 * Bundled build for Docker / standalone runtime.
 *
 * Produces a single self-contained CommonJS file at dist/server.cjs with all
 * dependencies inlined. The Docker image ships only this file and a minimal
 * package.json, which avoids running `npm ci` inside the container — useful
 * when the build host sits behind a TLS-intercepting corporate proxy.
 */

import { build } from "esbuild";

await build({
  entryPoints: ["src/index.ts"],
  outfile: "dist/server.cjs",
  platform: "node",
  target: "node18",
  format: "cjs",
  bundle: true,
  minify: false,
  sourcemap: true,
  logLevel: "info",
});

console.log("Bundle complete → dist/server.cjs");
