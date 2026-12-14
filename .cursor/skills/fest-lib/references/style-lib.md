# `@fest-lib/style-lib` — level 2.5

`modules/projects/style.ts`. CSS-in-JS (`S` / `css`), adopted stylesheets, the
baker, animations, and the CSSOM helpers (`@layer`, `@import`).

## Self-study order

1. `src/index.ts` — note the **side-effect** `import "css-typed-om"`
2. `src/constants.ts` — units, layers, theme attrs (the tables everything reads)
3. `src/maps.ts` — every cache, on `globalThis` under `Symbol.for`
4. `src/layers.ts` + `src/imports.ts` — the CSSOM surface
5. `src/sheets.ts` — adopted sheets
6. `src/property.ts` — Typed OM / string fallback writes

## CSSOM surface

`@layer` (`src/layers.ts`):

| Function | Purpose |
| --- | --- |
| `getOrCreateLayerRule(sheet, name)` | find or append an empty `@layer name {}` |
| `ensureLayerRule(sheet, name)` | idempotent alias |
| `listLayerRules(sheet)` | every layer block, in cascade order |
| `listLayerStatementNames(sheet)` | names from `@layer a, b;` statements |
| `insertRuleIntoLayer(sheet, name, cssText)` | `CSSGroupingRule.insertRule` |
| `deleteRuleFromLayer(sheet, name, index)` | `CSSGroupingRule.deleteRule` |
| `findStyleRuleInLayer(sheet, name, selector)` | lookup by selector |

`@import` (`src/imports.ts`):

| Function | Purpose |
| --- | --- |
| `getImportRuleStyleSheet(rule)` | `CSSImportRule.styleSheet` — null until loaded |
| `getImportRuleLayerName(rule)` | the `layer(name)` of an import |
| `listImportRules` / `findImportRule` | enumerate / lookup by href |
| `insertImportRule` / `insertImportRuleAfterPrologue` | insert at a legal index |
| `deleteImportRule` / `awaitImportRuleStyleSheet` | remove / wait for load |

Probes in `src/utils.ts`: `isImportRule`, `isGroupingRule`,
`isLayerBlockRule`, `isLayerStatementRule`.

**INVARIANT:** `@import` must precede every rule except `@charset` and `@layer`
statements. `insertImportRuleAfterPrologue` skips those. The rule TYPE is not
reliable across engines (jsdom reports a layer statement as type 0) — the
`cssText` is checked too.

## Adopted sheets

- `adoptedMap` / `adoptedBlobMap` — the sheets, keyed by source
- `adoptedAppliedText` — the last applied CSS, so an emptied sheet can be refilled
- `adoptedFilled` — a WeakSet of sheets known to hold rules
- `ensureAdoptedSheetContent(sheet, text)` — refill when the rules are gone
- `rehydrateConstructableSheets()` — the WebView-resume path

## Diagnostics

`check()` reports `style.adopted-sheet-emptied` (error, **repairable**) when a
sheet lost its rules while its source text is still cached, and
`style.adopted-sheet-unfilled` (warning). `repair()` calls
`rehydrateConstructableSheets()` and refills from `adoptedAppliedText`.

## Traps

- `import "css-typed-om"` is a side effect. It does **not** patch globals, and
  it is SSR-safe (`typeof document === "undefined"` guard).
- The barrel deliberately does **not** export `handleStyleChange` / `bindWith`
  — `dom` and `lure` own those names.
- `hasTypedOM` is false in Node, so `setStyleProperty` takes the string
  fallback there.
- `cssTextRequiresInlineStyleText` routes `@import` away from constructable
  sheets — a constructable sheet rejects `@import`.

## Tests

```bash
npm run test:animation   # 16 tests
npm run test:cssom       # 18 tests (jsdom, @import + @layer)
```
