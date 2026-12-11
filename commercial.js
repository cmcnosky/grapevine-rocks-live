(() => {
  "use strict";
  const bundledTickets = Object.freeze({
    "third-rail-graceland-ninjaz-2026-12-12": "https://www.eventbrite.com/e/graceland-ninjaz-live-in-the-holly-jolly-bar-tickets-2005309364290",
    "third-rail-reanimate-1988-2026-12-18": "https://www.eventbrite.com/e/reanimate-1988-live-in-the-holly-jolly-bar-tickets-2003930752826",
    "third-rail-justin-ross-and-deadwood-revival-2026-12-19": "https://www.eventbrite.com/e/justin-ross-and-deadwood-revival-live-in-the-holly-jolly-bar-tickets-2003931174086",
  });
  const closedSales = Object.freeze({
    "third-rail-gen-x-blossoms-2026-12-11": "Online ticket sales closed",
  });
  const state = { sponsor: null, features: new Map(), venues: new Map(), tickets: new Map(),
    intake: Object.freeze({}) };
  function clean(value, max) {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
  }
  function safeHttp(value) {
    try {
      const url = new URL(clean(value, 1800));
      return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
    } catch (_) { return ""; }
  }
  function normalizedID(value) {
    const id = clean(value, 180);
    return /^[a-z0-9][a-z0-9_-]{0,179}$/i.test(id) ? id : "";
  }
  function parseDay(value) {
    const day = clean(value, 32);
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) return "";
    const date = new Date(day + "T12:00:00Z");
    return Number.isFinite(+date) && date.toISOString().slice(0, 10) === day ? day : "";
  }
  function validatedWindow(record) {
    const starts = parseDay(record?.starts);
    const ends = parseDay(record?.ends);
    return starts && ends && starts <= ends ? { starts, ends } : null;
  }
  function isActive(window, day) {
    return !!window && day >= window.starts && day <= window.ends;
  }
  function readRecords(records, key, limit, mapper) {
    const rows = new Map();
    if (!Array.isArray(records)) return rows;
    for (const row of records.slice(0, limit)) {
      const id = normalizedID(row?.[key]);
      const props = id && mapper(row);
      if (id && props && !rows.has(id)) rows.set(id, Object.freeze(props));
    }
    return rows;
  }
  function consume(body) {
    if (!body || !Number.isSafeInteger(body.version) || body.version < 0) return false;
    const name = clean(body.sponsor?.name, 95);
    const text = clean(body.sponsor?.text, 240);
    const url = safeHttp(body.sponsor?.url);
    const run = validatedWindow(body.sponsor);
    state.sponsor = name && text && url && run ? Object.freeze({ name, text, url, ...run }) : null;
    state.features = readRecords(body.features, "showId", 100, validatedWindow);
    state.venues = readRecords(body.venues, "venueId", 100, row => {
      const text = clean(row.text, 420);
      const imageUrl = safeHttp(row.imageUrl);
      const reserveUrl = safeHttp(row.reserveUrl);
      return text || imageUrl || reserveUrl ? { text, imageUrl, reserveUrl } : null;
    });
    state.tickets = readRecords(body.tickets, "showId", 300, row => {
      if (row.mode === "closed" || row.mode === "hidden") return { mode:row.mode };
      const url = safeHttp(row.url);
      return (row.mode == null || row.mode === "link") && url ? { mode:"link", url } : null;
    });
    state.intake = Object.freeze(Object.fromEntries(["booking", "fillIn", "bandOptIn"]
      .map(kind => [kind, body.intake?.[kind] === true])));
    return body.version !== 0 || !!state.sponsor || !!state.features.size || !!state.venues.size ||
      !!state.tickets.size || Object.values(state.intake).some(Boolean);
  }
  const ready = (async () => {
    const live = safeHttp(window.GRL_CATALOG_URL);
    if (!live || typeof window.fetch !== "function") return;
    const request = new URL("monetization.json", live);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    try {
      const response = await window.fetch(request.href, {
        cache: "no-store", credentials: "omit", signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (response.ok && consume(await response.json())) {
        window.dispatchEvent(new CustomEvent("grl:monetization-ready"));
      }
    } catch (_) {
      // The free calendar and verified bundled ticket links do not depend on this service.
    } finally {
      clearTimeout(timeout);
    }
  })();
  window.GRLCommercial = Object.freeze({
    ready,
    intakeOpen: kind => state.intake[kind] === true,
    sponsor: day => isActive(state.sponsor, day) ? state.sponsor : null,
    featured: (id, day) => isActive(state.features.get(id), day),
    venue: id => state.venues.get(id) || null,
    ticket: id => {
      const override = state.tickets.get(id);
      if (override) return override.mode === "link" ? override.url : "";
      return Object.hasOwn(bundledTickets, id) ? bundledTickets[id] : "";
    },
    closedSales: id => {
      const override = state.tickets.get(id);
      if (override) return override.mode === "closed" ? "Online ticket sales closed" : "";
      return Object.hasOwn(closedSales, id) ? closedSales[id] : "";
    },
  });
})();
