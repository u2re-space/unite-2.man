// Why: does M(list, cb, parent) NOT bind when parent has moveBefore?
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

// jsdom HAS moveBefore? check
const probe = document.createElement("div");
console.log("jsdom moveBefore:", typeof probe.moveBefore);

// Case A: parent with moveBefore (real browser case)
const parentA = document.createElement("div");
const kidsA = [document.createElement("h1"), document.createElement("p")];
kidsA[0].textContent = "A1"; kidsA[1].textContent = "A2";
const mA = L.M(kidsA, (el) => el, parentA);
console.log("A immediate parentA.innerHTML:", JSON.stringify(parentA.innerHTML));
console.log("A boundParent:", mA?.boundParent?.nodeName ?? null, "element:", mA?.element?.nodeName);

// Case B: parent WITHOUT moveBefore (delete it)
const parentB = document.createElement("div");
delete parentB.moveBefore; // may not work on prototype
const kidsB = [Object.assign(document.createElement("h1"), { textContent: "B1" }), Object.assign(document.createElement("p"), { textContent: "B2" })];
const mB = L.M(kidsB, (el) => el, parentB);
console.log("B immediate parentB.innerHTML:", JSON.stringify(parentB.innerHTML));
console.log("B boundParent:", mB?.boundParent?.nodeName ?? null, "element:", mB?.element?.nodeName);
