"use strict";

const byId = (id) => document.getElementById(id);
const status = byId("merch-status");
const products = byId("merch-products");
const filters = byId("merch-filters");
const select = byId("merch-category");
const storeLink = byId("merch-store");
const checkoutNote = byId("merch-checkout-note");
const dialog = byId("art-dialog");
const nav = byId("primary");
const menu = document.querySelector(".menu-toggle");
menu.addEventListener("click", () => {
  menu.setAttribute("aria-expanded", String(nav.classList.toggle("open")));
});
nav.addEventListener("click", () => {
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !nav.classList.contains("open")) return;
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
  menu.focus();
});

const clean = (value) => (typeof value === "string" ? value.trim() : "");
const publicUrl = (value, host) => {
  const input = clean(value);
  if (!input || !host) return null;
  try {
    const url = new URL(input);
    return url.protocol === "https:" && !url.port && url.hostname === host &&
      !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
};
const localArt = (value) => {
  const input = clean(value);
  return /^\.\.\/assets\/merch\/[a-z\d][a-z\d_-]*\.(avif|webp|jpg|png)$/i.test(input) ? input : null;
};
function el(type, className, content) {
  const node = document.createElement(type);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}
function showArtwork(event, product) {
  if (!dialog.showModal || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  byId("art-title").textContent = product.title;
  const large = byId("art-detail");
  large.alt = product.artAlt;
  large.src = product.detail;
  byId("art-original").href = product.detail;
  dialog.showModal();
}
function card(product) {
  const item = el("article", "merch-card");
  const link = el("a", "merch-artwork");
  link.href = product.detail;
  link.setAttribute("aria-label", "Enlarge artwork for " + product.title);
  link.addEventListener("click", (event) => showArtwork(event, product));
  const art = el("img", "merch-photo");
  art.src = product.art;
  art.alt = product.artAlt;
  art.width = product.width;
  art.height = product.height;
  art.loading = "lazy";
  art.decoding = "async";
  link.append(art);
  const enlarge = el("span", "art-enlarge", "View artwork ↗");
  enlarge.setAttribute("aria-hidden", "true");
  link.append(enlarge);
  item.append(link);
  const copy = el("div", "merch-card-copy");
  copy.append(el("p", "sheet-eyebrow", product.category));
  copy.append(el("h3", "", product.title));
  if (product.description) copy.append(el("p", "", product.description));
  if (product.checkout) {
    const purchase = el("a", "merch-button", "View in shop");
    purchase.href = product.checkout;
    purchase.setAttribute("aria-label", "View " + product.title + " in shop");
    copy.append(purchase);
  }
  item.append(copy);
  return item;
}
async function readJSON(file) {
  const response = await fetch(file, { cache: "no-cache", credentials: "same-origin" });
  if (!response.ok) throw new Error("Merch data unavailable");
  return response.json();
}
async function mount() {
  try {
    const [gallery, catalog] = await Promise.all([
      readJSON("gallery.json"), readJSON("catalog.json").catch(() => ({})),
    ]);
    const host = clean(catalog.checkoutHost).toLowerCase();
    const store = publicUrl(catalog.storeUrl, host);
    const checkoutByTitle = new Map(
      (Array.isArray(catalog.products) ? catalog.products : [])
        .filter((p) => p && typeof p === "object")
        .map((p) => [clean(p.title), publicUrl(p.url, host)]),
    );
    const entries = gallery.filter(p => p && typeof p === "object")
      .filter(p => clean(p.title) && clean(p.category) && localArt(p.art) && localArt(p.detail))
      .map(p => ({...p, checkout: checkoutByTitle.get(p.title)}));
    if (!entries.length) throw new Error("No gallery artwork");
    if (store) {
      storeLink.href = store;
      storeLink.hidden = false;
    }
    const hasCheckout = store || entries.some(p => p.checkout);
    checkoutNote.hidden = !hasCheckout;
    byId("merch-ordering").hidden = Boolean(hasCheckout);
    const categories = [...new Set(entries.map((p) => p.category))].sort();
    for (const category of categories) {
      const option = el("option", "", category);
      option.value = category;
      select.append(option);
    }
    filters.hidden = categories.length < 2;
    function render() {
      const list = select.value ? entries.filter((p) => p.category === select.value) : entries;
      products.replaceChildren(...list.map(card));
      status.textContent = list.length + (list.length === 1 ? " design" : " designs");
    }
    select.addEventListener("change", render);
    render();
  } catch {
    status.textContent = "The artwork couldn’t load. Try refreshing the page.";
  }
}
mount();
