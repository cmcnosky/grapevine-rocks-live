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
  const api = {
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
