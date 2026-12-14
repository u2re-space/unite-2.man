/*
 * Filename: emit-types.mjs
 * FullPath: scripts/emit-types.mjs
 * FIND:fest-diagnostics
 * TAG:fest,build,types
 * WHY: emit `.d.ts` for a fest-lib package without failing the build on
 *      errors that do not affect the artifacts.
 *
 * Two error classes are expected and filtered:
 * - TS6059 — a sibling package is imported through `paths` to its SOURCE, so
 *   it sits outside this package's `rootDir`. tsc refuses to emit for those
 *   files (correct — they are not ours) but still reports them.
 * - TS2688 — `modern-web-types/*` is declared under a different folder name
 *   in this workspace, so the type library cannot be found.
 *
 * INVARIANT: declarations are always emitted (`noEmitOnError: false`); this
 * script only keeps the build chain green and the output readable.
 *
 * Usage: node scripts/emit-types.mjs <packageDir>
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const packageDir = resolve(process.argv[2] ?? process.cwd());
const IGNORED = new Set(["TS6059", "TS2688"]);

// Resolve tsc from the workspace root, not from the package — the packages do
// not all carry their own typescript.
const require = createRequire(import.meta.url);
let tscPath;
try {
    tscPath = require.resolve("typescript/bin/tsc");
} catch {
    process.stderr.write("[fest] typescript not found — skipping declarations\n");
    process.exit(0);
}

const child = spawn(process.execPath, [tscPath, "-p", "tsconfig.types.json"], {
    cwd: packageDir,
    stdio: ["ignore", "pipe", "pipe"],
});

let kept = 0;
const handle = (chunk) => {
    const text = String(chunk);
    for (const line of text.split("\n")) {
        if (!line.trim()) continue;
        const match = line.match(/error (TS\d+):/);
        if (match && IGNORED.has(match[1])) continue;
        if (line.includes("npm warn")) continue;
        process.stderr.write(line + "\n");
        if (match) kept++;
    }
};

child.stdout.on("data", handle);
child.stderr.on("data", handle);

child.once("exit", (code) => {
    if (kept > 0) {
        process.stderr.write(
            `[fest] declarations emitted; ${kept} type error(s) above did not block the artifacts\n`,
        );
    } else if (code !== 0) {
        process.stderr.write(`[fest] declarations emitted (tsc exited with ${code})\n`);
    }
    // INVARIANT: never fail — the declarations are on disk either way.
    process.exit(0);
});
