// Test: M(arrayOfNodes, el=>el, parent) — does it actually append children?
import { JSDOM } from "jsdom";

const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, {
    url: "https://example.org/",
    pretendToBeVisual: true,
});
const g = dom.window;
for (const k of Object.getOwnPropertyNames(g)) {
    if (!(k in globalThis)) { try { const v = g[k]; if (typeof v === "function" || typeof v === "object") globalThis[k] = v; } catch {} }
}
globalThis.devicePixelRatio = 1;
globalThis.innerWidth = 1280;
globalThis.innerHeight = 800;
globalThis.scheduler = { yield: () => Promise.resolve() };
globalThis.addEventListener = g.addEventListener.bind(g);
globalThis.removeEventListener = g.removeEventListener.bind(g);
if (globalThis.OffscreenCanvas === undefined) globalThis.OffscreenCanvas = class { constructor(w,h){this.width=w;this.height=h;} getContext(){return null;} };

const L = await import("/home/u2re-dev/U2RE.space/modules/projects/lur.e/dist/lure.js");
const { M } = L;

const parent = document.createElement("div");
const h1 = document.createElement("h1"); h1.textContent = "One";
const p = document.createElement("p"); p.textContent = "Two";
const kids = [h1, p];

const mapped = M(kids, (el) => el, parent);

await new Promise((r) => setTimeout(r, 50));

console.log("parent.innerHTML after M():", JSON.stringify(parent.innerHTML));
console.log("mapped.element:", mapped?.element?.nodeName ?? String(mapped?.element));
console.log("boundParent set:", mapped?.boundParent?.nodeName ?? null);
