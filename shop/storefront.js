(() => {
  "use strict";

  const categories = new Set(["shirts", "hats", "prints-bags", "small-goods"]);
  const stockStates = new Set(["available", "sold-out", "limited"]);
  const products = new Map();
  const titles = new Map();
  const clean = (value, max = 300) => typeof value === "string" ? value.trim().slice(0, max) : "";
  const normalizedTitle = value => clean(value, 160).toLocaleLowerCase("en-US").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const safeHttps = (value, stripeOnly = false) => {
    try {
      const url = new URL(clean(value, 500));
      if (url.protocol !== "https:" || url.username || url.password) return "";
      if (stripeOnly && url.hostname !== "buy.stripe.com") return "";
      return url.href;
    } catch (_) {
      return "";
    }
  };
  const cents = value => Number.isSafeInteger(value) && value > 0 && value < 100000000 ? value : 0;
  function consume(body) {
    products.clear();
    titles.clear();
    const rows = Array.isArray(body?.merch?.products) ? body.merch.products.slice(0, 250) : [];
    rows.forEach(row => {
      const id = clean(row?.id, 180);
      if (!/^[a-z0-9][a-z0-9_-]{0,179}$/i.test(id) || products.has(id)) return;
      const title = clean(row.title, 140);
      const product = Object.freeze({
        id,
        title,
        subtitle: clean(row.subtitle, 400),
        category: categories.has(row.category) ? row.category : "",
        active: row.active !== false,
        saleLabel: clean(row.saleLabel, 90),
        purchaseUrl: safeHttps(row.purchaseUrl),
        checkoutUrl: safeHttps(row.checkoutUrl, true),
        imageUrl: safeHttps(row.imageUrl),
        alt: clean(row.alt, 240),
        priceCents: cents(row.priceCents),
        compareAtCents: cents(row.compareAtCents),
        stockStatus: stockStates.has(row.stockStatus) ? row.stockStatus : "available",
      });
      products.set(id, product);
      const titleKey = normalizedTitle(title);
      if (titleKey && !titles.has(titleKey)) titles.set(titleKey, product);
    });
  }
  // Keep the original catalog keys for saved carts, sizes, and owner edits.
  // Describe the artwork only while both the stock name and image are in use.
  const designs = new Map([
    ["grapevine-after-dark-tee", ["Shirt 3", "Cowboy Hat & Guitar Tee"]],
    ["last-stop-south-main-tee", ["Shirt 6", "Vintage Mic Tee"]],
    ["the-marquee-tee", ["Shirt 4", "Guitar Amp Tee"]],
    ["two-sides-of-main-tee", ["Shirt 5", "Guitar Strings Tee"]],
    ["find-your-next-show-tee", ["Shirt 7", "Pedalboard Tee"]],
    ["turn-it-up-boxy-tee", ["Shirt 9", "Cowboy Boots Tee"]],
    ["the-encore-long-sleeve", ["Shirt 8", "Drum Kit Tee"]],
    ["grl-star-dad-cap", ["Hat 1", "GRL Star Cap"]],
    ["grl-roadcase-trucker", ["Hat 2", "Grapevine Rocks Live Cap"]],
  ]);
  const api = {
    displayTitle(id, original, commerce) {
      const title = commerce?.title || original;
      const design = designs.get(id);
      return design && design[0] === title && !commerce?.imageUrl ? design[1] : title;
    },
    get(id, title) {
      return products.get(clean(id, 180)) || titles.get(normalizedTitle(title)) || null;
    },
    list() { return [...products.values()]; },
    purchaseUrl(product) { return product?.checkoutUrl || product?.purchaseUrl || ""; },
    isCheckout(product) { return Boolean(product?.checkoutUrl); },
  };
  const ready = (async () => {
    const base = safeHttps(window.GRLCommerceURL);
    if (!base || typeof window.fetch !== "function") return false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3500);
    try {
      const response = await window.fetch(new URL("storefront.json", base).href, {
        cache: "no-store",
        credentials: "omit",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) return false;
      const body = await response.json();
      consume(body);
      window.GRLStorefront = body;
      window.dispatchEvent(new CustomEvent("grl:storefront-ready"));
      return true;
    } catch (_) {
      return false;
    } finally {
      window.clearTimeout(timeout);
    }
  })();
  window.GRLStorefrontData = Object.freeze({ ...api, ready });
})();
