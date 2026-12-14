/*
 * One-off migration: replace the bare global `scheduler` with the core
 * Scheduler API module.
 *
 * WHY: `scheduler?.yield?.()` throws a ReferenceError in Node (SSR / tests) —
 * optional chaining does NOT guard an undeclared identifier. 66 call sites
 * across six packages relied on it.
 *
 * Run: node scripts/migrate-scheduler.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const PKGS = ["lur.e", "fl.ui", "icon.ts"];

/** Patterns, in order. Each maps a call shape onto the core module. */
const REPLACEMENTS = [
    // `(typeof scheduler != "undefined") ? scheduler?.yield?.()?.then?.(cb) : queueMicrotask(cb)`
    {
        match: /\(typeof scheduler != "undefined"\) \? scheduler\?\.yield\?\.\(\)\?\.then\?\.\((cb)\) : queueMicrotask\(\1\)/g,
        replace: "hasSchedulerYield() ? afterYield(cb) : queueMicrotask(cb)",
        needs: ["hasSchedulerYield", "afterYield"],
    },
    // `if (typeof scheduler?.yield == "function") { scheduler?.yield?.()?.then?.(X); }`
    {
        match: /if \(typeof scheduler\?\.yield == "function"\) \{\s*\n(\s*)scheduler\?\.yield\?\.\(\)\?\.then\?\.\(([^;]*)\);\s*\n\s*\}/g,
        replace: "afterYield($2);",
        needs: ["afterYield"],
    },
    // `scheduler?.yield?.()?.then?.(X)` — the common case
    {
        match: /scheduler\?\.yield\?\.\(\)\?\.then\?\.\(/g,
        replace: "afterYield(",
        needs: ["afterYield"],
    },
    // `await new Promise(r => scheduler?.yield?.()?.then?.(() => r(true)))`
    {
        match: /scheduler\?\.yield\?\.\(\)/g,
        replace: "yieldToMain()",
        needs: ["yieldToMain"],
    },
    // `scheduler?.schedule?.(everyCb)` — not a Scheduler API method at all
    {
        match: /scheduler\?\.schedule\?\.\(/g,
        replace: "scheduleTask(",
        needs: ["scheduleTask"],
    },
];

const addImport = (source, names) => {
    if (!names.length) return source;
    const needed = names.filter((n) => !new RegExp(`\\b${n}\\b`).test(source.split("\n").slice(0, 40).join("\n")));
    if (!needed.length) return source;

    const coreImport = source.match(/import \{([^}]*)\} from "@fest-lib\/core";/);
    if (coreImport) {
        const existing = coreImport[1].split(",").map((s) => s.trim()).filter(Boolean);
        for (const name of needed) if (!existing.includes(name)) existing.push(name);
        return source.replace(coreImport[0], `import { ${existing.join(", ")} } from "@fest-lib/core";`);
    }
    return `import { ${needed.join(", ")} } from "@fest-lib/core";\n` + source;
};

let touched = 0;
for (const pkg of PKGS) {
    const files = execSync(
        `grep -rl "[^.a-zA-Z_]scheduler[?.]" ${pkg}/src --include=*.ts 2>/dev/null || true`,
        { encoding: "utf8", cwd: process.cwd() },
    ).trim().split("\n").filter(Boolean);

    for (const file of files) {
        let source = readFileSync(file, "utf8");
        const before = source;
        const used = new Set();

        for (const rule of REPLACEMENTS) {
            if (rule.match.test(source)) {
                source = source.replace(rule.match, rule.replace);
                rule.needs.forEach((n) => used.add(n));
            }
            rule.match.lastIndex = 0;
        }

        if (source === before) continue;
        source = addImport(source, [...used]);
        writeFileSync(file, source);
        touched++;
        console.log("migrated:", file);
    }
}

console.log(`\n${touched} file(s) migrated`);
