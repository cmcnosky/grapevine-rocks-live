"use strict";

const byId = (id) => document.getElementById(id);
const status = byId("merch-status");
const dialog = byId("art-dialog");
const storefront = window.GRLStorefrontData;
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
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
  return /^\.\.\/assets\/(?:merch|stage-amber|stage-product)\/[a-z\d][a-z\d_-]*\.(avif|webp|jpg|png)$/i.test(input) || input === "../assets/hero.webp" ? input : null;
};
const remoteArt = (value) => {
  try {
    const url = new URL(clean(value));
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch (_) { return null; }
};
const safeArt = value => localArt(value) || remoteArt(value);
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
  const width = detail && view.fullWidth ? view.fullWidth : view.width;
  const height = detail && view.fullHeight ? view.fullHeight : view.height;
  if (Number.isInteger(width) && width > 0) image.width = width; else image.removeAttribute("width");
  if (Number.isInteger(height) && height > 0) image.height = height; else image.removeAttribute("height");
  image.sizes = detail ? detailSizes : cardSizes;
  image.srcset = imageCandidates(view, detail);
  image.src = safeArt(detail && view.full ? view.full : view.src) || "";
}
function commerceBlock(product, compact = false) {
  const commerce = product.commerce;
  const block = el("div", compact ? "product-commerce product-commerce--card" : "product-commerce");
  if (!commerce) return block;
  if (commerce.saleLabel) block.append(el("span", "product-sale", commerce.saleLabel));
  if (commerce.priceCents) {
    const price = el("p", "product-price");
    price.append(el("strong", "", usd.format(commerce.priceCents / 100)));
    if (commerce.compareAtCents > commerce.priceCents) price.append(el("del", "", usd.format(commerce.compareAtCents / 100)));
    block.append(price);
  }
  const stock = commerce.stockStatus === "sold-out" ? "Sold out" : commerce.stockStatus === "limited" ? "Limited availability" : "Available";
  const purchaseUrl = storefront?.purchaseUrl(commerce);
  if (purchaseUrl || commerce.stockStatus !== "available") {
    block.append(el("span", "product-stock product-stock--" + commerce.stockStatus, stock));
  }
  if (purchaseUrl && commerce.stockStatus !== "sold-out") {
    const link = el("a", "merch-button product-buy", commerce.checkoutUrl ? "Buy now" : "View purchase options");
    link.href = purchaseUrl;
    link.rel = "external";
    link.dataset.checkout = commerce.id;
    block.append(link);
  }
  return block;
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
  byId("product-commerce").replaceChildren(commerceBlock(product));
  const large = byId("art-detail");
  const update = (i) => {
    setPhoto(large, product.views[i], true);
    byId("product-photo-full").href = safeArt(product.views[i].full || product.views[i].src) || "#";
  };
  update(index);
  byId("product-dialog-views").replaceChildren(viewButtons(product, index, update));
  byId("art-original").hidden = !product.hasOriginal;
  byId("art-original").href = product.hasOriginal ? product.detail : "#";
  window.GRLVisuals?.photo(product);
  document.dispatchEvent(new CustomEvent("grl:product", {detail: product.originalTitle || product.title}));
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
      photoLink.href = safeArt(view.full || view.src) || "#";
      setPhoto(image, view);
    };
    update(0);
    photoLink.addEventListener("click", (event) => showProduct(event, product, selected));
    const action = el("span", "product-enlarge", "See options");
    action.setAttribute("aria-hidden", "true");
    photoLink.append(image, action);
    item.append(photoLink);
  } else {
    item.append(el("div", "product-not-shown", "Product look not available"));
  }
  const copy = el("div", "merch-card-copy");
  copy.append(el("h3", "", product.title));
  if (product.subtitle) copy.append(el("p", "product-subtitle", product.subtitle));
  copy.append(commerceBlock(product, true));
  item.append(copy);
  window.GRLVisuals?.card(product, item);
  return item;
}
const sections = {
  "Tees":"shirts", "Tops & Layers":"shirts", "Hats":"hats", "Bags & Prints":"prints-bags",
  "Drinkware & Bar":"small-goods", "Small Goods":"small-goods"
};
let rawGallery = [];
let productIds = new Map();
function renderGallery() {
  const configuredProducts = storefront?.list() || [];
  const authoritative = configuredProducts.length > 0;
  const matched = new Set();
  const entries = rawGallery.filter(p => p && clean(p.title) && clean(p.category) && localArt(p.detail))
    .map(p => {
      const productId = productIds.get(p.title) || "";
      const commerce = storefront?.get(productId, p.title);
      if (commerce) matched.add(commerce.id);
      if ((authoritative && !commerce) || commerce?.active === false) return null;
      const title = storefront?.displayTitle?.(productId, p.title, commerce) || p.title;
      const configuredImage = remoteArt(commerce?.imageUrl);
      const views = configuredImage ? [{
        label: "Product",
        src: configuredImage,
        full: configuredImage,
        alt: commerce.alt || commerce.title || p.title,
      }] : Array.isArray(p.views) ? p.views.filter(v => localArt(v?.src) && clean(v?.label) && clean(v?.alt))
        .map(v => ({...v, full: localArt(v.full), alt: clean(v.alt).replace(p.title, () => title)})) : [];
      return {
        ...p,
        id: productId,
        originalTitle: p.title,
        title,
        subtitle: clean(commerce?.subtitle) || clean(p.subtitle),
        group: commerce?.category || sections[p.category] || "small-goods",
        commerce,
        hasOriginal: true,
        specs: Array.isArray(p.specs) ? p.specs.filter(s => clean(s?.label) && clean(s?.value)) : [],
        views,
      };
    }).filter(Boolean);
  for (const commerce of configuredProducts) {
    if (matched.has(commerce.id) || commerce.active === false || !clean(commerce.title)) continue;
    const configuredImage = remoteArt(commerce.imageUrl);
    entries.push({
      id: commerce.id,
      originalTitle: commerce.title,
      title: commerce.title,
      subtitle: commerce.subtitle,
      category: commerce.category,
      group: commerce.category || "small-goods",
      commerce,
      hasOriginal: false,
      detail: "",
      specs: [],
      views: configuredImage ? [{
        label: "Product",
        src: configuredImage,
        full: configuredImage,
        alt: commerce.alt || commerce.title,
      }] : [],
    });
  }
  const groups = new Map();
  for (const product of entries) {
    if (!groups.has(product.group)) groups.set(product.group, []);
    groups.get(product.group).push(product);
  }
  for (const id of ["shirts", "hats", "prints-bags", "small-goods"]) {
    const section = byId(id);
    const group = groups.get(id) || [];
    section.hidden = !group.length;
    const shortcut = document.querySelector('.rack-nav a[href="#' + id + '"]');
    if (shortcut) shortcut.hidden = !group.length;
    section.querySelector("[data-count]").textContent = group.length ? String(group.length).padStart(2, "0") : "";
    section.querySelector(".merch-grid").replaceChildren(...group.map((product, i) => card(product, id === "shirts" && i < 2)));
  }
  const purchasable = entries.filter(product => storefront?.purchaseUrl(product.commerce) && product.commerce.stockStatus !== "sold-out").length;
  if (purchasable) byId("merch-ordering").textContent = "Use the purchase links to order online, or ask GRL about your selections from the cart.";
  status.textContent = entries.length ? entries.length + " products in the collection" + (purchasable ? " · " + purchasable + " available to purchase online" : "") : "No products are currently available.";
  status.classList.remove("sr");
}
async function mount() {
  try {
    const [response, variantResponse] = await Promise.all([
      fetch("gallery.json?v=basic-merch-01", { cache: "no-cache", credentials: "same-origin" }),
      fetch("variants.json?v=options-2", { cache: "no-cache", credentials: "same-origin" }),
    ]);
    if (!response.ok) throw new Error("Merch data unavailable");
    rawGallery = await response.json();
    if (!Array.isArray(rawGallery)) throw new Error("Merch data unavailable");
    const variants = variantResponse.ok ? await variantResponse.json() : [];
    productIds = new Map(Array.isArray(variants) ? variants.filter(row => clean(row?.id) && clean(row?.title)).map(row => [row.title, row.id]) : []);
    renderGallery();
    storefront?.ready.then(changed => { if (changed) renderGallery(); });
  } catch {
    status.textContent = "The collection couldn’t load. Try refreshing the page.";
  }
}
mount();
