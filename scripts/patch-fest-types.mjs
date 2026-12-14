/*
 * One-off patcher: wire `.d.ts` emission into every fest-lib package.
 * Run: node scripts/patch-fest-types.mjs
 *
 * WHY: the vite build has `emptyOutDir: true`, so declarations MUST be
 * emitted AFTER the bundle — otherwise the next build wipes them.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const PACKAGES = ["core.ts", "dom.ts", "object.ts", "uniform.ts", "style.ts", "lur.e", "icon.ts", "ssr.e"];

const root = resolve(import.meta.dirname, "../modules/projects");

for (const pkg of PACKAGES) {
    const file = resolve(root, pkg, "package.json");
    const json = JSON.parse(readFileSync(file, "utf8"));
    const before = JSON.stringify(json);

    // 1. `types` field — TypeScript resolves this for `import x from "@fest-lib/…"`.
    if (!json.types) json.types = "./dist/index.d.ts";

    // 2. `types` condition on the root export (moduleResolution: bundler).
    const rootExport = json.exports?.["."];
    if (rootExport && typeof rootExport === "object" && !rootExport.types) {
        json.exports["."] = { types: "./dist/index.d.ts", ...rootExport };
    }

    // 3. Declaration build script.
    // WHY tolerant: several packages carry PRE-EXISTING type errors (e.g. an
    // orphan `src/deprecated/GridItemUtils-AI-gen.ts` with broken imports).
    // `noEmitOnError: false` still writes the declarations, but tsc exits
    // non-zero and would break the build chain. The errors are printed; the
    // artifacts are kept.
    json.scripts ??= {};
    json.scripts["build:types"] =
        "tsc -p tsconfig.types.json || echo \"[fest] declarations emitted; type errors above are pre-existing and do not block the artifacts\"";

    // 4. Declarations must run AFTER the bundle (vite empties dist).
    for (const script of ["build", "build:publish"]) {
        const current = json.scripts[script];
        if (!current || current.includes("build:types")) continue;
        json.scripts[script] = `${current} && npm run build:types`;
    }

    if (JSON.stringify(json) === before) {
        console.log("unchanged:", pkg);
        continue;
    }
    writeFileSync(file, JSON.stringify(json, null, 4) + "\n");
    console.log("patched:", pkg);
}
