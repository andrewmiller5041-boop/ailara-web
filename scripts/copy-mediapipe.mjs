// Copies the MediaPipe WASM runtime from node_modules into public/ so it is
// served from our own origin (no third-party CDN at runtime). Runs before
// `dev` and `build` (see package.json). The output is gitignored — it is
// regenerated from the pinned @mediapipe/tasks-vision version on every build.
import { cpSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const dest = join(root, "public", "mediapipe", "wasm");

// FilesetResolver.forVisionTasks() defaults to the non-"module" build.
const FILES = ["vision_wasm_internal.js", "vision_wasm_internal.wasm"];

mkdirSync(dest, { recursive: true });
for (const f of FILES) {
  const from = join(src, f);
  if (!existsSync(from)) {
    console.error(`[copy-mediapipe] missing ${from} — run npm install`);
    process.exit(1);
  }
  cpSync(from, join(dest, f));
}
console.log(`[copy-mediapipe] copied ${FILES.length} files to public/mediapipe/wasm`);
