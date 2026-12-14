// Build command for Hostinger (`npm run build:hostinger`). Their servers have glibc 2.28, too old for Next's native compiler.
// Next then falls back to its WebAssembly compiler, which cannot load next.config.ts and cannot run Turbopack.
// So: bundle the config to next.config.mjs (Next reads it before the .ts file), then build with webpack.
// Vercel and Cloudflare keep using their own build commands.
import { spawnSync } from "node:child_process";
import { build } from "esbuild";

await build({
  entryPoints: ["next.config.ts"],
  outfile: "next.config.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
});

const result = spawnSync("next", ["build", "--webpack"], { stdio: "inherit" });
process.exit(result.status ?? 1);
