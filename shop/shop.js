"use strict";

const byId = (id) => document.getElementById(id);
const status = byId("merch-status");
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
// Match grid breakpoints in shop.css; choose native pixels for high-density screens.
const cardSizes = "(max-width: 42rem) 43vw, (max-width: 62rem) 28vw, (max-width: 94rem) 21vw, 320px";
const detailSizes = "(max-width: 58rem) 89vw, 820px";
function imageCandidates(view, includeFull) {
  const candidates = Array.isArray(view.responsive) ? view.responsive : [];
  const valid = candidates.filter(candidate =>
    localArt(candidate?.src) && Number.isInteger(candidate.width) && candidate.width > 0
  );
  if (includeFull && view.full && Number.isInteger(view.fullWidth)) {
    valid.push({src: view.full, width: view.fullWidth});
  }
  return [...new Map(valid.map(c => [c.width, c])).values()]
    .sort((a,b) => a.width-b.width).map(c => c.src + " " + c.width + "w").join(", ");
}
function setPhoto(image, view, detail = false) {
  image.alt = view.alt;
  image.width = detail && view.fullWidth ? view.fullWidth : view.width;
  image.height = detail && view.fullHeight ? view.fullHeight : view.height;
  image.sizes = detail ? detailSizes : cardSizes;
  image.srcset = imageCandidates(view, detail);
  image.src = detail && view.full ? view.full : view.src;
}
function viewButtons(product, selected, change) {
  const group = el("div", "product-views");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Views for " + product.title);
  if (product.views.length < 2) return group;
  product.views.forEach((view, index) => {
    const button = el("button", "product-view", view.label);
    button.type = "button";
    button.setAttribute("aria-pressed", String(index === selected));
    button.addEventListener("click", () => {
      group.querySelectorAll("button").forEach((item, n) => {
        item.setAttribute("aria-pressed", String(n === index));
      });
      change(index);
    });
    group.append(button);
  });
  return group;
}
function renderSpecs(product) {
  const specs = byId("product-specs");
  specs.replaceChildren();
  for (const spec of product.specs) {
    const row = el("div");
    row.append(el("dt", "", spec.label), el("dd", "", spec.value));
    specs.append(row);
  }
  specs.hidden = !product.specs.length;
}
function showProduct(event, product, index) {
  if (!dialog.showModal || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  byId("art-title").textContent = product.title;
  byId("product-description").textContent = product.description;
  const large = byId("art-detail");
  const update = (i) => {
    setPhoto(large, product.views[i], true);
    byId("product-photo-full").href = product.views[i].full || product.views[i].src;
  };
  update(index);
  byId("product-dialog-views").replaceChildren(viewButtons(product, index, update));
  byId("art-original").href = product.detail;
  renderSpecs(product);
  window.GRLVisuals?.photo(product);
  document.dispatchEvent(new CustomEvent("grl:product", {detail: product.title}));
  dialog.showModal();
}
function card(product, priority=false) {
  const item = el("article", "merch-card");
  let selected = 0;
  if (product.views.length) {
    const photoLink = el("a", "product-media");
    photoLink.setAttribute("aria-label", "See product details for " + product.title);
    const image = el("img", "product-photo");
    image.loading = priority ? "eager" : "lazy";
    image.decoding = "async";
    const update = (i) => {
      selected = i;
      const view = product.views[i];
      photoLink.href = view.full || view.src;
      setPhoto(image, view);
    };
    update(0);
    photoLink.addEventListener("click", (event) => showProduct(event, product, selected));
    const action = el("span", "product-enlarge", "Details & options ↗");
    action.setAttribute("aria-hidden", "true");
    photoLink.append(image, action);
    item.append(photoLink);
  } else {
    item.append(el("div", "product-not-shown", "Product look not available"));
  }
  const copy = el("div", "merch-card-copy");
  copy.append(el("h3", "", product.title));
  if (product.subtitle) copy.append(el("p", "product-subtitle", product.subtitle));
  item.append(copy);
  window.GRLVisuals?.card(product, item);
  return item;
}
async function mount() {
  try {
    const response = await fetch("gallery.json", { cache: "no-cache", credentials: "same-origin" });
    if (!response.ok) throw new Error("Merch data unavailable");
    const gallery = await response.json();
    const entries = gallery.filter(p => p && clean(p.title) && clean(p.category) && localArt(p.detail))
      .map(p => ({
        ...p,
        specs: Array.isArray(p.specs) ? p.specs.filter(s => clean(s?.label) && clean(s?.value)) : [],
        views: Array.isArray(p.views) ? p.views.filter(v => localArt(v?.src) && clean(v?.label) && clean(v?.alt))
          .map(v => ({...v, full: localArt(v.full)})) : [],
      }));
    if (!entries.length) throw new Error("No gallery products");
    const sections = {
      "Tees":"shirts", "Tops & Layers":"shirts", "Hats":"hats", "Bags & Prints":"prints-bags",
      "Drinkware & Bar":"small-goods", "Small Goods":"small-goods"
    };
    const groups = new Map();
    for (const product of entries) {
      const id = sections[product.category] || "small-goods";
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(product);
    }
    for (const [id, group] of groups) {
      const section = byId(id);
      section.querySelector("[data-count]").textContent = String(group.length).padStart(2, "0");
      section.querySelector(".merch-grid").replaceChildren(...group.map((product, i) => card(product, id === "shirts" && i < 2)));
    }
    status.textContent = entries.length + " products in the collection";
    status.classList.add("sr");
  } catch {
    status.textContent = "The collection couldn’t load. Try refreshing the page.";
  }
}
mount();
