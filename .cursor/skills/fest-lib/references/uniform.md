# `@fest-lib/uniform` — level 1

`modules/projects/uniform.ts`. Cross-context messaging (worker, port,
BroadcastChannel, WebSocket, Chrome, Atomics, WebRTC) plus transparent RPC.

## Self-study order

1. `src/index.ts` → `src/newer/index.ts` — the real barrel
2. `src/newer/next/types/Interface.ts` — `ChannelMessage`, `WReflectAction`
3. `src/newer/core/RequestHandler.ts` — **the wire format** (read before the proxies)
4. `src/newer/next/channel/UnifiedChannel.ts` — the primary channel
5. `src/newer/next/proxy/Proxy.ts` — remote proxy
6. `src/newer/next/observable/Reactive.ts` — the object.ts bridge

## The wire format — most important contract

```
set:  path = path to the PARENT,  args = [prop, value]
get:  path = path to the PARENT,  args = [prop]
deleteProperty:  path = FULL path,  args = []
```

Both handlers also accept the legacy shape (`path` = full path, `args` = one
element) — a single-element `args` means the property name is the last path
segment.

Getting this wrong writes the **value** to a property named after the value
(`Cannot create property '42' on number '1'`).

## Remote changes wake local reactivity

A remote `set` writes **through the exposed object's own proxy**, so
`@fest-lib/object` `affected()` sees a normal `set` trigger (with `oldValue`).
The write must NOT go through `writeByPath` — that replaces the DataBase slot
and would swap the observable for a raw object.

For plain (non-observable) objects the change is surfaced through
`onRemoteChange()`.

```ts
import { onRemoteChange, bindRemoteChanges, applyRemoteChange } from "@fest-lib/uniform";

onRemoteChange(state, (change) => …);   // explicit channel
channel.bindRemote(state, "remote", { props: ["count"] }); // two-way
```

`bindRemoteChanges` sends local changes to the remote and applies incoming
ones; an echo guard stops a remote change from being sent back.

## The object.ts bridge

`Reactive.ts` exposes `Symbol.for("@subscribe")` on `Observable`,
`ChannelSubject` and `ChannelObservable`, so `affected(uniformObservable, cb)`
works with **no import of object.ts**. `makeReactive()` bridges any object with
a `subscribe()` method.

## SSR safety

`self` is absent in Node. It is read through `globalThis` in
`detectTransportType`, `detectContextType`, `TransportCore`, `UnifiedChannel`,
`Worker`, `Invoker` and `ServiceWorkerHost`.

The `WorkerContext` is **lazy** — importing the package creates nothing;
`workerContext` is a proxy that constructs on first use.

## Diagnostics

`inspect()` returns `{ executionContext, remoteBindings, remoteChangeListeners,
workerContext }`. `check()` reports registered remote bindings / listeners
(info) so a leaked binding is visible.

## Tests

```bash
npm run test:node           # existing suite (10 tests)
npm run test:reactive       # object.ts bridge (9)
npm run test:remote-set     # wire format + reactivity (11)
npm run test:remote-channel # full proxy → channel → handler cycle (3)
```
