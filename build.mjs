/**
 * Fast build script using esbuild.
 * Transpiles src/ to dist/ without full type-checking (use `npm run typecheck`
 * for type validation).   esbuild is used here because the full @azure/cosmos
 * v4 type tree causes the TypeScript compiler to exhaust the Node.js heap.
 */

import { build } from "esbuild";
import { readdirSync, statSync } from "fs";
import { join, relative } from "path";

const SRC = "src";
const OUT = "dist";

/** Recursively collect all .ts files (excluding .d.ts). */
function collectTs(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((e) => {
    const fullPath = join(dir, e.name);
    if (e.isDirectory()) return collectTs(fullPath);
    if (e.name.endsWith(".ts") && !e.name.endsWith(".d.ts")) return [fullPath];
    return [];
  });
}

const entryPoints = collectTs(SRC);

console.log(`Building ${entryPoints.length} TypeScript files → ${OUT}/`);

await build({
  entryPoints,
  outdir: OUT,
  platform: "node",
  target: "node18",
  format: "cjs",
  bundle: false, // keep individual files (mirroring tsc output)
  sourcemap: true,
  logLevel: "info",
});

console.log("Build complete.");
