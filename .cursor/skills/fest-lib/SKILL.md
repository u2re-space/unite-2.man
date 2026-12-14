---
name: fest-lib
description: >-
  Agent operating skill for the Fest library stack (modules/projects):
  @fest-lib/core, dom, object, uniform, style-lib, lure, icon, ssre.
  Use when reading, modifying, debugging, repairing or learning any of these
  packages — including "how does X work", "why is X broken", "what does X
  export", building/publishing them, or wiring a framework integration
  (Astro islands, Svelte custom renderer, object.ts reactivity).
  Encodes the hierarchy, the self-study protocol, the runtime diagnostics API,
  the build contract, and the traps that cost the most time.
---

# Fest-Lib Agent Skill

Eight interlocking libraries in `modules/projects/`. They are **not** independent:
each one is layered on the ones below, they share global registries through
`Symbol.for`, and a change in one usually ripples into the others.

## 1. Hierarchy — import direction is law

```
0.5  core            @fest-lib/core
1    dom · object · uniform · veela
2    lure · ssre · icon · image
2.5  style-lib       @fest-lib/style-lib
3    fl-ui · subsystem
3.5  views · 3.6 shells · 4 apps
```

**Imports only go upward.** A lower layer never imports a higher one.
`ssre` is backend HTML and must not import `lure` or `dom`.

`style-lib` sits at 2.5 but is re-exported by `dom` (level 1) — that cycle is
deliberate and load-bearing; do not "fix" it.

## 2. Self-study protocol — how to learn a package

Never read a package top-to-bottom. Work outside-in:

1. **Surface** — `package.json` → `exports`, `main`, `types`. This is the real API.
2. **Barrel** — `src/index.ts`. Every `export *` line is a module you can open.
3. **Types** — `dist/index.d.ts` (now emitted). Read this instead of the sources
   when you only need the signatures; it carries the JSDoc too.
4. **Hubs** — the file header carries `FIND:<tag>` / `TAG:a,b`. Resolve a tag in
   `.progress/MAP.json` → read only those paths. Grep `FIND:` only if MAP misses.
5. **Invariants** — search the file for `INVARIANT:` / `WHY:` / `COMPAT:`.
   These are the contracts; the code below them is the implementation.
6. **Live state** — `diagnose()` (section 4) tells you what is actually
   installed, patched and cached in the running app.

Budget: surface + barrel + `.d.ts` is usually enough to answer "what does it do".

## 3. Per-package references

| Package | Role | Reference |
| --- | --- | --- |
| `@fest-lib/core` | promises, refs, grid, **diagnostics registry** | `references/core.md` |
| `@fest-lib/dom` | viewport, DOM patches, custom attributes | `references/dom.md` |
| `@fest-lib/object` | reactivity: `observe` / `affected` / refs | `references/object.md` |
| `@fest-lib/uniform` | cross-context channels + RPC | `references/uniform.md` |
| `@fest-lib/style-lib` | CSS-in-JS, adopted sheets, CSSOM | `references/style-lib.md` |
| `@fest-lib/lure` | reactive DOM `E`/`H`/`M`/`Q`, integrations | `references/lure.md` |
| `@fest-lib/icon` | `<ui-icon>` + OPFS cache | `references/icon.md` |
| `@fest-lib/ssre` | backend HTML `E`/`H`/`M` | `references/ssre.md` |

Framework integrations: `references/integrations.md` (Astro islands, Svelte
custom renderer).

## 4. Diagnostics — the runtime introspection API

Every package registers into a **shared** registry on `globalThis` under
`Symbol.for("fest.diagnostics.registry")`. Several copies of a package share
one registry, so the state you read is the state the app runs on.

