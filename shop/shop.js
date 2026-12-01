"use strict";

const byId = (id) => document.getElementById(id);
const status = byId("merch-status");
const products = byId("merch-products");
const filters = byId("merch-filters");
const select = byId("merch-category");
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
const cardSizes = "(max-width: 31rem) 90vw, (max-width: 58rem) 44vw, (max-width: 94rem) 29vw, 440px";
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
  dialog.showModal();
}
function card(product) {
  const item = el("article", "merch-card");
  let selected = 0;
  if (product.views.length) {
    const photoLink = el("a", "product-media");
    photoLink.setAttribute("aria-label", "See product details for " + product.title);
    const image = el("img", "product-photo");
    image.loading = "lazy";
    image.decoding = "async";
    const update = (i) => {
      selected = i;
      const view = product.views[i];
      photoLink.href = view.full || view.src;
      setPhoto(image, view);
    };
    update(0);
    photoLink.addEventListener("click", (event) => showProduct(event, product, selected));
    photoLink.append(image);
    const overlay = el("span", "product-enlarge", "View product ↗");
    overlay.setAttribute("aria-hidden", "true");
    photoLink.append(overlay);
    item.append(photoLink);
    if (product.views.length > 1) item.append(viewButtons(product, 0, update));
  } else {
    item.append(el("div", "product-not-shown", "Product look not available"));
  }
  const copy = el("div", "merch-card-copy");
  copy.append(el("p", "sheet-eyebrow", product.category), el("h3", "", product.title));
  if (product.subtitle) copy.append(el("p", "product-subtitle", product.subtitle));
  if (product.description) copy.append(el("p", "", product.description));
  item.append(copy);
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
      status.textContent = list.length + (list.length === 1 ? " product" : " products");
    }
    select.addEventListener("change", render);
    render();
  } catch {
    status.textContent = "The collection couldn’t load. Try refreshing the page.";
  }
}
mount();
