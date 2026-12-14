// Narrow: M() with observable source + parent, then mutate → does sync happen?
import { JSDOM } from "jsdom";
const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://example.org/", pretendToBeVisual: true });
const g = dom.window;
for (const k of Object.getOwnPropertyNames(g)) { if (!(k in globalThis)) { try { const v = g[k]; if (typeof v === "function" || typeof v === "object") globalThis[k] = v; } catch {} } }
globalThis.devicePixelRatio = 1; globalThis.innerWidth = 1280; globalThis.innerHeight = 800;
globalThis.scheduler = { yield: () => Promise.resolve() };
globalThis.addEventListener = g.addEventListener.bind(g);
globalThis.removeEventListener = g.removeEventListener.bind(g);
if (globalThis.OffscreenCanvas === undefined) globalThis.OffscreenCanvas = class { constructor(w,h){this.width=w;this.height=h;} getContext(){return null;} };

const L = await import("/home/u2re-dev/U2RE.space/modules/projects/lur.e/.tmp-trace/src-built/entry.mjs");
const { observe, M } = L;
console.log("observe:", typeof observe, "M:", typeof M);

const parent = document.createElement("div");
const source = observe(["A"]);
const m = M(source, (v) => { const b = document.createElement("b"); b.textContent = v; return b; }, parent);
console.log("after M(observable, parent): innerHTML =", JSON.stringify(parent.innerHTML));
source.push("B");
await new Promise((r) => setTimeout(r, 20));
console.log("after push: innerHTML =", JSON.stringify(parent.innerHTML));
console.log("boundParent:", m?.boundParent?.nodeName ?? null);