```ts
import {
    listDiagnostics, checkDiagnostics, checkAllDiagnostics,
    formatDiagnostics, onDiagnosticEvent, diagnosticEvents,
} from "@fest-lib/core";

listDiagnostics();                       // → ["@fest-lib/dom", "@fest-lib/lure", …]
await checkDiagnostics("@fest-lib/dom"); // { issues, inspect }
await checkAllDiagnostics();             // every package
await checkAllDiagnostics({ repair: true }); // + run repair(), re-check
formatDiagnostics(await checkAllDiagnostics()); // compact text for an agent
onDiagnosticEvent((e) => console.log(e));      // live event stream
```

`check()` is read-only and may be async. `repair()` is opt-in and only fixes
what the package owns. `inspect()` returns raw state (caches, patch flags).

**Use this first when an app misbehaves** — a leaked `Element.prototype` patch
or an emptied adopted stylesheet is invisible in the code but obvious here.

## 5. Build contract

```bash
cd modules/projects/<pkg>
npm run build:publish   # vite bundle + .d.ts + external source maps
npm run build:types     # declarations only
npm test                # package-specific suites
```

- `dist/<name>.js` — the bundle. **Never** has an inline source map; the map is
  the separate `dist/<name>.js.map` (`sourceMappingURL` points at it).
- `dist/index.d.ts` — declarations, mirrored from `src/`.
- `build:types` runs `scripts/emit-types.mjs`. It filters two expected error
  classes (`TS6059` cross-package source imports, `TS2688` type-library naming)
  and **never fails the build** — declarations are emitted regardless
  (`noEmitOnError: false`). Real type errors are still printed.
- vite uses `emptyOutDir: true`, so **declarations must run after the bundle**.

## 6. Traps that cost the most time

- **Global registries are `Symbol.for` keyed.** Two copies of a package share
  caches and patch state on purpose. Never switch one to a local symbol.
- **`lur` patches `HTMLElement.prototype`** (`append`, `appendChild`, …). It is
  **not** installed on import — `installLurDOMPatch()` opts in,
  `uninstallLurDOMPatch()` removes it. A leaked patch breaks other frameworks.
- **`lur` does not publish JSX globals.** `globalThis.createElement` /
  `Fragment` / `render` belong to whichever runtime the page uses; install them
  deliberately with `installJsxGlobals()`.
- **`uniform` wire format.** `set` is `path` = path to the PARENT,
  `args` = `[prop, value]`. Getting this wrong writes the value to a property
  named after the value.
- **A remote `set` must wake local reactivity.** The write goes through the
  exposed object's own proxy so `object.ts` `affected()` fires.
- **Never read the bare global `scheduler`.** It does not exist in Node —
  `scheduler?.yield?.()` throws a ReferenceError before optional chaining
  helps. Use `afterYield` / `yieldToMain` / `postTask` from `@fest-lib/core`.
- **SSR safety.** Any bare `self` / `document` / `CSS` reference throws in
  Node. Read globals through `globalThis` and guard.
- **`dom` installs a custom-attributes polyfill lazily** — only on
  `getCustomAttributes()` / `apply()`, never on import.
- **Icon caches are LRU-capped.** `imageElementCache` holds DECODED bitmaps
  (~1 MB each at 512×512) and is capped at 64 — do not raise it casually.
- **Close every `ImageBitmap`.** A decoded bitmap holds a full-size GPU
  allocation until `close()`; a wallpaper change leaked one before.

## 7. Verification

Run the package's own suite — never claim a monorepo build passed.

```bash
cd modules/projects/lur.e      && npm test   # linker, interaction, placement, overlay-host,
                                             # trigger-core, form-binding, astro, svelte-renderer
cd modules/projects/uniform.ts && npm test   # node, deno, browser, reactive, remote-set, remote-channel
cd modules/projects/style.ts   && npm run test:animation && npm run test:cssom
cd modules/projects/object.ts  && npm run test:node
```

`object.ts` has a pre-existing failure on `main`
(`array mutations emit normalized add, set, and delete events`) — not yours.

## 8. Progress

Read `.progress/CURRENT.json` before starting; write `lastDone` / `next` after
a meaningful turn. Add new hubs to `.progress/MAP.json` under `tags`.
