# `@fest-lib/ssre` — level 2

`modules/projects/ssr.e`. **Backend** HTML: the same `E` / `H` / `M` call shape
as LUR.E, but producing VNodes instead of DOM. Fastify + a channel.

## Self-study order

1. `src/index.ts` — the **browser-safe** entry (no `node:` builtins)
2. `src/node.ts` — the Node entry
3. `src/ssre/node/E.ts` / `H.ts` / `M.ts` — the VNode builders
4. `src/ssre/node/context.ts` — the render context
5. `src/ssre/core/store.ts` — the reactive hub
6. `src/ssre/vite/plugin.ts` — the dev middleware

## Two entries

| Entry | Use |
| --- | --- |
| `@fest-lib/ssre` | browser-safe: types, `E`/`H`/`M`, escaping, render helpers |
| `@fest-lib/ssre/node` | Node: html-dom, FS, Fastify |
| `@fest-lib/ssre/fastify` | the Fastify server |
| `@fest-lib/ssre/vite` | the Vite plugin |
| `@fest-lib/ssre/client` | the browser hydration bootstrap |

## The render context

`currentContext()` reads a module-level slot. A render that throws before
`withContext` exits leaves the context behind — the next render would read
stale ids and client slots.

## Diagnostics

`check()` reports `ssre.context-leaked` (warning) when a render context is
still current outside a render pass. `repair()` does nothing — the context
belongs to the render pass, not to the library.

## Traps

- **`ssre` must not import `lure` or `dom`** — it is backend HTML.
- The client bootstrap (`src/ssre/client/hydrate.ts`) must stay **import-free**:
  `runtimeScript()` stringifies the function to inject it into the page.
- The VNode model is separate from LUR.E's DOM model. Do not try to share code
  between them.
