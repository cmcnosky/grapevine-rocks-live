// Work with GRL is inquiry-only. Load current contact, photo, and store settings
// without generating default package terms or checkout links.
(() => {
  "use strict";
  function safeHttps(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
    } catch { return ""; }
  }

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
      if (!body || typeof body !== "object" || Array.isArray(body)) return false;
      window.GRLStorefront = body;
      window.dispatchEvent(new CustomEvent("grl:storefront-ready"));
      return true;
    } catch (_) {
      return false;
    } finally {
      window.clearTimeout(timeout);
    }
  })();

  window.GRLPartners = Object.freeze({ ready });
})();
