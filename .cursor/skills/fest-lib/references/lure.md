# `@fest-lib/lure` — level 2

`modules/projects/lur.e`. Reactive DOM: `E` (element), `H` (hyperscript),
`M` (mapped), `Q` (query proxy), `T` (text), plus triggers, overlays, drag,
forms, and the framework integrations.

## Self-study order

1. `src/index.ts` — note the side-effect diagnostics import and the `export *`
   from `@fest-lib/style-lib`
2. `src/lure/node/Bindings.ts` — `E()`
3. `src/lure/context/Utils.ts` — `getNode` / `appendChild` / `removeChild` /
   `T` / **the DOM patch**
4. `src/lure/node/Queried.ts` — the `Q` proxy handler
5. `src/lure/node/Mapped.ts` — `M`
6. `src/lure/misc/Syntax.ts` — `H` / `html` / `htmlBuilder`

## The DOM model

```ts
E("div", { attributes, properties, classList, style, on, rules }, children) → Q(element)
H`<span>${value}</span>`   → a real node / DocumentFragment
M(collection, mapper, parent) → reactive children
Q(selector, host, index, direction) → a Proxy over the host
T(value)  → a text node (a comment for null)
```

`Q` returns a **Proxy**, not an element — the real node is under `.element`.
Anything that hands a `Q` result to a native DOM API needs the DOM patch.

## The DOM patch — opt-in

`installLurDOMPatch()` replaces `append`, `prepend`, `before`, `after`,
`replaceWith`, `replaceChildren`, `appendChild`, `removeChild`, `insertBefore`,
`replaceChild`, `insertAdjacentElement` and `moveBefore` on
`HTMLElement.prototype` so LUR.E proxies can be passed to native APIs.

- **Not installed on import** — a page that mixes LUR.E with another framework
  must not get it.
- `installLurDOMPatch()` / `uninstallLurDOMPatch()` / `isLurDOMPatchInstalled()`
  are exported from the barrel.
- It keeps the original descriptors, so the uninstall restores the pristine
  prototype.

## JSX

The runtime is `@fest-lib/lure/src/lure/node/jsx-runtime`. It exports
`jsx` / `jsxs` / `jsxDEV` / `createElement` / `Fragment`.

**It does not publish globals.** The classic transform is opt-in:

```ts
import { installJsxGlobals } from "@fest-lib/lure/src/lure/node/jsx-runtime";
const dispose = installJsxGlobals(); // globalThis.createElement / Fragment / render
```

Publishing them unconditionally collided with React / Preact / Solid.

## Integrations

See `references/integrations.md` for the Astro islands and the Svelte custom
renderer.

## Diagnostics

```ts
await checkDiagnostics("@fest-lib/lure");
```

Reports `lure.dom-patch-installed` (warning, repairable — `repair()` removes
it) and `lure.no-document` (info) on a server. `inspect()` returns the cache
presence (`lure.existsQueries`, `lure.alreadyUsed`, `lur.e@propStore`,
`lur.e@CSM`) and the patch flag.

## Traps

- `Q` caches proxies per host in a `globalThis` WeakMap keyed by
  `Symbol.for("lure.existsQueries")` — the cache is **rebound on module load**
  so a hot update drops stale handlers.
- `E()` returns `Q(element)`, not the element.
- `H` uses `DOMParser`, so it needs a DOM — it is not SSR-safe.
- The `element` getter of a host-element `Q` (null selector) returns the host
  itself; a selector `Q` may return a DocumentFragment.

## Tests

```bash
npm test   # linker, interaction, placement, overlay-host, trigger-core,
           # form-binding, astro, svelte-renderer
```
