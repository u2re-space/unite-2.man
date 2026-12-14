# `@fest-lib/object` — level 1

`modules/projects/object.ts`. The reactivity core: `observe()` wraps a value in
a proxy, `affected()` subscribes, refs are `{ value }` containers.

## Self-study order

1. `src/index.ts` — the barrel; note what is **not** exported (see traps)
2. `src/wrap/Symbol.ts` — **read this first**: every protocol symbol lives here
3. `src/core/Subscript.ts` — the registry + batching
4. `src/core/Mainline.ts` — `affected` / `effect` / `iterated`
5. `src/core/Primitives.ts` — `observe` / refs
6. `src/core/Specific.ts` — the proxy handlers per collection type

## The observable protocol (what other packages duck-type on)

All keys are `Symbol.for`, so a foreign package can speak the protocol without
importing object.ts:

| Symbol | Meaning |
| --- | --- |
| `@subscribe` | `$affected` — `(cb, prop?, options?) => disposer`. **`affected()` finds this first.** |
| `@registry` | `$registryKey$` — the target's `Subscript` (`trigger(name, value, oldValue, op)`) |
| `@extract` | `$extractKey$` — the raw target behind a proxy |
| `@trigger` | `$trigger` — manual trigger on a ref |
| `@trigger-lock` | suppresses the automatic trigger during a write |
| `@value` | the stored value of a ref |
| `@realProp` | the source slot a `propRef` mirrors |
| `observable` | `Symbol.observable` — `compatible()` returns a WICG Observable |

`isObservable(target)` is true when the target carries `@extract` or
`@subscribe`, or when it has a registry entry.

## `affected()` dispatch order

```
1. obj[$affected] is a function          → call it directly
2. specializedSubscribe has obj          → the cached adapter
3. isObservable(wrapped)                 → subscribeDirectly / subscribePaired /
                                            subscribeThenable / subscribeInput
4. otherwise                             → one-shot initial call (NO live subscription)
```

**Branch 4 is the trap**: `affected(plainObject, cb)` fires once and never
again. A plain object has no reactivity — wrap it with `observe()` first.

## Trigger names

`set` · `add` · `delete` · `invalidate` · `manual` · `custom` · `resolved` ·
`setAll` · `addAll` · `deleteAll` · `initial`. Legacy aliases (`setter`,
`@set`, …) are normalised. A filter of `*` / `all` matches everything.

`affected()` fires an **initial** event by default; `effect()` does not.

## Diagnostics

`inspect()` reports whether the shared registries exist and how many
`globalEffectListeners` are registered. It reads the registries through their
`Symbol.for` keys — it reports the state across package copies.

## Traps

- `globalEffectListeners` are never cleaned up automatically — drop them with
  the disposer `effectGlobally()` returns.
- `$triggerLock` is what `propRef` / `wrapRef` use to stop a write from
  echoing back. Do not clear it from outside.
- The barrel exports **types only** from `Subscript` — `subscriptRegistry` is
  not public. Reach it through `Symbol.for("object.ts@subscriptRegistry")`.
- `npm run test:node` has a **pre-existing** failure on `main`:
  `array mutations emit normalized add, set, and delete events`.
