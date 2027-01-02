# `@fest-lib/icon` — level 2

`modules/projects/icon.ts`. The `<ui-icon>` custom element plus an OPFS-backed
icon cache.

## Self-study order

1. `src/index.ts` — the default export is the element class
2. `src/loader/Phosphor.ts` — `UIPhosphorIcon`
3. `src/loader/OPFSCache.ts` — persistence
4. `src/loader/CSSIconRegistry.ts` — the CSS-side registry
5. `src/loader/Loader.ts` — loading / racing

## Public surface

```ts
import UIPhosphorIcon, {
    UIPhosphorIcon,
    isOPFSSupported, initOPFSCache, clearIconCache,
    getIconCacheStats, validateAndCleanCache,
    clearIconCaches, invalidateIconCache, testIconRacing,
    debugIconSystem, prefetchIcon,
} from "@fest-lib/icon";
```

`getCacheStats()` and `validateAndCleanCache()` are **async** (OPFS).

## Diagnostics

`check()` reports `icon.opfs-unavailable` (info) without OPFS,
`icon.cache-populated` (info, with the stats) and
`icon.cache-stats-failed` (warning) when reading the stats throws.

`repair()` runs `validateAndCleanCache()`.

## Caches are LRU-capped

`src/loader/LruCache.ts` — extends `Map`, so every call site (`has` / `get` /
`set` / `delete` / `clear` / `size`) keeps working; only eviction is new.

| Cache | Cap | Why that size |
| --- | --- | --- |
| `imageElementCache` | 64 | DECODED bitmaps — ~1 MB each at 512×512 |
| `iconMap` | 256 | in-flight resolutions |
| `vectorDataUrlCache` | 256 | SVG data URLs, a few KB each |
| `resolvedUrlCache` | 1024 | URL → URL strings, the cheapest |

`has()` deliberately does **not** promote an entry — a cache probe is not a use.
`get()` promotes.

```bash
npm run test:icon-perf   # 13 checks
```

## Traps

- The element registers itself as a custom element — a page that already owns
  the tag wins (`defineElement` returns the existing definition).
- OPFS is unavailable in a service worker / Node; every cache helper degrades
  to a no-op rather than throwing.
