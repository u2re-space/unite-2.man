// Same, but pass parent through elementForPotentialParent path: M(list, cb) then elementForPotentialParent(parent)
import { JSDOM } from "jsdom";
const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://example.org/", pretendToBeVisual: true });
const g = dom.window;
for (const k of Object.getOwnPropertyNames(g)) { if (!(k in globalThis)) { try { const v = g[k]; if (typeof v === "function" || typeof v === "object") globalThis[k] = v; } catch {} } }
globalThis.devicePixelRatio = 1; globalThis.innerWidth = 1280; globalThis.innerHeight = 800;
globalThis.scheduler = { yield: () => Promise.resolve() };
globalThis.addEventListener = g.addEventListener.bind(g);
globalThis.removeEventListener = g.removeEventListener.bind(g);
if (globalThis.OffscreenCanvas === undefined) globalThis.OffscreenCanvas = class { constructor(w,h){this.width=w;this.height=h;} getContext(){return null;} };

const L = await import("/home/u2re-dev/U2RE.space/modules/projects/lur.e/dist/lure.js");

const parent = document.createElement("div");
const h1 = document.createElement("h1"); h1.textContent = "One";
const p = document.createElement("p"); p.textContent = "Two";

// E() calls M(mappedSource, el=>el, element) — third arg = boundParent.
// But elementForPotentialParent is called from appendFix/KIDNAP path...
// Here: simulate what E() does, then check what mapped.element returns and whether
// appending "it" to parent works, then whether later mutation syncs.
const mapped = L.M([h1, p], (el) => el, parent);
console.log("immediately: parent.innerHTML =", JSON.stringify(parent.innerHTML));
console.log("mapped.boundParent =", mapped?.boundParent?.nodeName ?? null);
const el = mapped?.element;
console.log("mapped.element is fragment with", el?.childNodes?.length, "kids");
parent.append(el);
console.log("after parent.append(fragment): parent.innerHTML =", JSON.stringify(parent.innerHTML));
// now mutate the source array — does it sync?
h1.textContent = "One-modified";
// mutation of node isn't tracked; instead replace the array contents via observable:
