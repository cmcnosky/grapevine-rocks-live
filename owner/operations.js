(() => {
  "use strict";

  const PLAN_IDS = ["community", "featured", "premier"];
  const SERVICE_IDS = ["production", "sponsorship"];
  const TIERS = ["community", "featured", "premier", "custom"];
  const PARTNER_STATES = ["active", "pending", "expired", "paused"];
  const STOCK_STATES = ["available", "limited", "sold-out"];
  const PRODUCT_CATEGORIES = ["shirts", "hats", "prints-bags", "small-goods"];
  const BAND_FIELDS = ["officialUrl", "bio", "listenUrl", "siteUrl", "photoUrl", "photoAlt", "photoCredit"];
  let dialogSequence = 0;

  const make = (tag, className = "", text = "") => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const button = (label, className = "secondary-button") => {
    const node = make("button", className, label);
    node.type = "button";
    return node;
  };
  const cardSummary = (title, purpose) => {
    const summary = make("summary", "operations-card-summary");
    const copy = make("span", "operations-card-summary-copy");
    copy.append(make("strong", "", title), make("span", "", purpose));
    const toggle = make("span", "operations-card-summary-toggle");
    toggle.setAttribute("aria-hidden", "true");
    const heading = make("h3", "operations-card-title");
    heading.append(copy, toggle);
    summary.append(heading);
    return summary;
  };
  const cleanText = (value) => typeof value === "string" ? value.trim() : "";
  const clone = (value) => typeof structuredClone === "function" ? structuredClone(value) : JSON.parse(JSON.stringify(value));
  const money = (value) => Number.isInteger(value)
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value / 100)
    : "Not set";
  const dollars = (value) => Number.isInteger(value) ? (value / 100).toFixed(2) : "";
  const centsFrom = (value, optional = true) => {
    const text = cleanText(value);
    if (!text && optional) return undefined;
    if (!/^\d+(?:\.\d{1,2})?$/.test(text)) throw new Error("Enter a dollar amount with no more than two decimal places.");
    const cents = Math.round(Number(text) * 100);
    if (!Number.isSafeInteger(cents) || cents < 0) throw new Error("Enter a valid nonnegative amount.");
    return cents;
  };
  const photoId = (value) => cleanText(value).normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const isDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
    const date = new Date(value + "T12:00:00Z");
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  };
  const normalizeStorefront = (value) => {
    const raw = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    return {
      version: Number.isInteger(raw.version) && raw.version >= 0 ? raw.version : 0,
      partnerships: {
        plans: Array.isArray(raw.partnerships?.plans) ? raw.partnerships.plans : [],
        customQuote: raw.partnerships?.customQuote === true || raw.partnerships?.customQuoteEnabled === true,
      },
      services: Array.isArray(raw.services) ? raw.services : [],
      merch: { storeUrl: cleanText(raw.merch?.storeUrl), products: Array.isArray(raw.merch?.products) ? raw.merch.products : [] },
      agreements: Array.isArray(raw.agreements) ? raw.agreements : [],
      photos: raw.photos && typeof raw.photos === "object" && !Array.isArray(raw.photos) ? raw.photos : {},
    };
  };
  const errorText = (error) => {
    if (error?.status === 401 || error?.status === 403) return "The session ended. Log in again.";
    if (error?.status === 409 || error?.status === 412) return "Someone saved a newer version. Reload before trying again.";
    if (error?.payload?.error) return String(error.payload.error);
    if (error?.payload?.reason === "timeout") return "The request timed out. Try again.";
    return "The request could not be completed. Try again.";
  };

  function field(name, label, type = "text", value = "", options = {}) {
    const wrap = make("label", options.full ? "operations-full" : "");
    wrap.append(make("span", "", label));
    let input;
    if (type === "textarea") input = document.createElement("textarea");
    else if (type === "select") input = document.createElement("select");
    else { input = document.createElement("input"); input.type = type; }
    input.name = name;
    input.value = value ?? "";
    input.required = options.required === true;
    if (options.maxLength) input.maxLength = options.maxLength;
    if (options.min !== undefined) input.min = String(options.min);
    if (options.max !== undefined) input.max = String(options.max);
    if (options.step !== undefined) input.step = String(options.step);
    if (options.placeholder) input.placeholder = options.placeholder;
    if (type === "select") {
      for (const choice of options.choices || []) {
        const pair = Array.isArray(choice) ? choice : [choice, choice];
        input.add(new Option(pair[1], pair[0]));
      }
      input.value = value ?? "";
    }
    wrap.append(input);
    if (options.help) wrap.append(make("span", "operations-help", options.help));
    return { wrap, input };
  }
  function checkField(name, label, checked = false, full = false) {
    const wrap = make("label", "operations-check" + (full ? " operations-full" : ""));
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = name;
    input.checked = checked;
    wrap.append(input, make("span", "", label));
    return { wrap, input };
  }
  function createDialog(titleText, className = "") {
    const dialog = make("dialog", "operations-dialog " + className);
    const head = make("div", "operations-dialog-head");
    const title = make("h2", "", titleText);
    title.id = "operations-dialog-title-" + String(++dialogSequence);
    dialog.setAttribute("aria-labelledby", title.id);
    const close = button("Close");
    head.append(title, close);
    const body = make("div", "operations-dialog-body");
    dialog.append(head, body);
    document.body.append(dialog);
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("cancel", (event) => { if (dialog.dataset.busy === "true") event.preventDefault(); });
    return { dialog, body, title, close };
  }

  window.GRLInstallOperations = (api) => {
    const root = api.root;
    if (!root || root.dataset.installed === "true") return;
    root.dataset.installed = "true";
    const state = {
      storefront: normalizeStorefront(null), submissions: [], inquiries: [], inboxFilter: "all",
      loaded: false, loading: false, savingStorefront: false, generation: 0,
    };

    const shell = make("div", "operations-shell");
    const heading = make("div", "operations-heading");
    const headingCopy = make("div");
    headingCopy.append(
      make("p", "operations-eyebrow", "Daily work, publishing and sales"),
      make("h2", "", "Operations"),
      make("p", "", "Review incoming information, update the calendar, manage public offers and recover earlier publications from one workspace."),
    );
    const refresh = button("Refresh workspace");
    heading.append(headingCopy, refresh);
    const kpis = make("div", "operations-kpis");
    const kpiInbox = make("div", "operations-kpi"), kpiCancelled = make("div", "operations-kpi");
    const kpiPartners = make("div", "operations-kpi"), kpiProducts = make("div", "operations-kpi");
    for (const [box, label] of [[kpiInbox, "Open inbox items"], [kpiCancelled, "Cancelled shows"], [kpiPartners, "Active partners"], [kpiProducts, "Active products"]]) {
      box.append(make("strong", "", "0"), make("span", "", label));
      kpis.append(box);
    }
    headingCopy.append(kpis);
    const status = make("p", "operations-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const grid = make("div", "operations-grid");

    const inboxCard = make("details", "operations-card operations-card--wide operations-card--pink");
    inboxCard.open = true;
    const inboxHead = make("div", "operations-card-head"), inboxTitle = make("div");
    inboxTitle.append(make("p", "operations-card-copy", "Shows, band updates and business inquiries arrive here. Nothing is published automatically."));
    const legacyInbox = button("Open full band inbox");
    inboxHead.append(inboxTitle, legacyInbox);
    const inboxFilters = make("div", "operations-filter-bar"), inboxList = make("ul", "operations-list");
    inboxCard.append(cardSummary("Direct inbox", "Review incoming shows and requests"), inboxHead, inboxFilters, inboxList);

    const scheduleCard = make("details", "operations-card operations-card--green");
    const scheduleTitle = make("div", "operations-card-head");
    const scheduleActions = make("div", "operations-actions");
    const recurringButton = button("Create recurring shows", "primary-button"), allShowsButton = button("Open all shows");
    scheduleActions.append(recurringButton, allShowsButton);
    const cancellationList = make("ul", "operations-compact-list");
    scheduleCard.append(cardSummary("Calendar controls", "Recurring shows, cancellations and restores"), scheduleTitle, make("p", "operations-card-copy", "Create a repeating run from a verified show, or cancel and restore listings without deleting them."), scheduleActions, cancellationList);

    const publishingCard = make("details", "operations-card operations-card--orange");
    const publishingHead = make("div", "operations-card-head");
    const publishingCopy = make("p", "operations-card-copy"), publishingActions = make("div", "operations-actions");
    const reviewButton = button("Review draft"), historyButton = button("Publication history");
    const publishButton = button("Publish changes", "primary-button"), reportButton = button("Reports");
    reportButton.id = "owner-reports-trigger";
    publishingActions.append(reviewButton, historyButton, publishButton, reportButton);
    publishingCard.append(cardSummary("Publication & recovery", "Preview, publish, restore and report"), publishingHead, publishingCopy, publishingActions);

    const mediaCard = make("details", "operations-card operations-card--pink");
    const mediaActions = make("div", "operations-actions"), mediaButton = button("Upload or replace photo", "primary-button");
    mediaActions.append(mediaButton);
    const mediaList = make("ul", "operations-compact-list");
    mediaCard.append(cardSummary("Photo studio", "Crop and replace approved photos"), make("p", "operations-card-copy", "Upload an approved artist or venue photo, crop it and reposition the subject before saving."), mediaActions, mediaList);

    const partnerCard = make("details", "operations-card operations-card--wide operations-card--green");
    const partnerHead = make("div", "operations-card-head"), partnerTitle = make("div"), partnerActions = make("div", "operations-actions");
    partnerTitle.append(make("p", "operations-card-copy", "Edit public plans, prices, checkout links, partner status, benefits and renewals."));
    const planButton = button("Add plan", "primary-button"), serviceButton = button("Add service");
    const agreementButton = button("Add partner"), quoteButton = button("Custom quote: Off");
    partnerActions.append(planButton, serviceButton, agreementButton, quoteButton);
    partnerHead.append(partnerTitle, partnerActions);
    const planList = make("ul", "operations-list"), agreementTitle = make("div", "operations-subhead"), agreementList = make("ul", "operations-list");
    agreementTitle.append(make("h3", "", "Partner records"));
    partnerCard.append(cardSummary("Partnerships & services", "Plans, partner records and renewals"), partnerHead, planList, agreementTitle, agreementList);

    const merchCard = make("details", "operations-card operations-card--wide operations-card--orange");
    const merchHead = make("div", "operations-card-head"), merchTitle = make("div"), productButton = button("Add product", "primary-button");
    const storeButton = button("Store link", "primary-button");
    const storeStatus = make("p", "operations-card-copy");
    const merchActions = make("div", "operations-actions");
    merchTitle.append(storeStatus);
    merchActions.append(storeButton, productButton);
    merchHead.append(merchTitle, merchActions);
    storeButton.addEventListener("click", () => {
      const ui = createDialog("Merch store link");
      const form = make("form", "operations-form");
      const url = field("storeUrl", "Public store address", "url", state.storefront.merch.storeUrl, {
        full: true, maxLength: 500, placeholder: "https://",
        help: "Use your public shop link. Visitors who choose Merch will go there directly. Clear the address and save to return to the GRL catalog."
      });
      const note = make("p", "operations-status operations-full");
      note.setAttribute("role", "status");
      const test = make("div", "operations-full");
      function check() {
        test.replaceChildren();
        const value = url.input.value.trim();
        let dest;
        try { dest = new URL(value); } catch {}
        const valid = !value || (dest && dest.protocol === "https:" && !dest.username && !dest.password &&
          dest.hostname.includes(".") && !/(?:^|\.)(?:localhost|local|internal|cmcnosky\.github\.io|grapevine-rocks-live-publishing\.cmcnosky\.chatgpt\.site)$|^[\d.]+$/.test(dest.hostname.replace(/\.$/,"")));
        url.input.setCustomValidity(valid ? "" : "Use the public HTTPS address of your external store.");
        if (valid && value) appendLink(test, "Open " + dest.hostname + " to check the link ↗", dest.href);
        note.textContent = "";
      }
      check();
      url.input.addEventListener("input", check);
      const actions = make("div", "operations-form-actions");
      const cancel = button("Cancel"), save = button("Save link", "primary-button");
      save.type = "submit";
      cancel.addEventListener("click", () => ui.dialog.close());
      actions.append(cancel, save);
      form.append(url.wrap, test, note, actions);
      ui.body.append(form);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        if (save.disabled || !form.reportValidity()) return;
        const next = clone(state.storefront);
        next.merch.storeUrl = url.input.value.trim();
        save.disabled = cancel.disabled = true;
        ui.dialog.dataset.busy = "true";
        const saved = await persistStorefront(next, next.merch.storeUrl ? "Store link is live." : "Merch now opens the GRL catalog.");
        save.disabled = cancel.disabled = false;
        ui.dialog.dataset.busy = "false";
        if (saved) ui.dialog.close();
        else { note.dataset.error = "true"; note.textContent = "Link not saved. Check the store address and refresh settings before retrying."; }
      });
      ui.dialog.addEventListener("close", () => ui.dialog.remove(), {once: true});
      ui.dialog.showModal();
      url.input.focus();
    });
    const productList = make("ul", "operations-list");
    merchCard.append(cardSummary("Merchandise", "Store link, products and availability"), merchHead, productList);

    grid.append(inboxCard, scheduleCard, publishingCard, mediaCard, partnerCard, merchCard);
    shell.append(heading, status, grid);
    root.replaceChildren(shell);

    const setStatus = (message, error = false) => {
      status.textContent = message;
      status.dataset.error = String(error);
    };
    const submissionsOpen = () => state.submissions.filter((item) => item && !["processed", "dismissed"].includes(item.status));
    const inquiriesOpen = () => state.inquiries.filter((item) => item && item.kind === "inquiry" && item.status !== "closed");
    const catalogShows = (published = false) => {
      const catalog = published ? api.getPublishedCatalog() : api.getCatalog();
      return catalog?.events || catalog?.shows || [];
    };

    function venueForSubmission(item, catalog = api.getCatalog()) {
      const places = catalog?.venues || [];
      return places.find((venue) => venue.id === item.venueId) || places.find((venue) =>
        api.normalizeName(venue.name) === api.normalizeName(item.venueName));
    }
    function showMatch(item) {
      const catalog = api.getCatalog();
      const venue = venueForSubmission(item, catalog);
      const name = api.normalizeName(item.artist), date = cleanText(item.date), time = cleanText(item.time);
      const possible = (catalog?.events || catalog?.shows || []).filter((show) =>
        show.date === date && api.normalizeName(show.artist) === name && (!venue || show.venueId === venue.id));
      const exact = possible.find((show) => !time || show.time === time || api.formatTime(show.time) === time);
      return { exact, possible, venue };
    }
    function updateKpis() {
      const cancelled = catalogShows().filter((show) => show.status === "cancelled").length;
      const activePartners = state.storefront.agreements.filter((item) => item.status === "active").length;
      const activeProducts = state.storefront.merch.products.filter((item) => item.active === true).length;
      kpiInbox.querySelector("strong").textContent = submissionsOpen().length + inquiriesOpen().length;
      kpiCancelled.querySelector("strong").textContent = cancelled;
      kpiPartners.querySelector("strong").textContent = activePartners;
      kpiProducts.querySelector("strong").textContent = activeProducts;
      const ownerState = api.getState();
      publishingCopy.textContent = ownerState.changed
        ? "The working draft has unpublished changes. Review them before publishing."
        : "The working draft matches published revision " + String(ownerState.revision ?? "—") + ".";
      reviewButton.disabled = !ownerState.changed;
      publishButton.disabled = !ownerState.changed || ownerState.conflict;
    }
    async function loadAll() {
      if (!api.isSignedIn() || state.loading) return;
      const generation = ++state.generation;
      state.loading = true;
      refresh.disabled = true;
      setStatus("Refreshing inbox and storefront…");
      try {
        const [submissions, requests, storefront] = await Promise.all([
          api.request("/submissions"), api.request("/commerce-requests"), api.request("/storefront"),
        ]);
        if (generation !== state.generation || !api.isSignedIn()) return;
        state.submissions = Array.isArray(submissions.submissions) ? submissions.submissions : [];
        state.inquiries = Array.isArray(requests.requests) ? requests.requests : [];
        state.storefront = normalizeStorefront(storefront);
        state.loaded = true;
        renderAll();
        setStatus("Workspace refreshed.");
      } catch (error) {
        if (generation === state.generation) setStatus(errorText(error), true);
      } finally {
        if (generation === state.generation) { state.loading = false; refresh.disabled = false; }
      }
    }
    async function persistStorefront(next, message) {
      if (state.savingStorefront || !api.isSignedIn()) return null;
      state.savingStorefront = true;
      setStatus("Saving storefront settings…");
      try {
        const saved = await api.request("/storefront", {
          method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next),
        });
        state.storefront = normalizeStorefront(saved);
        renderStorefront();
        updateKpis();
        setStatus(message);
        return state.storefront;
      } catch (error) {
        setStatus(errorText(error), true);
        if (error?.status === 409 || error?.status === 412) await loadAll();
        return null;
      } finally { state.savingStorefront = false; }
    }
    function submissionMeta(item) {
      const date = cleanText(item.date), time = cleanText(item.time);
      return [cleanText(item.venueName) || "Venue not supplied", api.formatDate(date), api.formatTime(time) || time].filter(Boolean).join(" · ");
    }
    function appendLink(parent, label, value) {
      if (!api.isPublicHttpUrl(value)) return;
      const link = make("a", "guide-link", label);
      link.href = value; link.target = "_blank"; link.rel = "noopener noreferrer";
      parent.append(link);
    }
    async function updateSubmission(item, nextStatus) {
      if (!api.isSignedIn()) return;
      try {
        await api.request("/submissions/" + encodeURIComponent(String(item.id)) + "/review", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: nextStatus }),
        });
        item.status = nextStatus;
        renderInbox(); updateKpis();
        setStatus(nextStatus === "processed" ? "Submission marked processed." : "Submission dismissed.");
      } catch (error) { setStatus(errorText(error), true); }
    }
    async function updateInquiry(item, nextStatus) {
      try {
        const saved = await api.request("/commerce-requests/" + encodeURIComponent(String(item.id)), {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus, previous: item.status || "new" }),
        });
        item.status = saved.status || nextStatus;
        renderInbox(); updateKpis(); setStatus("Inquiry updated.");
      } catch (error) { setStatus(errorText(error), true); }
    }
    function buildShowSeed(item, venue) {
      const source = cleanText(item.sourceURL || item.sourceUrl), artist = cleanText(item.artist);
      return {
        id: api.uniqueId("show"), title: artist, artist, venueId: venue?.id || "",
        date: cleanText(item.date), time: cleanText(item.time), endTime: cleanText(item.endTime),
        genres: "Live music", cover: "Not listed", summary: "", sourceStatus: "GRL guide",
        sourceNote: "", verifiedAt: "",
        sources: api.isPublicHttpUrl(source) ? [{ label: "Submitted source", url: source }] : [],
      };
    }
    function publishedBandMatches(item) {
      const profiles = api.getPublishedCatalog()?.bandProfiles || [];
      const profile = profiles.find((entry) => api.normalizeName(entry.artist) === api.normalizeName(item.artist));
      if (!profile) return false;
      return BAND_FIELDS.filter((key) => cleanText(item[key])).every((key) => cleanText(profile[key]) === cleanText(item[key]));
    }

    function openBandReview(item) {
      const catalog = api.getCatalog();
      if (!catalog) return;
      const profiles = catalog.bandProfiles || [];
      const existing = profiles.find((entry) => api.normalizeName(entry.artist) === api.normalizeName(item.artist)) || {};
      const ui = createDialog("Review band profile");
      const form = make("form", "operations-form");
      form.noValidate = true;
      const artist = field("artist", "Artist or band", "text", cleanText(item.artist), { required: true, maxLength: 140, full: true });
      form.append(artist.wrap);
      const specs = {
        officialUrl: ["Official profile link", "url", 500], bio: ["Biography", "textarea", 2400],
        listenUrl: ["Listening link", "url", 500], siteUrl: ["Band website", "url", 500],
        photoUrl: ["Public photo link", "url", 500], photoAlt: ["Photo description", "text", 220],
        photoCredit: ["Photo credit", "text", 140],
      };
      const inputs = {};
      for (const [key, spec] of Object.entries(specs)) {
        const proposed = cleanText(item.uploadedPhotoUrl && key === "photoUrl" ? item.uploadedPhotoUrl : item[key]);
        const control = field(key, spec[0], spec[1], proposed || cleanText(existing[key]), { maxLength: spec[2], full: spec[1] === "textarea" });
        inputs[key] = control.input;
        form.append(control.wrap);
      }
      const note = make("p", "operations-status operations-full");
      const cancel = button("Cancel"), save = button("Stage profile", "primary-button");
      save.type = "submit";
      const actions = make("div", "operations-form-actions");
      actions.append(note, cancel, save); form.append(actions); ui.body.append(form);
      cancel.addEventListener("click", () => ui.dialog.close());
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const profile = { artist: cleanText(artist.input.value) };
        for (const key of BAND_FIELDS) { const value = cleanText(inputs[key].value); if (value) profile[key] = value; }
        if (!BAND_FIELDS.some((key) => profile[key])) {
          note.textContent = "Add at least one biography, public link or photo."; note.dataset.error = "true"; return;
        }
        if (profile.photoUrl && !profile.photoAlt) {
          note.textContent = "Add a photo description for accessibility."; note.dataset.error = "true"; inputs.photoAlt.focus(); return;
        }
        const next = api.getCatalog();
        next.bandProfiles ||= [];
        const index = next.bandProfiles.findIndex((entry) => api.normalizeName(entry.artist) === api.normalizeName(profile.artist));
        if (index < 0) next.bandProfiles.push(profile); else next.bandProfiles[index] = profile;
        try {
          api.stageCatalog(next, "Band profile staged. Publish it before closing the inbox request.");
          ui.dialog.close(); renderInbox();
        } catch (error) {
          note.textContent = error.message || "The profile could not be staged."; note.dataset.error = "true";
        }
      });
      ui.dialog.addEventListener("close", () => ui.dialog.remove(), { once: true });
      ui.dialog.showModal(); artist.input.focus();
    }

    function renderInbox() {
      inboxFilters.replaceChildren();
      const counts = {
        all: submissionsOpen().length + inquiriesOpen().length,
        shows: submissionsOpen().filter((item) => item.kind !== "band").length,
        bands: submissionsOpen().filter((item) => item.kind === "band").length,
        inquiries: inquiriesOpen().length,
      };
      for (const [key, label] of [["all", "All"], ["shows", "Shows"], ["bands", "Bands"], ["inquiries", "Inquiries"]]) {
        const filter = button(label + " · " + counts[key]);
        filter.setAttribute("aria-pressed", String(state.inboxFilter === key));
        filter.addEventListener("click", () => { state.inboxFilter = key; renderInbox(); });
        inboxFilters.append(filter);
      }
      inboxList.replaceChildren();
      const records = [];
      for (const item of submissionsOpen()) {
        if (state.inboxFilter === "shows" && item.kind === "band") continue;
        if (state.inboxFilter === "bands" && item.kind !== "band") continue;
        if (state.inboxFilter === "inquiries") continue;
        records.push({ type: item.kind === "band" ? "band" : "show", item });
      }
      if (["all", "inquiries"].includes(state.inboxFilter)) {
        for (const item of inquiriesOpen()) records.push({ type: "inquiry", item });
      }
      records.sort((a, b) => String(b.item.receivedAt || "").localeCompare(String(a.item.receivedAt || "")));
      if (!records.length) {
        inboxList.append(make("li", "operations-empty", state.loaded ? "Nothing needs attention in this view." : "Open this section after signing in to load the inbox."));
        return;
      }
      for (const record of records) {
        const { type, item } = record;
        const row = make("li", "operations-row"), head = make("div", "operations-row-head");
        const title = make("h4", "", cleanText(item.artist || item.name || item.place) || (type === "inquiry" ? "Inquiry" : "Unnamed submission"));
        let chipText = type === "band" ? "Band profile" : type === "inquiry" ? "Business inquiry" : "Show submission";
        let chipClass = "operations-chip";
        const match = type === "show" ? showMatch(item) : null;
        if (type === "show" && item.notes?.startsWith("Show change requested. ")) { chipText = "Change requested"; chipClass += " operations-chip--orange"; row.classList.add("operations-row--attention"); }
        else if (match?.exact) { chipText = "Exact match in guide"; chipClass += " operations-chip--green"; row.classList.add("operations-row--ready"); }
        else if (match?.possible?.length) { chipText = "Possible duplicate"; chipClass += " operations-chip--orange"; row.classList.add("operations-row--attention"); }
        else if (type === "band" && publishedBandMatches(item)) { chipText = "Published profile matches"; chipClass += " operations-chip--green"; }
        head.append(title, make("span", chipClass, chipText)); row.append(head);
        if (type === "show") row.append(make("p", "operations-meta", submissionMeta(item)));
        if (type === "band") {
          const proposed = BAND_FIELDS.filter((key) => cleanText(item[key]) || (key === "photoUrl" && cleanText(item.uploadedPhotoUrl)));
          row.append(make("p", "operations-meta", proposed.length ? proposed.length + " proposed profile fields" : "No public profile fields supplied"));
        }
        if (type === "inquiry") {
          row.append(make("p", "operations-meta", [cleanText(item.place), cleanText(item.email), cleanText(item.style)].filter(Boolean).join(" · ")));
          if (item.details) row.append(make("p", "", cleanText(item.details)));
        }
        if (item.notes) row.append(make("p", "operations-meta", "Private note: " + cleanText(item.notes)));
        appendLink(row, type === "band" ? "Open submitted profile" : "Open submitted source", item.sourceURL || item.sourceUrl || item.link);
        const actions = make("div", "operations-actions");
        if (type === "show") {
          const review = button(match.exact ? "Edit matching show" : match.possible.length ? "Review possible duplicate" : "Review and import", "primary-button");
          review.addEventListener("click", () => {
            if (match.exact) api.openShow(match.exact.id);
            else if (match.possible.length === 1) api.openShow(match.possible[0].id);
            else api.openShow("", buildShowSeed(item, match.venue));
          });
          const done = button("Mark processed"); done.addEventListener("click", () => updateSubmission(item, "processed"));
          actions.append(review, done);
        } else if (type === "band") {
          const review = button("Review profile", "primary-button"); review.addEventListener("click", () => openBandReview(item));
          const done = button("Mark processed");
          done.disabled = !publishedBandMatches(item);
          done.title = done.disabled ? "Publish the submitted profile before closing this request." : "";
          done.addEventListener("click", () => updateSubmission(item, "processed"));
          actions.append(review, done);
        } else {
          const progress = button(item.status === "reviewed" ? "In progress" : "Start review", "primary-button");
          progress.disabled = item.status === "reviewed"; progress.addEventListener("click", () => updateInquiry(item, "reviewed"));
          const close = button("Close inquiry"); close.addEventListener("click", () => updateInquiry(item, "closed"));
          actions.append(progress, close);
        }
        if (type !== "inquiry") {
          const dismiss = button("Dismiss");
          dismiss.addEventListener("click", async () => {
            if (await api.confirm({ title: "Dismiss this submission?", message: "This closes the inbox item without changing the public site.", label: "Dismiss", danger: true })) updateSubmission(item, "dismissed");
          });
          actions.append(dismiss);
        }
        row.append(actions); inboxList.append(row);
      }
    }

    const addDays = (value, days) => {
      const date = new Date(value + "T12:00:00Z");
      date.setUTCDate(date.getUTCDate() + days);
      return date.toISOString().slice(0, 10);
    };
    const addMonths = (value, months) => {
      const source = new Date(value + "T12:00:00Z"), day = source.getUTCDate();
      const target = new Date(Date.UTC(source.getUTCFullYear(), source.getUTCMonth() + months, 1, 12));
      const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0, 12)).getUTCDate();
      target.setUTCDate(Math.min(day, last));
      return target.toISOString().slice(0, 10);
    };

    function openRecurringShows() {
      const catalog = api.getCatalog(), shows = catalogShows().filter((show) => show.status !== "cancelled");
      if (!catalog || !shows.length) { setStatus("Add a show before creating a recurring run.", true); return; }
      const ui = createDialog("Create recurring shows");
      const form = make("form", "operations-form"); form.noValidate = true;
      const template = field("template", "Use this show as the template", "select", "", { required: true, full: true, choices: [["", "Choose a show"]] });
      for (const show of [...shows].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))) {
        const venue = catalog.venues.find((item) => item.id === show.venueId)?.name || "Unknown venue";
        template.input.add(new Option([api.formatDate(show.date), api.formatTime(show.time), show.artist, venue].join(" · "), show.id));
      }
      const start = field("start", "First new date", "date", "", { required: true });
      const repeat = field("repeat", "Repeat", "select", "weekly", { choices: [["weekly", "Every week"], ["biweekly", "Every 2 weeks"], ["monthly", "Every month"]] });
      const occurrences = field("occurrences", "Number of new dates", "number", "4", { required: true, min: 1, max: 26, step: 1 });
      const preview = make("div", "operations-preview operations-full");
      const previewCopy = make("p", "operations-status"), previewList = make("ul", "operations-preview-list");
      preview.append(previewCopy, previewList);
      const note = make("p", "operations-status operations-full");
      const cancel = button("Cancel"), save = button("Stage recurring shows", "primary-button"); save.type = "submit";
      const actions = make("div", "operations-form-actions"); actions.append(note, cancel, save);
      form.append(template.wrap, start.wrap, repeat.wrap, occurrences.wrap, preview, actions); ui.body.append(form);
      let plan = [];
      function calculate() {
        previewList.replaceChildren(); plan = [];
        const source = shows.find((show) => show.id === template.input.value), count = Number(occurrences.input.value);
        if (!source || !isDate(start.input.value) || !Number.isInteger(count) || count < 1 || count > 26) {
          previewCopy.textContent = "Choose a show, first date and number of dates."; save.disabled = true; return;
        }
        for (let index = 0; index < count; index++) {
          const date = repeat.input.value === "monthly" ? addMonths(start.input.value, index) : addDays(start.input.value, index * (repeat.input.value === "biweekly" ? 14 : 7));
          const duplicate = catalogShows().find((show) => show.date === date && show.time === source.time && show.venueId === source.venueId && api.normalizeName(show.artist) === api.normalizeName(source.artist));
          plan.push({ date, source, duplicate });
          const row = make("li");
          row.append(make("span", "", api.formatDate(date)), make("strong", "", duplicate ? "Already listed" : "Ready")); previewList.append(row);
        }
        const ready = plan.filter((item) => !item.duplicate).length;
        previewCopy.textContent = ready + (ready === 1 ? " new show is ready." : " new shows are ready.") + (ready < plan.length ? " Existing duplicates will be skipped." : "");
        save.disabled = ready === 0;
      }
      template.input.addEventListener("change", () => {
        const source = shows.find((show) => show.id === template.input.value);
        if (source) start.input.value = addDays(source.date, 7);
        calculate();
      });
      for (const input of [start.input, repeat.input, occurrences.input]) input.addEventListener("input", calculate);
      cancel.addEventListener("click", () => ui.dialog.close());
      form.addEventListener("submit", (event) => {
        event.preventDefault(); calculate();
        if (!form.reportValidity() || !plan.some((item) => !item.duplicate)) return;
        const next = api.getCatalog(), key = Array.isArray(next.events) ? "events" : "shows";
        for (const item of plan.filter((entry) => !entry.duplicate)) {
          const show = clone(item.source);
          show.id = api.uniqueId("show"); show.date = item.date; delete show.status;
          next[key].push(show);
        }
        try {
          const added = plan.filter((item) => !item.duplicate).length;
          api.stageCatalog(next, added + (added === 1 ? " recurring show staged." : " recurring shows staged.") + " Review and publish when ready.");
          ui.dialog.close(); renderSchedule(); updateKpis();
        } catch (error) { note.textContent = error.message || "The recurring shows could not be staged."; note.dataset.error = "true"; }
      });
      ui.dialog.addEventListener("close", () => ui.dialog.remove(), { once: true });
      calculate(); ui.dialog.showModal(); template.input.focus();
    }

    function renderSchedule() {
      cancellationList.replaceChildren();
      const today = api.localDate();
      const active = catalogShows().filter((show) => show.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const cancelled = catalogShows().filter((show) => show.status === "cancelled" && show.date < today)
        .sort((a, b) => b.date.localeCompare(a.date));
      const visible = [...active.slice(0, 8), ...cancelled.slice(0, Math.max(0, 8 - active.length))];
      if (!visible.length) { cancellationList.append(make("li", "operations-empty", "No shows are available to manage.")); return; }
      for (const show of visible) {
        const row = make("li");
        const when = make("strong", "", api.formatDate(show.date) + " · " + api.formatTime(show.time));
        const catalog = api.getCatalog(), venue = catalog?.venues?.find((item) => item.id === show.venueId)?.name || "Unknown venue";
        const details = make("span", "", show.artist + " · " + venue);
        const action = button(show.status === "cancelled" ? "Restore" : "Cancel");
        if (show.status !== "cancelled") action.classList.add("operations-danger");
        action.addEventListener("click", async () => { await api.cancelShow(show.id, show.status !== "cancelled"); renderSchedule(); updateKpis(); });
        row.append(when, details, action); cancellationList.append(row);
      }
    }

    function checkoutValid(value) {
      if (!value) return true;
      try { const url = new URL(value); return url.protocol === "https:" && url.hostname === "buy.stripe.com"; }
      catch (_) { return false; }
    }
    function httpsValid(value) {
      if (!value) return true;
      try { return new URL(value).protocol === "https:"; } catch (_) { return false; }
    }
    function saveCollection(kind, record, oldId = "") {
      const next = clone(state.storefront);
      let list;
      if (kind === "plan") list = next.partnerships.plans;
      else if (kind === "service") list = next.services;
      else if (kind === "agreement") list = next.agreements;
      else list = next.merch.products;
      const idKey = kind === "agreement" ? "venueId" : "id";
      const index = list.findIndex((item) => item[idKey] === (oldId || record[idKey]));
      if (index < 0) list.push(record); else list[index] = record;
      return next;
    }
    async function removeCollection(kind, id, label) {
      if (!(await api.confirm({ title: "Remove " + label + "?", message: "This removes it from the public storefront settings. Existing external payment records are not changed.", label: "Remove", danger: true }))) return;
      const next = clone(state.storefront);
      if (kind === "plan") next.partnerships.plans = next.partnerships.plans.filter((item) => item.id !== id);
      if (kind === "service") next.services = next.services.filter((item) => item.id !== id);
      if (kind === "agreement") next.agreements = next.agreements.filter((item) => item.venueId !== id);
      if (kind === "product") next.merch.products = next.merch.products.filter((item) => item.id !== id);
      await persistStorefront(next, label + " removed.");
    }

    function openPlanEditor(existing = null) {
      const ui = createDialog(existing ? "Edit partnership plan" : "Add partnership plan");
      const form = make("form", "operations-form"); form.noValidate = true;
      const available = PLAN_IDS.filter((id) => !state.storefront.partnerships.plans.some((plan) => plan.id === id) || existing?.id === id);
      const id = field("id", "Plan ID", "select", existing?.id || available[0] || "", { required: true, choices: available });
      id.input.disabled = Boolean(existing);
      const name = field("name", "Public plan name", "text", existing?.name || "", { required: true, maxLength: 80 });
      const summary = field("summary", "Short summary", "textarea", existing?.summary || "", { required: true, maxLength: 240, full: true });
      const benefits = field("benefits", "Benefits, one per line", "textarea", (existing?.benefits || []).join("\n"), { required: true, maxLength: 3600, full: true, help: "Up to 12 benefits, one per line." });
      const price = field("price", "Price", "text", dollars(existing?.priceCents), { placeholder: "Leave blank for a private quote" });
      const interval = field("interval", "Billing interval", "select", existing?.interval || "month", { choices: [["month", "Monthly"], ["year", "Yearly"]] });
      const checkout = field("checkoutUrl", "Stripe checkout link", "url", existing?.checkoutUrl || "", { maxLength: 500, full: true, help: "Use the buy.stripe.com link created for this plan." });
      const active = checkField("active", "Show this plan publicly", existing?.active === true, true);
      const note = make("p", "operations-status operations-full");
      const cancel = button("Cancel"), save = button("Save plan", "primary-button"); save.type = "submit";
      const actions = make("div", "operations-form-actions"); actions.append(note, cancel, save);
      form.append(id.wrap, name.wrap, summary.wrap, benefits.wrap, price.wrap, interval.wrap, checkout.wrap, active.wrap, actions); ui.body.append(form);
      cancel.addEventListener("click", () => ui.dialog.close());
      form.addEventListener("submit", async (event) => {
        event.preventDefault(); if (!form.reportValidity()) return;
        try {
          const record = {
            id: existing?.id || id.input.value, name: cleanText(name.input.value), summary: cleanText(summary.input.value),
            benefits: benefits.input.value.split(/\r?\n/).map(cleanText).filter(Boolean),
            interval: interval.input.value, checkoutUrl: cleanText(checkout.input.value), active: active.input.checked,
          };
          const priceCents = centsFrom(price.input.value);
          if (priceCents !== undefined) record.priceCents = priceCents;
          if (!record.benefits.length || record.benefits.length > 12 || record.benefits.some((benefit) => benefit.length > 300))
            throw new Error("Use 1 to 12 benefits, each no longer than 300 characters.");
          if (!checkoutValid(record.checkoutUrl)) throw new Error("Use a complete buy.stripe.com checkout link.");
          const saved = await persistStorefront(saveCollection("plan", record, existing?.id), "Partnership plan saved.");
          if (saved) ui.dialog.close(); else throw new Error("The plan was not saved.");
        } catch (error) { note.textContent = error.message; note.dataset.error = "true"; }
      });
      ui.dialog.addEventListener("close", () => ui.dialog.remove(), { once: true }); ui.dialog.showModal(); name.input.focus();
    }

    function openServiceEditor(existing = null) {
      const ui = createDialog(existing ? "Edit service" : "Add service");
      const form = make("form", "operations-form"); form.noValidate = true;
      const available = SERVICE_IDS.filter((id) => !state.storefront.services.some((service) => service.id === id) || existing?.id === id);
      const id = field("id", "Service ID", "select", existing?.id || available[0] || "", { required: true, choices: available }); id.input.disabled = Boolean(existing);
      const name = field("name", "Public service name", "text", existing?.name || "", { required: true, maxLength: 90 });
      const summary = field("summary", "Description", "textarea", existing?.summary || "", { required: true, maxLength: 500, full: true });
      const exampleLabel = field("exampleLabel", "Example link label", "text", existing?.exampleLabel || "", { maxLength: 100 });
      const exampleUrl = field("exampleUrl", "Example link", "url", existing?.exampleUrl || "", { maxLength: 500 });
      const checkout = field("checkoutUrl", "Stripe checkout link", "url", existing?.checkoutUrl || "", { maxLength: 500, full: true });
      const active = checkField("active", "Show this service publicly", existing?.active === true, true);
      const note = make("p", "operations-status operations-full"), cancel = button("Cancel"), save = button("Save service", "primary-button"); save.type = "submit";
      const actions = make("div", "operations-form-actions"); actions.append(note, cancel, save);
      form.append(id.wrap, name.wrap, summary.wrap, exampleLabel.wrap, exampleUrl.wrap, checkout.wrap, active.wrap, actions); ui.body.append(form);
      cancel.addEventListener("click", () => ui.dialog.close());
      form.addEventListener("submit", async (event) => {
        event.preventDefault(); if (!form.reportValidity()) return;
        try {
          const record = { id: existing?.id || id.input.value, name: cleanText(name.input.value), summary: cleanText(summary.input.value),
            exampleLabel: cleanText(exampleLabel.input.value), exampleUrl: cleanText(exampleUrl.input.value), checkoutUrl: cleanText(checkout.input.value), active: active.input.checked };
          if (record.exampleUrl && !httpsValid(record.exampleUrl)) throw new Error("Use a complete HTTPS example link.");
          if (record.exampleUrl && !record.exampleLabel) throw new Error("Add a label for the example link.");
          if (!checkoutValid(record.checkoutUrl)) throw new Error("Use a complete buy.stripe.com checkout link.");
          const saved = await persistStorefront(saveCollection("service", record, existing?.id), "Service saved.");
          if (saved) ui.dialog.close(); else throw new Error("The service was not saved.");
        } catch (error) { note.textContent = error.message; note.dataset.error = "true"; }
      });
      ui.dialog.addEventListener("close", () => ui.dialog.remove(), { once: true }); ui.dialog.showModal(); name.input.focus();
    }

    const readImage = async (file) => {
      if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Choose a valid JPEG, PNG or WebP image.");
      }
      // ImageBitmap reads the selected file without a data: image URL. The login
      // page intentionally blocks data: images in its content-security policy.
      if (typeof createImageBitmap === "function") {
        try { return await createImageBitmap(file); }
        catch (_) { throw new Error("Choose a valid JPEG, PNG or WebP image."); }
      }
      return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("The image could not be read."));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("Choose a valid JPEG, PNG or WebP image."));
        image.onload = () => resolve(image);
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
      });
    };
    const dataBytes = (value) => Math.ceil((String(value).split(",")[1]?.length || 0) * .75);
    function encodedCanvas(canvas) {
      for (const type of ["image/webp", "image/jpeg"]) {
        for (const quality of [.9, .82, .74, .66, .58]) {
          const value = canvas.toDataURL(type, quality);
          if (value.startsWith("data:" + type) && dataBytes(value) <= 900000) return value;
        }
      }
      throw new Error("This image is still too large. Choose a smaller source image.");
    }
    async function uploadProductFile(file) {
      if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPEG, PNG or WebP image.");
      const image = await readImage(file), sourceWidth = image.naturalWidth || image.width,
        sourceHeight = image.naturalHeight || image.height, max = 1400,
        scale = Math.min(1, max / Math.max(sourceWidth, sourceHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(sourceWidth * scale));
      canvas.height = Math.max(1, Math.round(sourceHeight * scale));
      canvas.getContext("2d", { alpha: false }).drawImage(image, 0, 0, canvas.width, canvas.height);
      const result = await api.request("/media", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dataUrl: encodedCanvas(canvas) }),
      });
      if (!httpsValid(result.url)) throw new Error("The image service returned an invalid URL.");
      return result.url;
    }

    function openAgreementEditor(existing = null) {
      const catalog = api.getCatalog();
      if (!catalog?.venues?.length) { setStatus("Add a venue before creating a partner record.", true); return; }
      const ui = createDialog(existing ? "Edit partner record" : "Add partner record");
      const form = make("form", "operations-form"); form.noValidate = true;
      const venues = [...catalog.venues].sort((a, b) => a.name.localeCompare(b.name)).map((item) => [item.id, item.name]);
      const venue = field("venueId", "Venue", "select", existing?.venueId || "", { required: true, choices: [["", "Choose a venue"], ...venues] });
      venue.input.disabled = Boolean(existing);
      const tier = field("tier", "Tier", "select", existing?.tier || "community", { choices: TIERS });
      const statusField = field("status", "Status", "select", existing?.status || "pending", { choices: PARTNER_STATES });
      const renewal = field("renewalDate", "Renewal date", "date", existing?.renewalDate || "");
      const email = field("contactEmail", "Contact email", "email", existing?.contactEmail || "", { maxLength: 254 });
      const amount = field("amount", "Agreed amount", "text", dollars(existing?.amountCents), { placeholder: "0.00" });
      const notes = field("notes", "Private notes", "textarea", existing?.notes || "", { maxLength: 1200, full: true });
      const note = make("p", "operations-status operations-full"), cancel = button("Cancel"), save = button("Save partner", "primary-button"); save.type = "submit";
      const actions = make("div", "operations-form-actions"); actions.append(note, cancel, save);
      form.append(venue.wrap, tier.wrap, statusField.wrap, renewal.wrap, email.wrap, amount.wrap, notes.wrap, actions); ui.body.append(form);
      cancel.addEventListener("click", () => ui.dialog.close());
      form.addEventListener("submit", async (event) => {
        event.preventDefault(); if (!form.reportValidity()) return;
        try {
          const record = { venueId: existing?.venueId || venue.input.value, tier: tier.input.value, status: statusField.input.value,
            renewalDate: cleanText(renewal.input.value), notes: cleanText(notes.input.value), contactEmail: cleanText(email.input.value) };
          const amountCents = centsFrom(amount.input.value); if (amountCents !== undefined) record.amountCents = amountCents;
          if (record.renewalDate && !isDate(record.renewalDate)) throw new Error("Choose a valid renewal date.");
          const duplicate = state.storefront.agreements.some((item) => item.venueId === record.venueId && item.venueId !== existing?.venueId);
          if (duplicate) throw new Error("That venue already has a partner record.");
          const saved = await persistStorefront(saveCollection("agreement", record, existing?.venueId), "Partner record saved.");
          if (saved) ui.dialog.close(); else throw new Error("The partner record was not saved.");
        } catch (error) { note.textContent = error.message; note.dataset.error = "true"; }
      });
      ui.dialog.addEventListener("close", () => ui.dialog.remove(), { once: true }); ui.dialog.showModal(); venue.input.focus();
    }

    function openProductEditor(existing = null) {
      const ui = createDialog(existing ? "Edit merchandise" : "Add merchandise");
      const form = make("form", "operations-form"); form.noValidate = true;
      const title = field("title", "Product title", "text", existing?.title || "", { required: true, maxLength: 140 });
      const subtitle = field("subtitle", "Short description", "text", existing?.subtitle || "", { maxLength: 400 });
      const category = field("category", "Category", "select", existing?.category || PRODUCT_CATEGORIES[0], { choices: PRODUCT_CATEGORIES });
      const stock = field("stockStatus", "Stock status", "select", existing?.stockStatus || "available", { choices: STOCK_STATES });
      const price = field("price", "Current price", "text", dollars(existing?.priceCents), { placeholder: "0.00" });
      const compare = field("compareAt", "Regular price before sale", "text", dollars(existing?.compareAtCents), { placeholder: "0.00" });
      const sale = field("saleLabel", "Sale label", "text", existing?.saleLabel || "", { maxLength: 90 });
      const purchase = field("purchaseUrl", "Purchase page", "url", existing?.purchaseUrl || "", { maxLength: 500 });
      const checkout = field("checkoutUrl", "Stripe checkout link", "url", existing?.checkoutUrl || "", { maxLength: 500, full: true });
      const imageUrl = field("imageUrl", "Product image URL", "url", existing?.imageUrl || "", { maxLength: 500, full: true });
      const imageFile = field("imageFile", "Or upload a product image", "file", "", { full: true, help: "JPEG, PNG or WebP. The file is optimized before upload." });
      imageFile.input.accept = "image/jpeg,image/png,image/webp";
      const alt = field("alt", "Image description", "text", existing?.alt || "", { maxLength: 240, full: true });
      const active = checkField("active", "Show this product publicly", existing?.active === true, true);
      const note = make("p", "operations-status operations-full"), cancel = button("Cancel"), save = button("Save product", "primary-button"); save.type = "submit";
      const actions = make("div", "operations-form-actions"); actions.append(note, cancel, save);
      form.append(title.wrap, subtitle.wrap, category.wrap, stock.wrap, price.wrap, compare.wrap, sale.wrap, purchase.wrap, checkout.wrap, imageUrl.wrap, imageFile.wrap, alt.wrap, active.wrap, actions); ui.body.append(form);
      cancel.addEventListener("click", () => ui.dialog.close());
      form.addEventListener("submit", async (event) => {
        event.preventDefault(); if (!form.reportValidity() || ui.dialog.dataset.busy === "true") return;
        ui.dialog.dataset.busy = "true"; save.disabled = cancel.disabled = true;
        try {
          let url = cleanText(imageUrl.input.value);
          if (imageFile.input.files[0]) { note.textContent = "Optimizing and uploading image…"; url = await uploadProductFile(imageFile.input.files[0]); }
          const priceCents = centsFrom(price.input.value), compareAtCents = centsFrom(compare.input.value);
          if (priceCents !== undefined && compareAtCents !== undefined && compareAtCents <= priceCents) throw new Error("The regular price must be higher than the current sale price.");
          if (url && !httpsValid(url)) throw new Error("Use a complete HTTPS image URL.");
          if (url && !cleanText(alt.input.value)) throw new Error("Add an image description for accessibility.");
          if (!httpsValid(cleanText(purchase.input.value))) throw new Error("Use a complete HTTPS purchase page link.");
          if (!checkoutValid(cleanText(checkout.input.value))) throw new Error("Use a complete buy.stripe.com checkout link.");
          const id = existing?.id || photoId(title.input.value);
          if (!id) throw new Error("Use a product title that can form an ID.");
          if (!existing && state.storefront.merch.products.some((item) => item.id === id)) throw new Error("A product with that ID already exists.");
          const record = { id, title: cleanText(title.input.value), subtitle: cleanText(subtitle.input.value), category: category.input.value,
            active: active.input.checked, saleLabel: cleanText(sale.input.value), purchaseUrl: cleanText(purchase.input.value), checkoutUrl: cleanText(checkout.input.value),
            imageUrl: url, alt: cleanText(alt.input.value), stockStatus: stock.input.value };
          if (priceCents !== undefined) record.priceCents = priceCents;
          if (compareAtCents !== undefined) record.compareAtCents = compareAtCents;
          const saved = await persistStorefront(saveCollection("product", record, existing?.id), "Product saved.");
          if (saved) ui.dialog.close(); else throw new Error("The product was not saved.");
        } catch (error) { note.textContent = error.message; note.dataset.error = "true"; }
        finally { ui.dialog.dataset.busy = "false"; save.disabled = cancel.disabled = false; }
      });
      ui.dialog.addEventListener("close", () => ui.dialog.remove(), { once: true }); ui.dialog.showModal(); title.input.focus();
    }

    function photoChoices() {
      const catalog = api.getCatalog() || {};
      const rows = [];
      for (const venue of [...(catalog.venues || [])].sort((a, b) => a.name.localeCompare(b.name)))
        rows.push({ key: venue.id, label: "Venue · " + venue.name, name: venue.name });
      const artists = new Set();
      for (const profile of catalog.bandProfiles || []) if (cleanText(profile.artist)) artists.add(cleanText(profile.artist));
      for (const show of catalog.events || catalog.shows || []) if (cleanText(show.artist)) artists.add(cleanText(show.artist));
      for (const artist of [...artists].sort((a, b) => a.localeCompare(b))) {
        const key = photoId(artist);
        if (key && !rows.some((row) => row.key === key)) rows.push({ key, label: "Artist · " + artist, name: artist });
      }
      return rows;
    }

    function openPhotoStudio(initialKey = "") {
      const choices = photoChoices();
      if (!choices.length) { setStatus("Add a venue or artist before saving a photo.", true); return; }
      const ui = createDialog("Photo studio", "operations-dialog--media");
      const form = make("form", "operations-form");
      form.noValidate = true;
      const target = field("target", "Artist or venue", "select", initialKey || choices[0].key, {
        required: true, full: true, choices: choices.map((row) => [row.key, row.label]),
      });
      const file = field("photo", "Choose a photo", "file", "", { full: true, help: "JPEG, PNG or WebP. Use the controls to place the subject inside the landscape crop." });
      file.input.accept = "image/jpeg,image/png,image/webp";
      const alt = field("alt", "Photo description", "text", "", { required: true, maxLength: 240, full: true });
      const credit = field("credit", "Photo credit", "text", "", { required: true, maxLength: 180, full: true });
      const layout = make("div", "operations-media-layout operations-full");
      const stage = make("div", "operations-crop-stage");
      const canvas = document.createElement("canvas");
      canvas.width = 1200; canvas.height = 800;
      stage.append(canvas);
      const controls = make("div", "operations-media-controls");
      const zoom = field("zoom", "Zoom", "range", "0", { min: 0, max: 180, step: 1 });
      const horizontal = field("horizontal", "Move left or right", "range", "0", { min: -100, max: 100, step: 1 });
      const vertical = field("vertical", "Move up or down", "range", "0", { min: -100, max: 100, step: 1 });
      for (const control of [zoom, horizontal, vertical]) control.wrap.classList.add("operations-range");
      const preview = document.createElement("img");
      preview.className = "operations-image-preview"; preview.alt = "Current saved crop"; preview.hidden = true;
      controls.append(zoom.wrap, horizontal.wrap, vertical.wrap, preview);
      layout.append(stage, controls);
      const note = make("p", "operations-status operations-full");
      const remove = button("Remove saved override", "secondary-button operations-danger");
      const cancel = button("Cancel"), save = button("Save photo", "primary-button"); save.type = "submit";
      const actions = make("div", "operations-form-actions"); actions.append(note, remove, cancel, save);
      form.append(target.wrap, file.wrap, layout, alt.wrap, credit.wrap, actions); ui.body.append(form);
      let sourceImage = null;

      function current() { return state.storefront.photos[target.input.value] || null; }
      function draw() {
        const context = canvas.getContext("2d", { alpha: false });
        context.fillStyle = "#eee7dc"; context.fillRect(0, 0, canvas.width, canvas.height);
        if (!sourceImage) {
          context.fillStyle = "#403748"; context.textAlign = "center"; context.font = "700 34px sans-serif";
          context.fillText("Choose a photo to crop", canvas.width / 2, canvas.height / 2);
          return;
        }
        const sourceWidth = sourceImage.naturalWidth || sourceImage.width;
        const sourceHeight = sourceImage.naturalHeight || sourceImage.height;
        const base = Math.max(canvas.width / sourceWidth, canvas.height / sourceHeight);
        const scale = base * (1 + Number(zoom.input.value) / 100);
        const width = sourceWidth * scale, height = sourceHeight * scale;
        const left = (canvas.width - width) * (Number(horizontal.input.value) + 100) / 200;
        const top = (canvas.height - height) * (Number(vertical.input.value) + 100) / 200;
        context.drawImage(sourceImage, left, top, width, height);
      }
      function loadTarget() {
        const record = current();
        alt.input.value = record?.alt || ""; credit.input.value = record?.credit || "";
        preview.hidden = !record?.url;
        if (record?.url) preview.src = record.url; else preview.removeAttribute("src");
        remove.hidden = !record; sourceImage = null; file.input.value = "";
        zoom.input.value = horizontal.input.value = vertical.input.value = "0"; draw();
      }
      target.input.addEventListener("change", loadTarget);
      file.input.addEventListener("change", async () => {
        note.textContent = "Reading photo…"; note.dataset.error = "false"; save.disabled = true;
        try { sourceImage = await readImage(file.input.files[0]); draw(); note.textContent = "Photo ready to crop."; }
        catch (error) { sourceImage = null; draw(); note.textContent = error.message; note.dataset.error = "true"; }
        finally { save.disabled = false; }
      });
      for (const control of [zoom.input, horizontal.input, vertical.input]) control.addEventListener("input", draw);
      cancel.addEventListener("click", () => ui.dialog.close());
      remove.addEventListener("click", async () => {
        const key = target.input.value;
        if (!current() || !(await api.confirm({ title: "Remove this photo override?", message: "The original guide photo will be used again after this setting is saved.", label: "Remove override", danger: true }))) return;
        const next = clone(state.storefront); delete next.photos[key];
        if (await persistStorefront(next, "Photo override removed.")) { ui.dialog.close(); renderMedia(); }
      });
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!form.reportValidity() || ui.dialog.dataset.busy === "true") return;
        if (!sourceImage && !current()?.url) { note.textContent = "Choose a photo to crop."; note.dataset.error = "true"; file.input.focus(); return; }
        ui.dialog.dataset.busy = "true"; save.disabled = cancel.disabled = remove.disabled = true;
        try {
          let url = current()?.url || "";
          if (sourceImage) {
            note.textContent = "Optimizing and uploading the crop…";
            const result = await api.request("/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dataUrl: encodedCanvas(canvas) }) });
            if (!httpsValid(result.url)) throw new Error("The image service returned an invalid URL.");
            url = result.url;
          }
          const next = clone(state.storefront);
          next.photos[target.input.value] = { url, alt: cleanText(alt.input.value), credit: cleanText(credit.input.value) };
          if (await persistStorefront(next, "Photo saved.")) { ui.dialog.close(); renderMedia(); }
          else throw new Error("The photo was not saved.");
        } catch (error) { note.textContent = error.message || errorText(error); note.dataset.error = "true"; }
        finally { ui.dialog.dataset.busy = "false"; save.disabled = cancel.disabled = remove.disabled = false; }
      });
      ui.dialog.addEventListener("close", () => ui.dialog.remove(), { once: true });
      loadTarget(); ui.dialog.showModal(); target.input.focus();
    }

    function rowBase(title, meta, chips = []) {
      const row = make("li", "operations-row"), head = make("div", "operations-row-head");
      head.append(make("h4", "", title));
      for (const chip of chips) head.append(make("span", "operations-chip " + (chip.className || ""), chip.label));
      row.append(head);
      if (meta) row.append(make("p", "operations-meta", meta));
      return row;
    }
    function renderStorefront() {
      const destination = state.storefront.merch.storeUrl;
      storeStatus.textContent = destination ? "Merch opens " + new URL(destination).hostname + ". Your GRL catalog is saved below." : "Merch opens the GRL catalog. Use Store link to connect an external shop.";
      planList.replaceChildren(); agreementList.replaceChildren(); productList.replaceChildren();
      const planHeading = make("li", "operations-subhead"); planHeading.append(make("h3", "", "Venue plans")); planList.append(planHeading);
      for (const plan of state.storefront.partnerships.plans) {
        const price = Number.isInteger(plan.priceCents) ? money(plan.priceCents) + (plan.interval === "year" ? " / year" : " / month") : "Private quote";
        const row = rowBase(plan.name || plan.id, price + " · " + (plan.benefits?.length || 0) + " benefits", [{ label: plan.active ? "Public" : "Hidden", className: plan.active ? "operations-chip--green" : "" }]);
        const actions = make("div", "operations-actions"), edit = button("Edit plan"); edit.addEventListener("click", () => openPlanEditor(plan)); actions.append(edit); row.append(actions); planList.append(row);
      }
      const serviceHeading = make("li", "operations-subhead"); serviceHeading.append(make("h3", "", "Projects & sponsorships")); planList.append(serviceHeading);
      for (const service of state.storefront.services) {
        const row = rowBase(service.name || service.id, cleanText(service.summary), [{ label: service.active ? "Public" : "Hidden", className: service.active ? "operations-chip--green" : "" }]);
        const actions = make("div", "operations-actions"), edit = button("Edit service"); edit.addEventListener("click", () => openServiceEditor(service)); actions.append(edit); row.append(actions); planList.append(row);
      }
      const catalog = api.getCatalog() || {};
      for (const agreement of state.storefront.agreements) {
        const venue = (catalog.venues || []).find((item) => item.id === agreement.venueId)?.name || agreement.venueId;
        const row = rowBase(venue, [agreement.tier, agreement.status, money(agreement.amountCents), agreement.renewalDate ? "Renews " + agreement.renewalDate : ""].filter(Boolean).join(" · "), [{ label: agreement.status }]);
        const actions = make("div", "operations-actions"), edit = button("Edit partner"), remove = button("Remove", "secondary-button operations-danger");
        edit.addEventListener("click", () => openAgreementEditor(agreement)); remove.addEventListener("click", () => removeCollection("agreement", agreement.venueId, venue + " partner record"));
        actions.append(edit, remove); row.append(actions); agreementList.append(row);
      }
      if (!state.storefront.agreements.length) agreementList.append(make("li", "operations-empty", "No partner records yet."));
      for (const product of state.storefront.merch.products) {
        const row = rowBase(product.title || product.id, [product.category, money(product.priceCents), product.stockStatus || "available"].join(" · "), [{ label: product.active ? "Public" : "Hidden", className: product.active ? "operations-chip--green" : "" }]);
        const actions = make("div", "operations-actions"), edit = button("Edit product"); edit.addEventListener("click", () => openProductEditor(product)); actions.append(edit); row.append(actions); productList.append(row);
      }
      if (!state.storefront.merch.products.length) productList.append(make("li", "operations-empty", "No products have been added."));
      quoteButton.textContent = "Custom quote: " + (state.storefront.partnerships.customQuote ? "On" : "Off");
      quoteButton.setAttribute("aria-pressed", String(state.storefront.partnerships.customQuote));
      planButton.disabled = !PLAN_IDS.some((id) => !state.storefront.partnerships.plans.some((plan) => plan.id === id));
      serviceButton.disabled = !SERVICE_IDS.some((id) => !state.storefront.services.some((service) => service.id === id));
    }
    function renderMedia() {
      mediaList.replaceChildren();
      const choices = new Map(photoChoices().map((choice) => [choice.key, choice.label]));
      for (const [key, photo] of Object.entries(state.storefront.photos)) {
        const row = make("li"), label = make("span", "", choices.get(key) || key), edit = button("Edit");
        if (photo?.url) { const image = document.createElement("img"); image.className = "operations-list-thumb"; image.src = photo.url; image.alt = ""; row.append(image); }
        edit.addEventListener("click", () => openPhotoStudio(key)); row.append(label, edit); mediaList.append(row);
      }
      if (!Object.keys(state.storefront.photos).length) mediaList.append(make("li", "operations-empty", "No photo overrides are saved."));
    }
    function renderAll() { renderInbox(); renderSchedule(); renderStorefront(); renderMedia(); updateKpis(); }

    refresh.addEventListener("click", loadAll);
    legacyInbox.addEventListener("click", () => document.getElementById("owner-submission-inbox-trigger")?.click());
    recurringButton.addEventListener("click", openRecurringShows);
    allShowsButton.addEventListener("click", () => api.selectTab("shows", true));
    reviewButton.addEventListener("click", () => document.getElementById("desk-review-changes")?.click());
    historyButton.addEventListener("click", () => document.getElementById("owner-history-trigger")?.click());
    publishButton.addEventListener("click", api.publish);
    mediaButton.addEventListener("click", () => openPhotoStudio());
    planButton.addEventListener("click", () => openPlanEditor());
    serviceButton.addEventListener("click", () => openServiceEditor());
    agreementButton.addEventListener("click", () => openAgreementEditor());
    productButton.addEventListener("click", () => openProductEditor());
    quoteButton.addEventListener("click", async () => {
      const next = clone(state.storefront); next.partnerships.customQuote = !next.partnerships.customQuote;
      await persistStorefront(next, "Custom quote setting updated.");
    });
    window.addEventListener("grl-owner-session", (event) => {
      if (event.detail?.signedIn) loadAll();
      else { state.generation++; state.loaded = false; state.submissions = []; state.inquiries = []; state.storefront = normalizeStorefront(null); renderAll(); setStatus(""); }
    });
    renderAll();
    if (api.isSignedIn()) loadAll();
  };
})();
