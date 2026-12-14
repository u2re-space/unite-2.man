// Reproduce the app's node() and full shell build; dump resulting DOM shape.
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
const E = L.E;

const node = (tag, className = "", attributes = {}, children = []) => {
    const props = { attributes };
    if (className) props.classList = new Set(String(className).split(/\s+/).filter(Boolean));
    return E(document.createElement(tag), props, children.filter((c) => c !== null && c !== undefined && c !== false));
};

// leaf-first: children are built before parent, so children of node() are
// either raw Nodes (from deeper node() calls) or strings.
const tree = node("div", "page", {}, [
    node("header", "app-header", {}, [
        node("span", "value", {}, ["21.5"]),
    ]),
    node("main", "main", {}, [
        node("h1", "title", {}, ["Дом"]),
    ]),
]);

const dump = (label) => {
    const raw = tree?.element ?? tree;
    console.log(label, "raw.outerHTML:", raw.outerHTML);
};

dump("built:");

// Now mount like shell.js: root.replaceChildren(proxyOfTree)
const root = document.getElementById("app");
root.replaceChildren(tree);
console.log("mounted outerHTML:", root.innerHTML);
console.log("mounted childNodes:", root.childNodes.length);
