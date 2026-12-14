# `@fest-lib/dom` — level 1

`modules/projects/dom.ts`. Viewport, orientation, zoom, DOM patches, the custom
attributes polyfill — and a barrel that re-exports all of `@fest-lib/style-lib`.

## Self-study order

1. `src/index.ts` — note the two **side-effect imports** (`./agate/Viewport`,
   `./runtime/diagnostics`) and the `export * from "@fest-lib/style-lib"`
2. `src/agate/*` — viewport / zoom / measure / detect
3. `src/mixin/*` — `Mixins` (custom attributes), `Observer`, `Handler`, `Store`
4. `src/runtime/diagnostics.ts` — patch state

## Global patches — the whole risk surface

| Patch | Installed | Undo |
| --- | --- | --- |
| `Element.prototype.scrollIntoView` (IME) | only on a Capacitor host | `restoreImeScrollIntoView()` |
| Custom Attributes polyfill (`Element.prototype.attributes`, `Document.prototype.createAttribute`, …) | lazily, on `getCustomAttributes()` / `apply()` | not reversible |

`apply()` **refuses** to install when a partial native API is present.

## Diagnostics

```ts
await checkDiagnostics("@fest-lib/dom");
```

Reports `dom.scroll-into-view-leaked` (error, repairable) when the IME patch is
installed on a non-Capacitor host — `repair()` removes it.

`inspect()` returns `{ hasDom, scrollIntoViewPatched, capacitorHost,
customAttributesNative, customAttributesPolyfilled }`.

## Key exports

- **Viewport** — `ensureViewportTracking`, `whenAnyScreenChanges`, `getAvailSize`,
  `readVirtualKeyboardHeightPx`, `updateVP`
- **Zoom** — `zoomOf`, `fixedClientZoom`, `unfixedClientZoom`
- **Measure** — `measureText`, `measureInputInFocus`, `computeCaretPosition`
  (the canvas context is created **lazily** — importing the package must not
  touch the DOM)
- **Observe** — `observeBySelector`, `observeAttribute`, `observeAttributeBySelector`,
  `observeContentBox`, `observeBorderBox`
- **Handlers** — `handleAttribute`, `handleProperty`, `handleHidden`,
  `handleDataset`, `handleStyleChange`, `addEvent`, `removeEvent`
- **Mixins** — `registerMixin`, `reflectMixins`, `getCustomAttributes`,
  `createCustomAttribute`, `isSupported`, `isPolyfilled`

## Traps

- `src/index.ts` re-exports `@fest-lib/style-lib` — a name collision with
  `style-lib`'s own barrel. `handleStyleChange` / `bindWith` are deliberately
  **not** exported by `style-lib` so `dom` owns them.
- `src/polyfill/createElement.mjs` was a global `document.createElement` patch.
  It was unused and has been **deleted** — do not reintroduce it.
- `Mixin.ts` patches `Element.prototype.attributes` when the polyfill installs.
  Any other library wrapping that getter will fight it.
- `createElementVanilla("div.foo#bar")` parses selector-ish syntax — it is not
  a plain `createElement`.
