// Trace what LUR.E E() actually produces for the app's node() helper.
import { JSDOM } from "jsdom";

const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, {
    url: "https://example.org/",
    pretendToBeVisual: true,
});
const g = dom.window;
for (const key of ["document", "window", "HTMLElement", "Element", "Node", "DocumentFragment", "Document", "Text", "MutationObserver", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle", "CSSStyleDeclaration", "SVGElement", "CustomEvent", "Event"]) {
    if (g[key] !== undefined) globalThis[key] = g[key];
}
Object.defineProperty(globalThis, "navigator", { value: g.navigator, configurable: true });
globalThis.scheduler = globalThis.scheduler ?? { yield: () => Promise.resolve() };
for (const k of ["OffscreenCanvas", "ImageData", "Path2D"]) {
    if (g[k] !== undefined && globalThis[k] === undefined) { try { globalThis[k] = g[k]; } catch {} }
}
// jsdom canvas is not implemented: stub OffscreenCanvas minimal
if (globalThis.OffscreenCanvas === undefined) {
    globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return null; } };
}

for (const k of ["HTMLBodyElement", "HTMLDivElement", "HTMLSpanElement", "HTMLAnchorElement", "HTMLInputElement", "HTMLHeadingElement", "HTMLHtmlElement", "ShadowRoot", "HTMLCollection", "NodeList", "NamedNodeMap", "CSSStyleSheet", "CSSRule", "DOMException", "PointerEvent", "MouseEvent", "KeyboardEvent", "UIEvent", "ErrorEvent", "MessageEvent", "DocumentType", "CharacterData", "Range", "TreeWalker", "NodeIterator", "Selection", "AbortController", "Blob", "File", "FileReader", "URL", "URLSearchParams", "Headers", "Request", "Response", "FormData", "XMLHttpRequest", "localStorage", "sessionStorage"]) {
    if (g[k] !== undefined && globalThis[k] === undefined) { try { globalThis[k] = g[k]; } catch {} }
}
for (const k of Object.getOwnPropertyNames(g)) {
    if (!(k in globalThis)) {
        try {
            const v = g[k];
            if (typeof v === "function" || typeof v === "object") globalThis[k] = v;
        } catch {}
    }
}
globalThis.devicePixelRatio = 1;
globalThis.innerWidth = 1280;
globalThis.innerHeight = 800;
globalThis.addEventListener = g.addEventListener.bind(g);
globalThis.removeEventListener = g.removeEventListener.bind(g);
globalThis.postMessage = () => {};
const L = await import("/home/u2re-dev/U2RE.space/modules/projects/lur.e/dist/lure.js");
const E = L.E;

// exactly the app's node() from home.js
const node = (tag, className = "", attributes = {}, children = []) => {
    const props = { attributes };
    if (className) props.classList = new Set(String(className).split(/\s+/).filter(Boolean));
    return E(document.createElement(tag), props, children.filter((c) => c !== null && c !== undefined && c !== false));
};

const tree = node("div", "page is-demo", {}, [
    node("header", "app-header", {}, [
        node("span", "house-reading__value", {}, ["21.5C"]),
        node("a", "header-action", { href: "#/profile" }, [node("span", "icon", {}, ["O"])]),
    ]),
    node("main", "page__main", {}, [
        node("h1", "home-view__title", {}, ["DOM"]),
    ]),
]);

const raw = tree?.element ?? tree;
console.log("outerHTML of built tree:");
console.log(raw.outerHTML ?? String(raw));

const flat = [];
const walk = (n, depth) => {
    for (const child of n.childNodes) {
        flat.push("  ".repeat(depth) + (child.nodeType === 3 ? "#text <" + child.textContent + ">" : child.nodeType === 8 ? "#comment" : child.nodeName + "." + (child.className ?? "")));
        if (child.childNodes?.length) walk(child, depth + 1);
    }
};
walk(raw, 1);
console.log("\nstructure:");
console.log(flat.join("\n"));

const root = document.getElementById("app");
try {
    root.replaceChildren(raw);
    console.log("\nreplaceChildren(proxy) ok, app children:", root.childNodes.length, "firstChild:", root.firstChild?.nodeName);
} catch (e) {
    console.log("\nreplaceChildren(proxy) THREW:", e.message);
}
