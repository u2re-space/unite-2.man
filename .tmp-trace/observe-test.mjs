import { JSDOM } from "jsdom";
const dom = new JSDOM(`<!doctype html><html><body></body></html>`, { url: "https://example.org/", pretendToBeVisual: true });
const g = dom.window;
for (const k of Object.getOwnPropertyNames(g)) { if (!(k in globalThis)) { try { const v = g[k]; if (typeof v === "function" || typeof v === "object") globalThis[k] = v; } catch {} } }
globalThis.scheduler = { yield: () => Promise.resolve() };

const O = await import("/home/u2re-dev/U2RE.space/modules/projects/object.ts/src/index.ts");
console.log("object.ts exports:", Object.keys(O).filter((k) => /obser|ref|affected|iterated/i.test(k)).join(", "));
