# Framework integrations

LUR.E can act as a **render target** for other frameworks. All integrations
share ONE node set (`src/lure/render/nodes.ts`) — an adapter only maps its
framework's contract onto it, so there is no duplicated node behaviour.

```
src/lure/render/nodes.ts     the LUR.E node set (shared)
src/lure/astro/*             Astro islands
src/lure/svelte/renderer.ts  Svelte custom renderer
src/lure/solid/renderer.ts   Solid universal renderer
```

## Astro islands

| File | Role |
| --- | --- |
| `astro.ts` | the integration (`addRenderer`) |
| `astro-server.ts` | server entrypoint — `check` + `renderToStaticMarkup` |
| `astro-client.ts` | client entrypoint — the hydrator factory |

Subpath exports: `@fest-lib/lure/astro`, `/astro-client`, `/astro-server`.

```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import lure from "@fest-lib/lure/astro";

export default defineConfig({ integrations: [lure()] });
```

```ts
// my-component.ts
import { E, H, lureComponent } from "@fest-lib/lure";

export default lureComponent((props) =>
    E("div", { attributes: { class: props.cls } }, [H`<span>hi</span>`])
);
```

```astro
---
import MyComponent from "./my-component.ts";
---
<MyComponent cls="panel" client:load />
```

### How it works

- **`check()`** accepts only a component wrapped by `lureComponent()`
  (marker `__festLureAstro`).
- **`renderToStaticMarkup()`** runs **without a DOM**: `describeLureTree()`
  walks the LUR.E tree (a real node OR a plain `{ tag, attrs, children }`
  descriptor) and `serializeLureTree()` emits HTML. Escaping and void-element
  handling are done here.
- A component that throws renders empty instead of taking the page down.
- The island gets `data-lure-astro` only when `metadata.hydrate` is set.
- **The client hydrator REPLACES the server markup** with a fresh LUR.E tree —
  LUR.E owns the subtree, the server HTML is only the pre-hydration paint.
- `astro:unmount` removes the mounted node.

```bash
npm run test:astro   # 10 checks
```

---

## Svelte custom renderer

Subpath export: `@fest-lib/lure/svelte-renderer`.

```js
// vite.config.js
svelte({ compilerOptions: { experimental: { customRenderer: true } } })
```

```svelte
<svelte:options customRenderer="@fest-lib/lure/svelte-renderer" />
<script>
  let { speed } = $props();
  let rotation = $state(0);
</script>

<panel rotation={[0, rotation, 0]}>
  <label>text</label>
</panel>
```

`lureSvelteRenderer` is a **plain object** — `createRenderer()` from
`svelte/renderer` returns its argument unchanged (it exists for type safety), so
there is **no Svelte dependency**.

### Contract invariants

- `insert` of a **fragment** inserts its children and leaves the fragment empty
  (Svelte reuses a fragment as a temporary container).
- A node that is already in the tree is **moved**, not copied.
- `remove` is **synchronous** — LUR.E's animated `removeChild` is deliberately
  not used, because it can defer the detach behind an exit animation.
- `hasAttribute` is used by Svelte instead of a null check, so an attribute may
  be SET and still hold `null`.

### Crossings

- `embed({ host, parent })` — LUR.E content inside the DOM. Throws for a
  non-DOM host (a node of another renderer cannot be created from here).
- `host({ guest })` — DOM content inside a LUR.E tree. Throws for a non-DOM guest.

```bash
npm run test:svelte-renderer   # 42 checks (jsdom)
```

---

## Solid universal renderer

Subpath export: `@fest-lib/lure/solid-renderer`.
Optional peer: `@solidjs/universal` (never bundled).

```js
import { createRenderer } from "@solidjs/universal";
import { lureSolidOptions } from "@fest-lib/lure/solid-renderer";

export default createRenderer(lureSolidOptions);
```

`lureSolidOptions` implements the full `RendererOptions<NodeType>` contract:

| Method | Note |
| --- | --- |
| `createElement(tag, staticProps?)` | applies `staticProps` through LUR.E |
| `createTextNode` / `createSentinel` | text and invisible anchor markers |
| `replaceText` / `isTextNode` | |
| `setProperty(node, name, value, prev)` | `prev` is accepted; LUR.E writes through |
| `insertNode(parent, node, anchor?)` | a node already in the tree is MOVED |
| `removeNode` / `cleanupNodes` | synchronous |
| `getParentNode` / `getFirstChild` / `getNextSibling` | |

`createLureSolidRenderer(createRenderer?)` wires it up. It is **async** because
`@solidjs/universal` is an optional peer — pass the factory explicitly, or let
it import the package from the host.

```bash
npm run test:solid-renderer   # 32 checks (jsdom + stub factory)
```

---

## The shared node set

```ts
{ kind: "fragment" | "element" | "text" | "comment",
  name?, data?, parent, children[],
  attributes: Map<string, any>,   // raw values, never stringified
  listeners: Map<string, Set<LureListener>>,
  dom,                            // the materialised DOM node
  disposers: Array<() => void> }
```

- Element creation goes through LUR.E's `E()`, text through `T()`.
- Events go through `bindTriggerHandlers` — LUR.E's trigger modifiers
  (`once`, `debounce`, `capture`, `passive`, …) therefore work on any
  framework's event attributes.
- A reactive attribute value (one exposing `Symbol.for("@subscribe")`) is bound
  to the element, so a LUR.E ref drives the DOM from inside a Svelte / Solid
  component.
- `attachNode` / `detachNode` are **synchronous**.
