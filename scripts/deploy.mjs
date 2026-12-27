#!/usr/bin/env node
/**
 * Deploy ready PWA builds from runtime/fastify/apps into Portfolio/apps.
 *
 * Layout:
 *   <target>/shell      → CWSP-shell (served at /apps/)
 *   <target>/document   → CWSP-document
 *   <target>/explorer   → CWSP-explorer
 *   <target>/process    → CWSP-process
 *   <target>/calendar   → CWSP-calendar
 *   <target>/transfer   → CWSP-transfer
 *
 * Usage:
 *   node scripts/deploy.mjs [--target /home/u2re-dev/Portfolio/apps] [--build] [--dry-run]
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_TARGET = "/home/u2re-dev/Portfolio/apps";
const APPS = [
    { name: "shell", source: "runtime/fastify/apps/main" },
    { name: "document", source: "runtime/fastify/apps/cw-markdown" },
    { name: "explorer", source: "runtime/fastify/apps/cw-explorer" },
    { name: "process", source: "runtime/fastify/apps/workcenter" },
    { name: "calendar", source: "runtime/fastify/apps/calendar" },
    { name: "transfer", source: "runtime/fastify/apps/cwsp-control" }
];

const parseArgs = (argv) => {
    const out = { target: process.env.PORTFOLIO_APPS_DIR || DEFAULT_TARGET, dryRun: false, build: false, help: false };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === "--dry-run") out.dryRun = true;
        else if (arg === "--build") out.build = true;
        else if (arg === "--help" || arg === "-h") out.help = true;
        else if (arg === "--target") out.target = argv[++i];
        else if (arg.startsWith("--target=")) out.target = arg.slice("--target=".length);
        else throw new Error(`Unknown option: ${arg}`);
    }
    return out;
};

const usage = `Deploy ready PWA apps to Portfolio/apps

Usage:
  node scripts/deploy.mjs [--target <dir>] [--build] [--dry-run]

Options:
  --build    rebuild runtime/fastify/apps first (npm run build:vds-apps --prefix runtime/fastify)
  --dry-run  print the deploy plan without writing files

Defaults:
  target: ${DEFAULT_TARGET} (env PORTFOLIO_APPS_DIR)
`;

const main = () => {
    const { target, dryRun, build, help } = parseArgs(process.argv.slice(2));
    if (help) {
        console.log(usage);
        return;
    }
    if (!target || !path.isAbsolute(target) || path.resolve(target) === path.parse(target).root) {
        throw new Error(`Invalid target directory: ${target}`);
    }
    if (build) {
        console.log("[deploy] rebuilding PWA apps...");
        const result = spawnSync("npm", ["run", "build:vds-apps", "--prefix", "runtime/fastify"], {
            cwd: REPO_ROOT,
            stdio: "inherit",
            shell: process.platform === "win32"
        });
        if (result.status !== 0) {
            throw new Error(`PWA build failed with exit code ${result.status ?? "unknown"}`);
        }
    }

    const resolvedTarget = path.resolve(target);
    const parentDir = path.dirname(resolvedTarget);
    if (!fs.existsSync(parentDir)) {
        throw new Error(`Target parent directory does not exist: ${parentDir}`);
    }

    const plan = APPS.map((app) => {
        const source = path.join(REPO_ROOT, app.source);
        const indexPath = path.join(source, "index.html");
        if (!fs.existsSync(indexPath) || !fs.statSync(indexPath).isFile()) {
            throw new Error(`Missing built PWA at ${app.source} (expected ${indexPath})`);
        }
        return { ...app, source, destination: path.join(resolvedTarget, app.name) };
    });

    for (const item of plan) {
        console.log(`${dryRun ? "[dry-run] " : ""}${item.source} -> ${item.destination}`);
    }
    if (dryRun) return;

    fs.mkdirSync(resolvedTarget, { recursive: true });
    const stageDir = fs.mkdtempSync(path.join(parentDir, ".apps-deploy-"));
    const deployed = [];
    try {
        for (const item of plan) {
            // INVARIANT: stage real files even when runtime/fastify/apps entries are symlinks.
            fs.cpSync(item.source, path.join(stageDir, item.name), {
                recursive: true,
                force: true,
                dereference: true
            });
        }
        for (const item of plan) {
            const backup = path.join(stageDir, `.backup-${item.name}`);
            const hadExisting = fs.existsSync(item.destination);
            if (hadExisting) {
                fs.renameSync(item.destination, backup);
            }
            try {
                fs.renameSync(path.join(stageDir, item.name), item.destination);
            } catch (error) {
                if (hadExisting && fs.existsSync(backup)) fs.renameSync(backup, item.destination);
                throw error;
            }
            deployed.push({ ...item, backup, hadExisting });
        }
        for (const item of deployed) {
            if (item.hadExisting) fs.rmSync(item.backup, { recursive: true, force: true });
        }
        console.log(`Deployed ${plan.length} PWA apps to ${resolvedTarget}`);
    } catch (error) {
        for (const item of deployed.reverse()) {
            try {
                if (fs.existsSync(item.destination)) fs.rmSync(item.destination, { recursive: true, force: true });
                if (item.hadExisting && fs.existsSync(item.backup)) fs.renameSync(item.backup, item.destination);
            } catch {
                /* best-effort rollback */
            }
        }
        throw error;
    } finally {
        fs.rmSync(stageDir, { recursive: true, force: true });
    }
};

try {
    main();
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
