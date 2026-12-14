# `@fest-lib/core` — level 0.5

`modules/projects/core.ts`. The floor: promises, refs, value helpers, grid math,
and the **diagnostics registry** every other package reports into.

## Self-study order

1. `package.json` → `exports` (only `.`, `./package.json`, `./index.js`)
2. `src/index.ts` — one `export *` per util module
3. `src/runtime/diagnostics.ts` — the registry (read this before anything else,
   it explains how the whole stack reports state)
4. `src/utils/*` — pick the module you need; they are independent

## What lives here

| Area | Symbols |
| --- | --- |
| Scheduler | `hasScheduler`, `hasSchedulerYield`, `yieldToMain`, `postTask`, `scheduleTask`, `afterYield`, `postUserBlocking`, `postUserVisible`, `postBackground`, `schedulerInfo` |
| Diagnostics | `registerDiagnostics`, `listDiagnostics`, `checkDiagnostics`, `checkAllDiagnostics`, `formatDiagnostics`, `summarizeDiagnostics`, `onDiagnosticEvent`, `emitDiagnosticEvent`, `diagnosticEvents`, `clearDiagnosticEvents` |
| Value helpers | `getValue`, `hasValue`, `isVal`, `isPrimitive`, `isNotEqual`, `isCanJustReturn`, `isCanTransfer`, `deref`, `unwrap` |
| Collections | `getOrInsert`, `getOrInsertComputed`, `GET_OR_CACHE`, `cachedPerFile`, `objectAssign`, `deepOperateAndClone`, `deepClone` |
| Promises | `Promised`, `PromiseTry`, `allSettledKeyed`, `allKeyed`, `AsyncQueue`, `createDeferred`, `withTimeout` |
| Reactivity glue | `callByProp`, `callByAllProp`, `$avoidTrigger`, `$triggerLock`, `bindCtx`, `bindEvent` |
| Env | `isBrowser`, `isWorker`, `installDomConstructorPolyfills` |
| Grid / orient | `cvt_cs_to_os`, `clampDimension`, `getSpan`, `redirectCell`, … |
| Channels | `ChannelRegistry`, `ChannelHealthMonitor`, `createChannelProxy` |

## Diagnostics registry — the contract

```ts
registerDiagnostics({
    package: "@fest-lib/x",
    version?: string,
    check(): FestIssue[] | Promise<FestIssue[]>,   // read-only
    repair?(): FestRepairResult | Promise<…>,      // opt-in, only what the package owns
    inspect?(): Record<string, unknown> | Promise<…>,
});
```

- The registry lives on `globalThis[Symbol.for("fest.diagnostics.registry")]`
  — several copies of a package share ONE registry.
- Re-registering a package name **replaces** the entry (hot reload).
- `check()` / `repair()` / `inspect()` **never throw**: a broken package must
  not take the diagnostics of the others down.
- Events are a bounded ring buffer (`MAX_EVENTS = 500`).

## Scheduler API — the stack-wide yield

`src/runtime/scheduler.ts`. **Never read the bare global `scheduler`** — it does
not exist in Node, and `scheduler?.yield?.()` throws a ReferenceError before
optional chaining can help (optional chaining does not guard an undeclared
identifier). 66 call sites used to do exactly that.

```ts
afterYield(cb);              // the old `scheduler?.yield?.()?.then?.(cb)`
yieldToMain();               // Promise<void>
await postTask(cb, { priority: "background", delay: 0, signal });
scheduleTask(cb);            // fire-and-forget, never rejects into the caller
postUserBlocking(cb) / postUserVisible(cb) / postBackground(cb);
schedulerInfo();             // what this platform actually provides
```

Fallback chains:

- `yieldToMain` — `scheduler.yield()` → `MessageChannel` → `setTimeout(0)`.
  MessageChannel comes before setTimeout because a nested `setTimeout(0)` is
  clamped to 4 ms, which adds up in a render loop.
- `postTask` — `scheduler.postTask()` → by priority: `user-blocking` on a
  microtask, `user-visible` on a message/timer task, `background` on
  `requestIdleCallback`. An aborted signal rejects with an `AbortError`.

## Traps

- `noEmit: true` in `tsconfig.json` — declarations come from
  `tsconfig.types.json` only.
- `installDomConstructorPolyfills()` runs at import and stubs `HTMLElement`,
  `Node`, `CSSStyleRule`, … when they are missing (service workers). It is a
  no-op in a browser.
- `src/deprecated/GridItemUtils-AI-gen.ts` is an orphan with broken imports —
  it breaks `tsc` but is not imported by anything. `build:types` tolerates it.
