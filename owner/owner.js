(() => {
  "use strict";

  const LEGACY_ACCESS_KEY_STORAGE = "grl-owner-access-key";
  const REQUEST_TIMEOUT_MS = 20000;

  const elements = {
    loginView: document.querySelector("#login-view"),
    loginForm: document.querySelector("#login-form"),
    loginError: document.querySelector("#login-error"),
    username: document.querySelector("#username"),
    password: document.querySelector("#password"),
    showPassword: document.querySelector("#show-password"),
    signIn: document.querySelector("#sign-in"),
    workspace: document.querySelector("#workspace"),
    signOut: document.querySelector("#sign-out"),
    workspaceStatus: document.querySelector("#workspace-status"),
    workspaceAlert: document.querySelector("#workspace-alert"),
    conflictPanel: document.querySelector("#conflict-panel"),
    conflictCopy: document.querySelector("#conflict-copy"),
    downloadDraft: document.querySelector("#download-draft"),
    reloadLatest: document.querySelector("#reload-latest"),
    showsTab: document.querySelector("#shows-tab"),
    venuesTab: document.querySelector("#venues-tab"),
    operationsTab: document.querySelector("#operations-tab"),
    editionTab: document.querySelector("#edition-tab"),
    showsPanel: document.querySelector("#shows-panel"),
    venuesPanel: document.querySelector("#venues-panel"),
    operationsPanel: document.querySelector("#operations-panel"),
    editionPanel: document.querySelector("#edition-panel"),
    editionForm: document.querySelector("#edition-form"),
    editionStart: document.querySelector("#edition-start"),
    editionEnd: document.querySelector("#edition-end"),
    editionLabel: document.querySelector("#edition-label"),
    editionChecked: document.querySelector("#edition-checked"),
    editionError: document.querySelector("#edition-error"),
    publish: document.querySelector("#publish"),
    changeState: document.querySelector("#change-state"),
    addShow: document.querySelector("#add-show"),
    addVenue: document.querySelector("#add-venue"),
    showSearch: document.querySelector("#show-search"),
    showDateFilter: document.querySelector("#show-date-filter"),
    showVenueFilter: document.querySelector("#show-venue-filter"),
    showSort: document.querySelector("#show-sort"),
    showFiltersClear: document.querySelector("#show-filters-clear"),
    venueSearch: document.querySelector("#venue-search"),
    venueSort: document.querySelector("#venue-sort"),
    venueFiltersClear: document.querySelector("#venue-filters-clear"),
    showsCount: document.querySelector("#shows-count"),
    venuesCount: document.querySelector("#venues-count"),
    showsList: document.querySelector("#shows-list"),
    venuesList: document.querySelector("#venues-list"),
    editorDialog: document.querySelector("#editor-dialog"),
    editorForm: document.querySelector("#editor-form"),
    editorKicker: document.querySelector("#editor-kicker"),
    editorTitle: document.querySelector("#editor-title"),
    editorShortcuts: document.querySelector("#editor-shortcuts"),
    editorFields: document.querySelector("#editor-fields"),
    editorError: document.querySelector("#editor-error"),
    editorSave: document.querySelector("#editor-save"),
    editorActionNote: document.querySelector("#editor-action-note"),
    editorCancel: document.querySelector("#editor-cancel"),
    editorClose: document.querySelector("#editor-close"),
    confirmDialog: document.querySelector("#confirm-dialog"),
    confirmTitle: document.querySelector("#confirm-title"),
    confirmMessage: document.querySelector("#confirm-message"),
    confirmCancel: document.querySelector("#confirm-cancel"),
    confirmAction: document.querySelector("#confirm-action"),
  };

  const state = {
    token: "",
    account: "",
    revision: null,
    catalog: null,
    publishedCatalog: null,
    showKey: "events",
    activeTab: "overview",
    conflict: false,
    conflictDraft: null,
    pendingReauth: null,
    editor: null,
    confirmResolve: null,
    returnFocus: null,
    busy: false,
  };

  let draftSession = null;
  let restoringDraft = false;

  function refreshDraftTools(message, conflict, retry, copies) {
    desk("draft-status").textContent = message;
    desk("draft-retry").hidden = !retry || conflict;
    desk("draft-choices").hidden = !conflict;
    desk("draft-backups").hidden = !copies.length;
    const list = desk("draft-backup-list");
    list.replaceChildren();
    for (const copy of copies) {
      const button = makeElement("button", "desk-link", "Open draft from " + new Date(copy.updatedAt).toLocaleString());
      button.type = "button";
      button.addEventListener("click", () => chooseDraft(true, copy));
      list.append(button);
    }
    if (state.catalog) {
      elements.publish.disabled = state.busy || !hasChanges() || state.conflict || conflict;
      desk("desk-review-publish").disabled = elements.publish.disabled;
    }
  }

  // Restore only after the account and the latest published catalog have loaded.
  function displayDraft(draft) {
    if (!state.publishedCatalog) return;
    restoringDraft = true;
    try {
      state.conflict = false;
      state.conflictDraft = null;
      elements.conflictPanel.hidden = true;
      elements.downloadDraft.hidden = true;
      state.catalog = clone(state.publishedCatalog);
      if (draft && isCatalog(draft.catalog)) {
        if (draft.revision === state.revision) {
          state.catalog = clone(draft.catalog);
        } else if (samePublishedContent(draft.catalog, state.publishedCatalog)) {
          draftSession.queue(null, state.publishedCatalog);
        } else {
          state.conflict = true;
          state.conflictDraft = clone(draft.catalog);
          elements.conflictPanel.hidden = false;
          elements.downloadDraft.hidden = false;
          elements.conflictCopy.textContent = "The guide was published after this draft was saved. Download your edits before reloading the latest guide.";
        }
      }
      renderEdition();
      renderCatalog();
    } finally { restoringDraft = false; }
  }

  function samePublishedContent(working, published) {
    return window.GRLDraftSync.sameCatalog({...working, revision:published.revision}, published);
  }

  function saveWorkingDraft() {
    if (!draftSession || restoringDraft || state.conflict || !state.token || elements.workspace.hidden) return;
    const catalog = clone(state.catalog);
    if (editionFormChanged()) Object.assign(catalog.edition, editionFormValues());
    const changed = !samePublishedContent(catalog, state.publishedCatalog);
    draftSession.queue(changed ? {revision:state.revision, catalog} : null, state.publishedCatalog, editionFormChanged());
  }

  async function chooseDraft(useLocal, copy) {
    if (!draftSession || state.busy) return;
    const session = draftSession;
    const ok = await confirmAction({
      title:copy ? "Open this saved draft?" : useLocal ? "Use your edits as the account draft?" : "Use the account copy?",
      message:copy || useLocal ? "The selected edits will become your working draft. The public guide stays as published." : "This replaces the edits in this tab with the latest private account draft.",
      label:copy ? "Open draft" : useLocal ? "Keep my edits" : "Use account copy",
    });
    if (!ok || session !== draftSession) return;
    setBusy(true);
    try { const selected = await session.choose(useLocal, copy); displayDraft(selected); }
    catch (_) { setWorkspaceAlert("Could not load the saved draft. Try again."); }
    finally { setBusy(false); }
  }

  class ApiError extends Error {
    constructor(status, payload) {
      super("Publishing API request failed");
      this.name = "ApiError";
      this.status = status;
      this.payload = payload;
    }
  }

  function clearLegacyAccessKey() {
    const rawFragment = window.location.hash.slice(1);
    const params = new URLSearchParams(rawFragment);
    if (params.has("key")) {
      params.delete("key");
      const remaining = params.toString();
      window.history.replaceState(
        null,
        "",
        window.location.pathname +
          window.location.search +
          (remaining ? "#" + remaining : ""),
      );
    }
    try {
      window.localStorage.removeItem(LEGACY_ACCESS_KEY_STORAGE);
    } catch (_error) {
      // Login still works if browser storage is unavailable.
    }
  }

  function clone(value) {
    if (typeof structuredClone === "function") return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function adapter() {
    const candidate = window.GRL_OWNER_API;
    if (!candidate || typeof candidate.request !== "function") {
      throw new ApiError(0, { reason: "unavailable" });
    }
    return candidate;
  }

  async function request(path, options = {}, authenticated = true) {
    const controller = new AbortController();
    const timeout = window.setTimeout(
      () => controller.abort(),
      path === "/draft" ? 8000 : REQUEST_TIMEOUT_MS,
    );
    const headers = {
      Accept: "application/json",
      ...(options.headers || {}),
    };
    if (authenticated && state.token)
      headers.Authorization = "Bearer " + state.token;
    try {
      const response = await adapter().request(path, {
        ...options,
        headers,
        signal: controller.signal,
      });
      if (
        !response ||
        typeof response.status !== "number" ||
        typeof response.text !== "function"
      )
        throw new ApiError(0, { reason: "invalid-response" });
      const text = await response.text();
      let payload = {};
      if (text) {
        try {
          payload = JSON.parse(text);
        } catch (_error) {
          payload = { text };
        }
      }
      if (!response.ok) throw new ApiError(response.status, payload);
      return payload;
    } catch (error) {
      if (error?.name === "AbortError")
        throw new ApiError(0, { reason: "timeout" });
      if (error instanceof ApiError) throw error;
      throw new ApiError(0, { reason: "network" });
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function errorMessage(error, context = "request") {
    if (error?.payload?.reason === "timeout")
      return "The request timed out. Try again.";
    if (error?.payload?.reason === "unavailable")
      return "The login service is unavailable. Try again later.";
    if (error?.status === 429)
      return "Too many attempts. Wait a moment, then try again.";
    if (error?.status === 401 || error?.status === 403) {
      return context === "login"
        ? "The username or password was not accepted."
        : "The session has ended. Log in again.";
    }
    if (error?.status === 409 || error?.status === 412)
      return "A newer catalog version is available.";
    if (error?.status === 400 || error?.status === 422)
      return "The catalog was not accepted. Review the entries and try again.";
    if (context === "login") return "Unable to log in. Try again.";
    return "The request could not be completed. Try again.";
  }

  function setLoginError(message) {
    elements.loginError.textContent = message;
    elements.loginError.hidden = !message;
    if (message) elements.loginError.focus();
  }

  function setWorkspaceAlert(message) {
    elements.workspaceAlert.textContent = message;
    elements.workspaceAlert.hidden = !message;
    if (message) elements.workspaceAlert.focus();
  }

  function setStatus(message) {
    elements.workspaceStatus.textContent = message;
  }

  function clearMessages() {
    setWorkspaceAlert("");
    setStatus("");
  }

  function setBusy(busy, label = "") {
    state.busy = busy;
    elements.signIn.disabled = busy;
    elements.signOut.disabled = busy;
    elements.publish.disabled = busy || !hasChanges() || state.conflict || Boolean(draftSession?.conflicted);
    elements.reloadLatest.disabled = busy;
    elements.workspace.querySelectorAll('.desk-tabs, [role="tabpanel"]').forEach(panel => { panel.inert = busy; });
    if (state.catalog) updatePublishingTools();
    if (label) setStatus(label);
  }

  function isCatalog(value) {
    if (!value || typeof value !== "object" || Array.isArray(value))
      return false;
    if (!Array.isArray(value.venues)) return false;
    return Array.isArray(value.events) || Array.isArray(value.shows);
  }

  function isDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }

  function isTime(value) {
    return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(value || ""));
  }

  function isHttpUrl(value) {
    try {
      return /^https?:$/.test(new URL(value).protocol);
    } catch (_error) {
      return false;
    }
  }

  function isPublicHttpUrl(value) {
    if (!isHttpUrl(value)) return false;
    const url = new URL(value);
    return !url.username && !url.password;
  }

  const bandProfileFields = [
    ["officialUrl", "Official profile link", "url", 500],
    ["bio", "Biography", "textarea", 2400],
    ["listenUrl", "Listening link", "url", 500],
    ["siteUrl", "Band website", "url", 500],
    ["photoUrl", "Photo link", "url", 500],
    ["photoAlt", "Photo description", "text", 220],
    ["photoCredit", "Photo credit", "text", 140],
  ];

  function bandProfileKey(value) {
    return typeof value === "string" ? value.trim().normalize("NFKC").replace(/\s+/g, " ").toLocaleLowerCase("en-US") : "";
  }

  function profileText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function bandProfileIssue(profile) {
    if (!profile || typeof profile !== "object" || Array.isArray(profile) ||
        !bandProfileKey(profile.artist) || profile.artist.length > 140)
      return ["artist", "Use a band name of 140 characters or fewer."];
    let fields = 0;
    for (const [key, label, type, max] of bandProfileFields) {
      const value = profile[key];
      if (value === undefined) continue;
      if (typeof value !== "string" || value.length > max)
        return [key, label + " must be " + max + " characters or fewer."];
      if (!value.trim()) continue;
      if (type === "url" && !isPublicHttpUrl(value))
        return [key, label + " must be a complete web address without login details."];
      if (key === "photoUrl" && new URL(value).protocol !== "https:")
        return [key, "Use an HTTPS photo link."];
      fields++;
    }
    if (profileText(profile.photoUrl) && !profileText(profile.photoAlt))
      return ["photoAlt", "Add a short description of the photo for people who cannot see it."];
    if (!profileText(profile.photoUrl) && (profileText(profile.photoAlt) || profileText(profile.photoCredit)))
      return ["photoUrl", "Add a photo link or clear the photo description and credit."];
    if (!fields) return ["officialUrl", "Add at least one public link, biography or photo."];
    return null;
  }

  function findBandProfile(catalog, artist) {
    const key = bandProfileKey(artist);
    if (!key || !Array.isArray(catalog?.bandProfiles)) return null;
    return catalog.bandProfiles.find(profile => bandProfileKey(profile?.artist) === key) || null;
  }

  function validateCatalog(catalog, expectedRevision) {
    const fail = (message) => {
      throw new Error(message);
    };
    if (!isCatalog(catalog)) fail("The catalog structure is incomplete.");
    if (catalog.schemaVersion !== 1)
      fail("The catalog schema version is not supported.");
    if (
      !Number.isInteger(catalog.revision) ||
      catalog.revision < 0 ||
      catalog.revision !== expectedRevision
    )
      fail("The catalog revision is out of sync. Reload the latest catalog.");
    if (
      !catalog.edition ||
      !isDate(catalog.edition.startDate) ||
      !isDate(catalog.edition.endDate) ||
      catalog.edition.endDate < catalog.edition.startDate ||
      !String(catalog.edition.label || "").trim() ||
      !isDate(catalog.edition.sourceCheckedDate)
    )
      fail("The catalog edition information is incomplete.");

    const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      venueIds = new Set(),
      showIds = new Set();
    for (const venue of catalog.venues) {
      if (!idPattern.test(String(venue.id || "")) || venueIds.has(venue.id))
        fail("Every venue needs a unique lowercase kebab-case ID.");
      venueIds.add(venue.id);
      if (
        !String(venue.name || "").trim() ||
        !String(venue.address || "").trim() ||
        !String(venue.description || "").trim()
      )
        fail("Complete the name, address and description for every venue.");
      if (!isHttpUrl(venue.url))
        fail(
          "Every venue website must be a complete http:// or https:// address.",
        );
      if (
        !Array.isArray(venue.features) ||
        venue.features.some((feature) => typeof feature !== "string")
      )
        fail("Every venue features field must be a list of text values.");
    }

    const catalogShows = Array.isArray(catalog.shows)
      ? catalog.shows
      : catalog.events;
    for (const show of catalogShows) {
      if (!idPattern.test(String(show.id || "")) || showIds.has(show.id))
        fail("Every show needs a unique lowercase kebab-case ID.");
      showIds.add(show.id);
      if (
        !String(show.title || "").trim() ||
        !String(show.artist || "").trim() ||
        !String(show.genres || "").trim() ||
        !String(show.cover || "").trim()
      )
        fail(
          "Complete the title, artist, genre and cover fields for every show.",
        );
      if (!venueIds.has(show.venueId))
        fail("Every show must use a venue that is still in the catalog.");
      if (!isDate(show.date) || !isTime(show.time))
        fail("Every show needs a valid date and start time.");
      if (show.endTime && !isTime(show.endTime))
        fail("A show has an invalid end time.");
      if (show.verifiedAt && !isDate(show.verifiedAt))
        fail("A show has an invalid checked date.");
      if (!Array.isArray(show.sources) || !show.sources.length)
        fail("Every show needs at least one source.");
      if (show.status !== undefined && show.status !== "cancelled")
        fail("A show has an unsupported status.");
      for (const source of show.sources) {
        if (
          !source ||
          typeof source !== "object" ||
          Array.isArray(source) ||
          !String(source.label || "").trim() ||
          !isHttpUrl(source.url)
        )
          fail("Every show source needs a label and a complete web address.");
      }
    }
    if (catalog.bandProfiles !== undefined) {
      if (!Array.isArray(catalog.bandProfiles)) fail("Band profiles must be a list.");
      const keys = new Set();
      for (const profile of catalog.bandProfiles) {
        const issue = bandProfileIssue(profile);
        if (issue) fail("Band profile for " + (profileText(profile?.artist) || "unnamed band") + ": " + issue[1]);
        const key = bandProfileKey(profile.artist);
        if (keys.has(key)) fail("Use one band profile for " + profile.artist + ".");
        keys.add(key);
      }
    }
  }

  function useCatalog(payload) {
    if (!payload || !isCatalog(payload.catalog))
      throw new ApiError(0, { reason: "invalid-catalog" });
    if (!Object.hasOwn(payload, "revision"))
      throw new ApiError(0, { reason: "invalid-revision" });
    state.showKey = Array.isArray(payload.catalog.events) ? "events" : "shows";
    state.revision = payload.revision;
    state.catalog = clone(payload.catalog);
    state.publishedCatalog = clone(payload.catalog);
    state.conflict = false;
    state.conflictDraft = null;
    elements.conflictPanel.hidden = true;
    elements.downloadDraft.hidden = true;
    elements.conflictCopy.textContent =
      "This copy was not published. Reload the latest catalog before publishing again.";
    renderEdition();
    renderCatalog();
  }

  function shows() {
    return state.catalog?.[state.showKey] || [];
  }

  function venues() {
    return state.catalog?.venues || [];
  }

  function isDirty() {
    if (!state.catalog || !state.publishedCatalog) return false;
    return (
      JSON.stringify(state.catalog) !== JSON.stringify(state.publishedCatalog)
    );
  }

  function editionFormValues() {
    return {
      startDate: elements.editionStart.value,
      endDate: elements.editionEnd.value,
      label: elements.editionLabel.value.trim(),
      sourceCheckedDate: elements.editionChecked.value,
    };
  }

  function editionFormChanged() {
    if (!state.catalog?.edition || elements.workspace.hidden) return false;
    const values = editionFormValues();
    return ["startDate", "endDate", "label", "sourceCheckedDate"].some(
      (key) => values[key] !== String(state.catalog.edition[key] || ""),
    );
  }

  function hasChanges() {
    return isDirty() || editionFormChanged();
  }

  function renderEdition() {
    const edition = state.catalog?.edition || {};
    elements.editionStart.value = edition.startDate || "";
    elements.editionEnd.value = edition.endDate || "";
    elements.editionLabel.value = edition.label || "";
    elements.editionChecked.value = edition.sourceCheckedDate || "";
    elements.editionError.textContent = "";
    elements.editionError.hidden = true;
  }

  function setEditionError(message, target = null) {
    elements.editionError.textContent = message;
    elements.editionError.hidden = !message;
    if (!message) return;
    target?.setAttribute("aria-invalid", "true");
    window.requestAnimationFrame(() => (target || elements.editionError).focus());
  }

  function applyEdition(event, quiet = false) {
    event?.preventDefault();
    setEditionError("");
    let firstInvalid = null;
    for (const field of elements.editionForm.querySelectorAll("[required]")) {
      field.setCustomValidity("");
      field.removeAttribute("aria-invalid");
      if (!String(field.value).trim()) {
        field.setCustomValidity("Please complete this field.");
        firstInvalid ||= field;
      }
    }
    firstInvalid ||= [...elements.editionForm.elements].find(
      (field) => typeof field.checkValidity === "function" && !field.checkValidity(),
    );
    if (firstInvalid) {
      const label = firstInvalid.closest("label")?.querySelector("span")?.textContent || "field";
      setEditionError(
        firstInvalid.validity.valueMissing
          ? "Complete the required field: " + label + "."
          : label + ": " + (firstInvalid.validationMessage || "Enter a valid value."),
        firstInvalid,
      );
      firstInvalid.reportValidity();
      return false;
    }
    const values = editionFormValues();
    if (
      !isDate(values.startDate) ||
      !isDate(values.endDate) ||
      !isDate(values.sourceCheckedDate)
    ) {
      const target = !isDate(values.startDate)
        ? elements.editionStart
        : !isDate(values.endDate)
          ? elements.editionEnd
          : elements.editionChecked;
      setEditionError("Enter valid edition dates.", target);
      return false;
    }
    if (values.endDate < values.startDate) {
      elements.editionEnd.setCustomValidity(
        "End date must be on or after the start date.",
      );
      setEditionError("End date must be on or after the start date.", elements.editionEnd);
      elements.editionEnd.reportValidity();
      return false;
    }
    if (!editionFormChanged()) {
      updateChangeState();
      if (!quiet) setStatus("No edition changes to save.");
      return true;
    }
    state.catalog.edition = { ...state.catalog.edition, ...values };
    updateChangeState();
    renderOverview();
    if (!quiet) setStatus("Edition saved. Publish changes when ready.");
    return true;
  }

  function updateChangeState() {
    saveWorkingDraft();
    const dirty = hasChanges();
    const dockChanged = elements.workspace.classList.contains("has-unpublished") !== dirty;
    elements.workspace.classList.toggle("has-unpublished", dirty);
    if (dockChanged) requestAnimationFrame(revealEditingField);
    elements.changeState.textContent = dirty
      ? "Unpublished changes"
      : "Up to date";
    elements.changeState.classList.toggle("unsaved", dirty);
    elements.publish.disabled = state.busy || !dirty || state.conflict || Boolean(draftSession?.conflicted);
    updatePublishingTools();
  }

  function showWorkspace() {
    elements.loginView.hidden = true;
    elements.workspace.hidden = false;
    document.title = "Content manager | Grapevine Rocks Live";
    window.dispatchEvent(new CustomEvent("grl-owner-session", { detail: { signedIn: true } }));
  }

  function showLogin(message = "", { preserveDraft = false } = {}) {
    if (preserveDraft && state.catalog && state.publishedCatalog) {
      state.pendingReauth = {
        account: state.account,
        revision: state.revision,
        catalog: clone(state.catalog),
        publishedCatalog: clone(state.publishedCatalog),
        showKey: state.showKey,
        activeTab: state.activeTab,
        editionDraft: editionFormChanged() ? editionFormValues() : null,
      };
    } else if (!preserveDraft) {
      state.pendingReauth = null;
    }
    draftSession?.close();
    draftSession = null;
    state.account = "";
    refreshDraftTools("", false, false, []);
    state.token = "";
    state.catalog = null;
    state.publishedCatalog = null;
    state.revision = null;
    state.conflict = false;
    state.conflictDraft = null;
    elements.workspace.hidden = true;
    elements.showsList.replaceChildren();
    elements.venuesList.replaceChildren();
    desk("desk-agenda-list").replaceChildren();
    desk("desk-change-list").replaceChildren();
    renderEdition();
    elements.conflictPanel.hidden = true;
    elements.downloadDraft.hidden = true;
    elements.loginView.hidden = false;
    elements.password.value = "";
    elements.password.type = "password";
    if (elements.showPassword) elements.showPassword.checked = false;
    setLoginError(message);
    document.title = "Log in | Grapevine Rocks Live";
    window.dispatchEvent(new CustomEvent("grl-owner-session", { detail: { signedIn: false } }));
    elements.username.focus();
  }

  async function loadCatalog() {
    const payload = await request("/catalog", { method: "GET" });
    useCatalog(payload);
  }

  function restoreAfterReauthentication(payload) {
    const pending = state.pendingReauth;
    if (!pending) {
      selectTab(window.location.hash === "#show-inbox" ? "scout" : "overview");
      desk("desk-agenda-date").replaceChildren();
      useCatalog(payload);
      return "loaded";
    }
    if (
      !payload ||
      !isCatalog(payload.catalog) ||
      !Object.hasOwn(payload, "revision")
    )
      throw new ApiError(0, { reason: "invalid-catalog" });
    const draft = clone(pending.catalog);
    if (pending.editionDraft)
      draft.edition = { ...draft.edition, ...pending.editionDraft };
    if (payload.revision === pending.revision) {
      draft.revision = payload.revision;
      state.revision = payload.revision;
      state.catalog = draft;
      state.publishedCatalog = clone(payload.catalog);
      state.showKey = pending.showKey;
      state.conflict = false;
      state.conflictDraft = null;
      state.pendingReauth = null;
      elements.conflictPanel.hidden = true;
      elements.downloadDraft.hidden = true;
      renderEdition();
      renderCatalog();
      selectTab(pending.activeTab);
      return "restored";
    }
    useCatalog(payload);
    state.conflict = true;
    state.conflictDraft = draft;
    state.pendingReauth = null;
    elements.conflictPanel.hidden = false;
    elements.downloadDraft.hidden = false;
    elements.conflictCopy.textContent =
      "The catalog changed while your session was inactive. The latest catalog is loaded; download your unpublished copy before reconciling the changes.";
    updateChangeState();
    return "conflict";
  }

  async function signIn(event) {
    event.preventDefault();
    if (state.busy) return;
    setLoginError("");
    if (!elements.loginForm.reportValidity()) return;
    const account = elements.username.value.trim();
    setBusy(true);
    elements.signIn.textContent = "Logging in…";
    try {
      const payload = await request(
        "/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: account,
            password: elements.password.value,
          }),
        },
        false,
      );
      if (!payload || typeof payload.token !== "string" || !payload.token)
        throw new ApiError(0, { reason: "invalid-token" });
      state.token = payload.token;
      const catalogPayload = await request("/catalog", { method: "GET" });
      if (state.pendingReauth?.account !== account) state.pendingReauth = null;
      state.account = account;
      const outcome = restoreAfterReauthentication(catalogPayload);
      draftSession = window.GRLDraftSync.open(account, request, refreshDraftTools, displayDraft);
      const saved = await draftSession.start();
      if (saved || outcome === "loaded") displayDraft(saved);
      elements.password.value = "";
      elements.password.type = "password";
      if (elements.showPassword) elements.showPassword.checked = false;
      setLoginError("");
      showWorkspace();
      if (outcome === "restored")
        setStatus("Session restored. Unpublished changes are ready.");
      else if (saved && !state.conflict)
        setStatus("Your unpublished draft is ready.");
      else if (outcome === "conflict")
        setWorkspaceAlert(
          "The catalog changed while your session was inactive. Your unpublished copy has not been overwritten.",
        );
    } catch (error) {
      state.token = "";
      draftSession?.close();
      draftSession = null;
      setLoginError(errorMessage(error, "login"));
    } finally {
      setBusy(false);
      elements.signIn.textContent = "Log in";
      if (!elements.workspace.hidden && elements.workspaceAlert.hidden) {
        elements.workspace.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
      }
    }
  }

  function makeElement(tag, className = "", text = "") {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function formatDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return value || "";
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(value + "T12:00:00"));
  }

  function formatTime(value) {
    if (!/^\d{2}:\d{2}$/.test(String(value || ""))) return value || "";
    const [hours, minutes] = value.split(":").map(Number);
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(2000, 0, 1, hours, minutes));
  }

  function venueName(id) {
    return venues().find((venue) => venue.id === id)?.name || "Unknown venue";
  }

  function actionButton(label, action, id, danger = false) {
    const button = makeElement(
      "button",
      "text-button" + (danger ? " danger" : ""),
      label,
    );
    button.type = "button";
    button.dataset.action = action;
    button.dataset.id = id;
    return button;
  }

  function publishedRecord(type, id) {
    const collection =
      type === "show"
        ? state.publishedCatalog?.events || state.publishedCatalog?.shows || []
        : state.publishedCatalog?.venues || [];
    return collection.find((record) => record.id === id) || null;
  }

  function recordState(type, record) {
    const published = publishedRecord(type, record.id);
    if (!published) return { label: "New", className: "new" };
    if (JSON.stringify(record) !== JSON.stringify(published))
      return { label: "Edited", className: "edited" };
    return { label: "Published", className: "published" };
  }

  function recordStatus(type, record) {
    const status = recordState(type, record);
    return makeElement(
      "span",
      "record-status record-status--" + status.className,
      status.label,
    );
  }

  function publicRecordLink(type, id, label, recordLabel) {
    const link = makeElement("a", "library-action", label);
    link.href = "../#" + type + "/" + encodeURIComponent(id);
    link.target = "_blank";
    link.rel = "noopener";
    link.setAttribute("aria-label", label + " for " + recordLabel);
    return link;
  }

  function libraryAction(label, action, id, recordLabel, danger = false) {
    const button = actionButton(label, action, id, danger);
    button.className =
      "library-action" + (danger ? " library-action--danger" : "");
    button.setAttribute("aria-label", label + " " + recordLabel);
    return button;
  }

  function localPhotoSource(value) {
    const src = String(value || "").trim();
    if (src.startsWith("assets/")) return "../" + src;
    if (src.startsWith("../assets/") || src.startsWith("/")) return src;
    if (/^https:\/\//i.test(src)) return src;
    return "";
  }

  function libraryMedia(type, record) {
    const media = makeElement("div", "library-card-media");
    const fallback = () => {
      const label = String(
        type === "show" ? record.artist || record.title : record.name,
      ).trim();
      const mark = makeElement(
        "span",
        "library-card-monogram",
        (label.match(/[\p{L}\p{N}]/u)?.[0] || "G").toLocaleUpperCase(),
      );
      mark.setAttribute("aria-hidden", "true");
      media.replaceChildren(mark);
      media.classList.add("library-card-media--fallback");
    };
    const photo =
      typeof lookupPortalPhoto === "function"
        ? lookupPortalPhoto(type, record)
        : null;
    const src = localPhotoSource(photo?.thumb || photo?.src);
    if (!src) {
      fallback();
      return media;
    }
    const image = document.createElement("img");
    const hasSmallerFile = photo.thumbWidth > 0 && photo.thumbWidth < photo.width;
    if (hasSmallerFile) {
      image.sizes = "auto, (max-width: 660px) 94vw, 18rem";
      image.srcset = src + " " + photo.thumbWidth + "w, " + photo.src + " " + photo.width + "w";
    }
    image.src = hasSmallerFile ? src : localPhotoSource(photo.src);
    image.alt = String(photo.alt || "");
    image.dataset.photoGrade = photo.grade || "daylight";
    image.loading = "lazy";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    if (photo.width && photo.height) {
      image.width = photo.width;
      image.height = photo.height;
    }
    image.addEventListener("error", fallback, { once: true });
    media.append(image);
    return media;
  }

  function reconcileFilterOptions(select, entries, firstLabel) {
    const selected = select.value;
    const options = [new Option(firstLabel, "")];
    for (const [value, label] of entries) options.push(new Option(label, value));
    select.replaceChildren(...options);
    select.value = entries.some(([value]) => value === selected) ? selected : "";
  }

  function syncShowFilters() {
    const dates = [...new Set(shows().map((show) => show.date).filter(isDate))]
      .sort()
      .map((date) => [date, formatDate(date)]);
    const places = [...venues()]
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")))
      .map((venue) => [venue.id, venue.name || "Unnamed venue"]);
    reconcileFilterOptions(elements.showDateFilter, [
      ["today", "Today"], ["week", "Next 7 days"], ["cancelled", "Cancelled · all dates"], ...dates,
    ], "All dates");
    reconcileFilterOptions(elements.showVenueFilter, places, "All venues");
  }

  function showSortValue(show, mode) {
    if (mode === "artist")
      return [show.artist || show.title || "", show.date || "", show.time || ""];
    if (mode === "venue")
      return [venueName(show.venueId), show.date || "", show.time || ""];
    return [show.date || "", show.time || "", show.title || ""];
  }

  function compareShowRecords(a, b, mode, today) {
    if (mode === "upcoming") {
      const pastA = a.date < today;
      const pastB = b.date < today;
      if (pastA !== pastB) return pastA ? 1 : -1;
      if (pastA && a.date !== b.date) return b.date.localeCompare(a.date);
    }
    const comparison = showSortValue(a, mode)
      .join("|")
      .localeCompare(showSortValue(b, mode).join("|"));
    return mode === "latest" ? -comparison : comparison;
  }

  function showTimeLabel(show) {
    const start = formatTime(show.time);
    const end = formatTime(show.endTime);
    return end ? start + "–" + end : start;
  }

  function appendShowCard(show) {
    const label = show.title || "Untitled show";
    const card = makeElement("article", "library-card library-card--show");
    card.dataset.recordId = show.id;
    const media = libraryMedia("show", show);
    const body = makeElement("div", "library-card-body");
    const headingId = "show-card-" + show.id;
    const top = makeElement("div", "library-card-topline");
    const date = makeElement("time", "library-date", formatDate(show.date));
    date.dateTime = show.date || "";
    top.append(date, recordStatus("show", show));
    const heading = makeElement("h3", "", label);
    heading.id = headingId;
    card.setAttribute("aria-labelledby", headingId);
    body.append(top, heading);
    if (show.artist && show.artist !== show.title)
      body.append(makeElement("p", "library-card-byline", show.artist));
    if (show.status === "cancelled")
      body.append(makeElement("p", "owner-listing-label owner-listing-label--cancelled", "Cancelled"));
    const details = makeElement("div", "library-card-details");
    details.append(
      makeElement("span", "", showTimeLabel(show) || "Time not set"),
      makeElement("span", "", venueName(show.venueId)),
    );
    body.append(details);
    const facts = makeElement("div", "library-card-facts");
    if (show.genres) facts.append(makeElement("span", "", show.genres));
    if (show.sourceStatus)
      facts.append(makeElement("span", "", show.sourceStatus));
    const sourceCount = Array.isArray(show.sources) ? show.sources.length : 0;
    facts.append(
      makeElement(
        "span",
        "",
        sourceCount + (sourceCount === 1 ? " source" : " sources"),
      ),
    );
    body.append(facts);
    const actions = makeElement("div", "library-card-actions");
    actions.append(
      libraryAction("Edit", "edit-show", show.id, label),
      libraryAction("Duplicate", "duplicate-show", show.id, label),
    );
    if (publishedRecord("show", show.id)) {
      actions.append(publicRecordLink("show", show.id, "View live", label));
      actions.append(
        show.status === "cancelled"
          ? libraryAction("Restore show", "restore-show", show.id, label)
          : libraryAction("Mark cancelled", "cancel-show", show.id, label, true),
      );
      actions.append(
        libraryAction("Remove from guide", "remove-show", show.id, label, true),
      );
    } else {
      actions.append(libraryAction("Remove draft", "remove-show", show.id, label, true));
    }
    card.append(media, body, actions);
    elements.showsList.append(card);
  }

  const showOptions = desk("show-options");
  showOptions.addEventListener("click", () => {
    showOptions.setAttribute("aria-expanded", String(showOptions.getAttribute("aria-expanded") !== "true"));
  });

  function renderShows() {
    const query = elements.showSearch.value.trim().toLocaleLowerCase();
    const date = elements.showDateFilter.value;
    const venueId = elements.showVenueFilter.value;
    const mode = elements.showSort.value;
    const today = localDate();
    const nextWeek = new Date(today + "T00:00:00Z");
    nextWeek.setUTCDate(nextWeek.getUTCDate() + 7);
    const cutoff = nextWeek.toISOString().slice(0, 10);
    for (const control of elements.showsPanel.querySelectorAll("[data-show-range]")) {
      control.setAttribute("aria-pressed", String(date === control.dataset.showRange));
    }
    const matchesDate = show => {
      if (date === "today") return show.date === today;
      if (date === "week") return show.date >= today && show.date < cutoff;
      if (date === "cancelled") return show.status === "cancelled";
      return !date || show.date === date;
    };
    const sorted = [...shows()].sort((a, b) => compareShowRecords(a, b, mode, today));
    const filtered = sorted.filter(
      (show) =>
        matchesDate(show) &&
        (!venueId || show.venueId === venueId) &&
        [
          show.title,
          show.artist,
          show.date,
          show.time,
          show.genres,
          venueName(show.venueId),
        ]
          .join(" ")
          .toLocaleLowerCase()
          .includes(query),
    );
    const filtering = Boolean(query || date || venueId);
    const hasExtraFilters = venueId || mode !== "upcoming" || isDate(date);
    showOptions.textContent = hasExtraFilters ? "Filters •" : "Filters";
    if (hasExtraFilters && document.activeElement !== showOptions) showOptions.setAttribute("aria-expanded", "true");
    elements.showsCount.textContent = filtering
      ? "Showing " + filtered.length + " of " + sorted.length + " shows"
      : sorted.length + (sorted.length === 1 ? " show" : " shows") + " in the guide";
    elements.showFiltersClear.hidden = !(
      filtering || elements.showSort.value !== "upcoming"
    );
    elements.showsList.replaceChildren();
    if (!filtered.length) {
      const empty = makeElement("div", "library-empty");
      empty.append(
        makeElement("h3", "", filtering ? "No matching shows" : "No shows yet"),
        makeElement(
          "p",
          "",
          filtering
            ? "Try another search or clear the filters."
            : "Add the first show to start this edition.",
        ),
      );
      if (filtering)
        empty.append(
          libraryAction("Clear filters", "clear-show-filters", "", "shows"),
        );
      elements.showsList.append(empty);
      return;
    }
    for (const show of filtered) appendShowCard(show);
  }

  function venueShowCount(venueId) {
    return shows().filter((show) => show.venueId === venueId).length;
  }

  function appendVenueCard(venue) {
    const label = venue.name || "Unnamed venue";
    const count = venueShowCount(venue.id);
    const card = makeElement("article", "library-card library-card--venue");
    card.dataset.recordId = venue.id;
    const media = libraryMedia("venue", venue);
    const body = makeElement("div", "library-card-body");
    const headingId = "venue-card-" + venue.id;
    const top = makeElement("div", "library-card-topline");
    top.append(
      makeElement(
        "span",
        "library-card-count",
        count + (count === 1 ? " scheduled show" : " scheduled shows"),
      ),
      recordStatus("venue", venue),
    );
    const heading = makeElement("h3", "", label);
    heading.id = headingId;
    card.setAttribute("aria-labelledby", headingId);
    body.append(top, heading);
    if (venue.partner === true)
      body.append(makeElement("p", "owner-listing-label", "Venue partner"));
    if (venue.address)
      body.append(makeElement("p", "library-card-address", venue.address));
    if (venue.description)
      body.append(makeElement("p", "library-card-summary", venue.description));
    if (Array.isArray(venue.features) && venue.features.length) {
      const features = makeElement("ul", "library-feature-list");
      for (const feature of venue.features.slice(0, 4))
        features.append(makeElement("li", "", feature));
      body.append(features);
    }
    const actions = makeElement("div", "library-card-actions");
    actions.append(libraryAction("Edit", "edit-venue", venue.id, label));
    if (publishedRecord("venue", venue.id))
      actions.append(publicRecordLink("venue", venue.id, "View live", label));
    if (count)
      actions.append(
        libraryAction("View shows", "filter-shows", venue.id, label),
      );
    if (isHttpUrl(venue.url)) {
      const website = makeElement("a", "library-action", "Website");
      website.href = venue.url;
      website.target = "_blank";
      website.rel = "noopener noreferrer";
      website.setAttribute("aria-label", "Open website for " + label);
      actions.append(website);
    }
    actions.append(
      libraryAction("Remove", "remove-venue", venue.id, label, true),
    );
    card.append(media, body, actions);
    elements.venuesList.append(card);
  }

  function renderVenues() {
    const query = elements.venueSearch.value.trim().toLocaleLowerCase();
    const mode = elements.venueSort.value;
    const sorted = [...venues()].sort((a, b) => {
      if (mode === "shows") {
        const difference = venueShowCount(b.id) - venueShowCount(a.id);
        if (difference) return difference;
      }
      const first = mode === "address" ? a.address : a.name;
      const second = mode === "address" ? b.address : b.name;
      return String(first || "").localeCompare(String(second || ""));
    });
    const filtered = sorted.filter((venue) =>
      [venue.name, venue.address, ...(venue.features || [])]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query),
    );
    elements.venuesCount.textContent = query
      ? "Showing " + filtered.length + " of " + sorted.length + " venues"
      : sorted.length + (sorted.length === 1 ? " venue" : " venues") + " in the guide";
    elements.venueFiltersClear.hidden = !(
      query || elements.venueSort.value !== "name"
    );
    elements.venuesList.replaceChildren();
    if (!filtered.length) {
      const empty = makeElement("div", "library-empty");
      empty.append(
        makeElement("h3", "", query ? "No matching venues" : "No venues yet"),
        makeElement(
          "p",
          "",
          query
            ? "Try another search or clear it."
            : "Add a venue before adding its first show.",
        ),
      );
      if (query)
        empty.append(
          libraryAction("Clear search", "clear-venue-filters", "", "venues"),
        );
      elements.venuesList.append(empty);
      return;
    }
    for (const venue of filtered) appendVenueCard(venue);
  }

  function renderCatalog() {
    syncShowFilters();
    renderShows();
    renderVenues();
    renderOverview();
    updateChangeState();
    window.dispatchEvent(new CustomEvent("grl-owner-catalog", {
      detail: { revision: state.revision, changed: hasChanges() },
    }));
  }

  function lookupPortalPhoto(type, record) {
    if (!record) return null;
    const custom = record.photo;
    if (custom && /^https:\/\//i.test(custom.src) && isHttpUrl(custom.src) && custom.alt && custom.credit && isHttpUrl(custom.source)) {
      return { ...custom, thumb: custom.src };
    }
    const collection = window.GRLPhotos?.[type === "show" ? "artists" : "venues"];
    const key = type === "show" ? record.artist : record.id;
    if (!collection || !Object.hasOwn(collection, key)) return null;
    const photo = collection[key];
    return { ...photo, src: "../" + photo.src, thumb: "../" + (photo.thumb || photo.src) };
  }

  function desk(id) {
    return document.getElementById(id);
  }

  const changeLabels = {
    venueId: "venue", startDate: "start date", endDate: "end date", sourceCheckedDate: "source check date",
    verifiedAt: "verification date", time: "start time", endTime: "end time", sourceStatus: "source status",
    genres: "genre", features: "features", photo: "photo", url: "website", sources: "sources",
    status: "show status", partner: "venue partner", artistBio: "artist bio", listenUrl: "listen link",
    officialUrl: "official profile link", siteUrl: "band website", photoUrl: "photo link",
    photoAlt: "photo description", photoCredit: "photo credit",
  };

  function changedFields(oldRecord, record) {
    const keys = new Set([...Object.keys(oldRecord), ...Object.keys(record)]);
    return [...keys].filter(key => JSON.stringify(oldRecord[key]) !== JSON.stringify(record[key]))
      .map(key => changeLabels[key] || key.replace(/([A-Z])/g, " $1").toLowerCase());
  }

  function catalogChanges() {
    if (!state.catalog || !state.publishedCatalog) return [];
    const changes = [];
    for (const [group, noun] of [[state.showKey, "Show"], ["venues", "Venue"]]) {
      const previous = new Map(state.publishedCatalog[group].map(record => [record.id, record]));
      for (const record of state.catalog[group]) {
        const oldRecord = previous.get(record.id);
        const name = record.title || record.name || record.id;
        const fields = oldRecord ? changedFields(oldRecord, record) : [];
        if (!oldRecord || fields.length) changes.push({ name, action: oldRecord ? "Edited" : "Added", detail: [noun, ...fields].join(" · ") });
        previous.delete(record.id);
      }
      for (const record of previous.values()) {
        changes.push({ name: record.title || record.name || record.id, action: "Removed", detail: noun });
      }
    }
    const previousBands = new Map((state.publishedCatalog.bandProfiles || []).map(profile => [bandProfileKey(profile.artist), profile]));
    for (const profile of state.catalog.bandProfiles || []) {
      const key = bandProfileKey(profile.artist);
      const published = previousBands.get(key);
      const fields = published ? changedFields(published, profile) : [];
      if (!published || fields.length) changes.push({ name: profile.artist, action: published ? "Edited" : "Added", detail: ["Band profile", ...fields].join(" · ") });
      previousBands.delete(key);
    }
    for (const profile of previousBands.values()) changes.push({ name: profile.artist, action: "Removed", detail: "Band profile" });
    const edition = editionFormChanged() ? { ...state.catalog.edition, ...editionFormValues() } : state.catalog.edition;
    const fields = changedFields(state.publishedCatalog.edition, edition);
    if (fields.length) changes.push({ name: "Guide edition", action: "Edited", detail: fields.join(" · ") });
    return changes;
  }

  function updatePublishingTools() {
    if (!state.catalog) return;
    const changes = catalogChanges();
    desk("desk-review-status").textContent = state.conflict ? "A newer revision is available. Resolve the changes before publishing." : changes.length
      ? changes.length + (changes.length === 1 ? " change ready to review." : " changes ready to review.")
      : "Published revision " + state.revision + ". All changes are live.";
    desk("desk-review-changes").disabled = !changes.length || state.busy;
    desk("desk-discard").disabled = !changes.length || state.busy || state.conflict;
    desk("desk-review-publish").disabled = !changes.length || state.busy || state.conflict || Boolean(draftSession?.conflicted);
    const listing = desk("desk-change-list");
    listing.replaceChildren();
    for (const item of changes) {
      const row = makeElement("li");
      row.append(makeElement("strong", "", item.name), makeElement("span", "", item.action + " · " + item.detail));
      listing.append(row);
    }
  }

  function renderDeskAgenda() {
    const date = desk("desk-agenda-date").value;
    const list = desk("desk-agenda-list");
    list.replaceChildren();
    const records = shows().filter(show => show.date === date).sort((a, b) =>
      (a.time || "99").localeCompare(b.time || "99") || a.title.localeCompare(b.title));
    for (const record of records) {
      const row = makeElement("li");
      const time = makeElement("span", "desk-show-time", formatTime(record.time) || "Time TBA");
      const content = makeElement("div", "desk-show-name");
      content.append(makeElement("strong", "", record.title), makeElement("span", "", venueName(record.venueId)));
      if (record.status === "cancelled")
        content.append(makeElement("span", "owner-listing-label owner-listing-label--cancelled", "Cancelled"));
      const actions = makeElement("div", "desk-agenda-actions");
      const edit = makeElement("button", "desk-link", "Edit");
      edit.type = "button";
      edit.dataset.deskEdit = record.id;
      edit.setAttribute("aria-label", "Edit " + record.title);
      actions.append(edit);
      if (publishedRecord("show", record.id)) {
        const cancellation = makeElement(
          "button",
          "desk-link desk-cancellation-link",
          record.status === "cancelled" ? "Restore" : "Cancel",
        );
        cancellation.type = "button";
        if (record.status === "cancelled") cancellation.dataset.deskRestore = record.id;
        else cancellation.dataset.deskCancel = record.id;
        cancellation.setAttribute(
          "aria-label",
          (record.status === "cancelled" ? "Restore " : "Cancel ") + record.title,
        );
        actions.append(cancellation);
      }
      row.append(time, content, actions);
      list.append(row);
    }
    if (!records.length) list.append(makeElement("li", "desk-no-shows", "No shows scheduled."));
  }

  function renderOverview() {
    if (!state.catalog) return;
    desk("desk-edition").textContent = state.catalog.edition.label || "Guide edition";
    desk("desk-shows").textContent = shows().length;
    desk("desk-venues").textContent = venues().length;
    desk("desk-shows-label").textContent = shows().length === 1 ? "Show" : "Shows";
    desk("desk-venues-label").textContent = venues().length === 1 ? "Venue" : "Venues";
    const dates = [...new Set(shows().map(record => record.date))].sort();
    const picker = desk("desk-agenda-date");
    const preferred = picker.value;
    const today = localDate();
    picker.replaceChildren();
    for (const date of dates) picker.add(new Option(formatDate(date), date));
    if (dates.length) picker.value = dates.includes(preferred) ? preferred : dates.find(date => date >= today) || dates[dates.length - 1];
    picker.parentElement.hidden = !dates.length;
    renderDeskAgenda();
  }

  async function discardCatalogDraft() {
    if (!hasChanges() || state.busy || state.conflict) return;
    if (!(await confirmAction({title: "Discard unpublished changes?", message: "This clears your saved working draft. Published listings stay as they are.", label: "Discard changes"}))) return;
    state.catalog = clone(state.publishedCatalog);
    renderEdition();
    renderCatalog();
    setStatus("Unpublished changes discarded.");
    desk("desk-export").focus();
  }

  // The mast and tabs wrap at different zoom levels. Reserve the actual visible height.
  const mast = document.querySelector(".desk-mast");
  const tabList = document.querySelector(".desk-tabs");
  const publishBar = document.querySelector(".publish-controls");
  function revealEditingField() {
    const field = document.activeElement;
    if (!field?.matches("input, textarea, select") || !elements.workspace.contains(field) ||
        field.closest("dialog") || !field.getClientRects().length) return;
    const visibleTop = Math.max(0, tabList.getBoundingClientRect().bottom);
    const fixed = getComputedStyle(publishBar).position === "fixed";
    const visibleBottom = Math.min(window.innerHeight, fixed ? publishBar.getBoundingClientRect().top : Infinity);
    const rect = field.getBoundingClientRect();
    if (visibleBottom - visibleTop < rect.height + 20) return;
    if (rect.bottom > visibleBottom - 12 || rect.top < visibleTop + 12) {
      window.scrollBy(0, (rect.top + rect.bottom - visibleTop - visibleBottom) / 2);
    }
  }
  elements.workspace.addEventListener("focusin", () => requestAnimationFrame(revealEditingField));
  if (window.ResizeObserver && mast && tabList && publishBar) {
    const watchChrome = new ResizeObserver(() => {
      const mastHeight = mast.offsetHeight;
      const root = document.documentElement.style;
      root.setProperty("--desk-mast-height", mastHeight + "px");
      root.setProperty("--desk-head-height", (mastHeight + tabList.offsetHeight + 8) + "px");
      root.setProperty("--desk-dock-height", (publishBar.offsetHeight + 30) + "px");
      requestAnimationFrame(revealEditingField);
    });
    [mast, tabList, publishBar].forEach(el => watchChrome.observe(el));
  }

  function selectTab(tab, focus = false) {
    state.activeTab = tab;
    const items = [
      ["overview", desk("overview-tab"), desk("overview-panel")],
      ["scout", desk("scout-tab"), desk("scout-panel")],
      ["shows", elements.showsTab, elements.showsPanel],
      ["venues", elements.venuesTab, elements.venuesPanel],
      ["operations", elements.operationsTab, elements.operationsPanel],
      ["edition", elements.editionTab, elements.editionPanel],
    ];
    for (const [name, button, panel] of items) {
      const selected = name === tab;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    }
    const current = items.find(([name]) => name === tab);
    if (!current || elements.workspace.hidden) return;
    if (focus) current[1].focus({ preventScroll: true });
    if (current[2].getBoundingClientRect().top < tabList.getBoundingClientRect().bottom ||
        (tab === "scout" && window.innerWidth <= 700)) {
      current[2].scrollIntoView({ block: "start" });
    }
  }

  function localDate() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const value = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );
    return value.year + "-" + value.month + "-" + value.day;
  }

  function uniqueId(prefix) {
    const used = new Set([
      ...shows().map((item) => item.id),
      ...venues().map((item) => item.id),
    ]);
    let id = "";
    do {
      const random =
        typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : Date.now().toString(36) + Math.random().toString(36).slice(2);
      id = prefix + "-" + random.toLocaleLowerCase();
    } while (used.has(id));
    return id;
  }

  function editorSection(id, title, description = "", optional = false) {
    const section = document.createElement(optional ? "details" : "fieldset");
    section.id = "editor-" + id;
    section.className = "editor-section full-field";
    if (optional) {
      const summary = makeElement("summary", "editor-section-heading");
      summary.append(
        makeElement("span", "editor-section-number", "Optional"),
        makeElement("strong", "", title),
      );
      section.append(summary);
    } else {
      const legend = document.createElement("legend");
      legend.append(makeElement("strong", "", title));
      section.append(legend);
    }
    if (description) section.append(makeElement("p", "editor-section-copy", description));
    const grid = makeElement("div", "editor-section-grid");
    section.append(grid);
    elements.editorFields.append(section);
    return { section, grid };
  }

  function renderEditorShortcuts(sections) {
    elements.editorShortcuts.replaceChildren();
    for (const { section, label } of sections) {
      const link = makeElement("a", "", label);
      link.href = "#" + section.id;
      link.addEventListener("click", (event) => {
        event.preventDefault();
        if (section instanceof HTMLDetailsElement) section.open = true;
        section.scrollIntoView({ behavior: "smooth", block: "start" });
        section.querySelector("input, select, textarea, button")?.focus({ preventScroll: true });
      });
      elements.editorShortcuts.append(link);
    }
  }

  function addHiddenField(name, value) {
    const field = document.createElement("input");
    field.type = "hidden";
    field.id = "edit-" + name;
    field.name = name;
    field.value = value ?? "";
    elements.editorFields.append(field);
    return field;
  }

  function addField({
    name,
    label,
    value = "",
    type = "text",
    required = false,
    readonly = false,
    full = false,
    help = "",
    maxLength = 500,
    placeholder = "",
    autocomplete = "",
    parent = elements.editorFields,
  }) {
    const wrapper = makeElement("label", full ? "full-field" : "");
    const labelText = makeElement("span", "", label);
    if (name === "coverageUrl") labelText.dataset.socialLabel = "instagram";
    wrapper.append(labelText);
    const control =
      type === "textarea"
        ? document.createElement("textarea")
        : document.createElement("input");
    control.id = "edit-" + name;
    control.name = name;
    if (type !== "textarea") control.type = type;
    control.value = value ?? "";
    if (placeholder) control.placeholder = placeholder;
    if (autocomplete) control.autocomplete = autocomplete;
    control.required = required;
    control.readOnly = readonly;
    if (maxLength) control.maxLength = maxLength;
    wrapper.append(control);
    if (help) wrapper.append(makeElement("span", "field-help", help));
    parent.append(wrapper);
    return control;
  }

  function addVenueSelect(value, parent = elements.editorFields) {
    const wrapper = makeElement("label", "full-field");
    wrapper.append(makeElement("span", "", "Venue"));
    const select = document.createElement("select");
    select.id = "edit-venueId";
    select.name = "venueId";
    select.required = true;
    const blank = makeElement("option", "", "Select a venue");
    blank.value = "";
    select.append(blank);
    for (const venue of [...venues()].sort((a, b) =>
      String(a.name).localeCompare(String(b.name)),
    )) {
      const option = makeElement("option", "", venue.name);
      option.value = venue.id;
      option.selected = venue.id === value;
      select.append(option);
    }
    if (value && !venues().some((venue) => venue.id === value)) {
      const missing = makeElement("option", "", "Missing venue: " + value);
      missing.value = value;
      missing.selected = true;
      select.append(missing);
    }
    wrapper.append(select);
    parent.append(wrapper);
    return select;
  }

  function syncSourceRecords() {
    if (!state.editor || state.editor.type !== "show") return;
    const current = state.editor.sourceRecords || [];
    for (const row of elements.editorFields.querySelectorAll(".source-row")) {
      const index = Number(row.dataset.index);
      current[index] = {
        ...(current[index] || {}),
        label: row.querySelector('[data-source-field="label"]').value,
        url: row.querySelector('[data-source-field="url"]').value,
      };
    }
    state.editor.sourceRecords = current;
  }

  function renderSourceRows() {
    const container = elements.editorFields.querySelector("#source-rows");
    if (!container || !state.editor) return;
    container.replaceChildren();
    state.editor.sourceRecords.forEach((source, index) => {
      const row = makeElement("div", "source-row");
      row.dataset.index = String(index);
      const labelField = makeElement("label");
      labelField.append(makeElement("span", "", "Source label"));
      const labelInput = document.createElement("input");
      labelInput.type = "text";
      labelInput.name = "source-" + index + "-label";
      labelInput.required = true;
      labelInput.maxLength = 160;
      labelInput.value = source.label || "";
      labelInput.dataset.sourceField = "label";
      labelField.append(labelInput);
      const urlField = makeElement("label");
      urlField.append(makeElement("span", "", "Source URL"));
      const urlInput = document.createElement("input");
      urlInput.type = "url";
      urlInput.name = "source-" + index + "-url";
      urlInput.required = true;
      urlInput.maxLength = 1000;
      urlInput.value = source.url || "";
      urlInput.dataset.sourceField = "url";
      urlField.append(urlInput);
      const remove = makeElement(
        "button",
        "text-button danger",
        "Remove source",
      );
      remove.type = "button";
      remove.disabled = state.editor.sourceRecords.length === 1;
      remove.addEventListener("click", () => {
        syncSourceRecords();
        state.editor.sourceRecords.splice(index, 1);
        renderSourceRows();
      });
      row.append(labelField, urlField, remove);
      container.append(row);
    });
  }

  function addSourceEditor(record, parent = elements.editorFields) {
    const fieldset = makeElement("fieldset", "source-editor full-field");
    fieldset.append(makeElement("legend", "", "Published links"));
    fieldset.append(
      makeElement(
        "p",
        "field-help",
        "Every show needs at least one public link visitors can check. If the booking arrived by email, text or DM, use the venue’s public calendar or official profile link.",
      ),
    );
    const rows = makeElement("div", "source-rows");
    rows.id = "source-rows";
    const add = makeElement("button", "secondary-button", "Add another source");
    add.type = "button";
    add.addEventListener("click", () => {
      syncSourceRecords();
      state.editor.sourceRecords.push({ label: "", url: "" });
      renderSourceRows();
      window.requestAnimationFrame(() =>
        rows.lastElementChild
          ?.querySelector('[data-source-field="label"]')
          ?.focus(),
      );
    });
    fieldset.append(rows, add);
    parent.append(fieldset);
    renderSourceRows();
  }

  function addPhotoFields(record, type, parent = elements.editorFields) {
    const box = makeElement("div", "photo-field-grid full-field");
    box.append(makeElement("p", "field-help", "Use a photo you have permission to publish. Leave every field empty to use the guide’s usual photo."));
    const photo = record.photo || {};
    for (const [key, label, limit] of [
      ["src", type === "show" ? "Performer image URL" : "Venue image URL", 2000], ["alt", "Image description", 400],
      ["credit", "Photographer or source", 200], ["source", "Credit link", 2000],
    ]) {
      addField({ name: "photo-" + key, label, value: photo[key], maxLength: limit, parent: box });
    }
    parent.append(box);
  }

  function readPhoto(data) {
    const entries = ["src", "alt", "credit", "source"].map(key =>
      [key, String(data.get("photo-" + key) || "").trim()]);
    if (entries.every(([, value]) => !value)) return null;
    const photo = Object.fromEntries(entries);
    const missing = entries.find(([, value]) => !value);
    if (missing)
      throw editorFailure(
        "Complete all four photo fields, or clear all four to use the guide’s usual photo.",
        elements.editorFields.querySelector("#edit-photo-" + missing[0]),
      );
    if (![photo.src, photo.source].every(value => isHttpUrl(value) && /^https:\/\//i.test(value)))
      throw editorFailure(
        "The image URL and credit link must both begin with https://.",
        elements.editorFields.querySelector("#edit-photo-src"),
      );
    return photo;
  }

  function openEditor(type, id = "", options = {}) {
    clearMessages();
    const collection = type === "show" ? shows() : venues();
    const existing = !options.seed && id ? collection.find((item) => item.id === id) : null;
    const duplicated = Boolean(type === "show" && options.duplicate && options.seed);
    const record = options.seed
      ? clone(options.seed)
      : existing
      ? clone(existing)
      : type === "show"
        ? {
            id: uniqueId("show"),
            title: "",
            artist: "",
            venueId: "",
            date: localDate(),
            time: "",
            endTime: "",
            genres: "Live music",
            cover: "Not listed",
            summary: "",
            sourceStatus: "GRL guide",
            sourceNote: "",
            verifiedAt: "",
            sources: [],
          }
        : {
            id: uniqueId("venue"),
            name: "",
            address: "",
            url: "",
            description: "",
            features: [],
          };
    if (duplicated) {
      record.id = uniqueId("show");
      record.date = "";
      record.verifiedAt = "";
      delete record.status;
    }
    state.returnFocus = document.activeElement;
    state.editor = {
      type,
      id: record.id,
      isNew: !existing || duplicated,
      original: record,
      sourceRecords:
        type === "show" &&
        Array.isArray(record.sources) &&
        record.sources.length
          ? clone(record.sources)
          : type === "show"
            ? [{ label: "", url: "" }]
            : [],
    };
    elements.editorFields.replaceChildren();
    elements.editorError.hidden = true;
    elements.editorError.textContent = "";
    elements.editorKicker.textContent =
      type === "show" ? "Music guide listing" : "Venue directory";
    elements.editorTitle.textContent =
      duplicated
        ? "Schedule another date"
        : (existing ? "Edit " : "Add ") + (type === "show" ? "show" : "venue");
    elements.editorSave.textContent = existing && !duplicated ? "Save changes" : "Add " + type;
    elements.editorActionNote.textContent = duplicated
      ? "Set the new date and check the source links for this booking."
      : "Save your draft here. Choose Publish changes to update the guide.";

    addHiddenField("id", record.id);
    const sections = [];
    if (type === "show") {
      const basics = editorSection(
        "show-basics",
        "Who and where",
        "Name the act and choose where the performance takes place.",
      );
      sections.push({ section: basics.section, label: "Basics" });
      addField({
        name: "title",
        label: "Listing title",
        value: record.title,
        required: true,
        placeholder: "Dathan Martin",
        parent: basics.grid,
      });
      addField({
        name: "artist",
        label: "Artist or group",
        value: record.artist,
        required: true,
        placeholder: "Artist name",
        parent: basics.grid,
      });
      addVenueSelect(record.venueId, basics.grid);
      if (existing)
        addField({
          name: "record-id", label: "Show ID", value: record.id, readonly: true,
          help: "Use this ID in an import to change this listing without making a duplicate.", parent: basics.grid,
        });

      const schedule = editorSection(
        "show-schedule",
        "Date and time",
        duplicated
          ? "Choose the new performance date. The time was copied from the original listing."
          : "Use the venue’s local Grapevine date and time.",
      );
      sections.push({ section: schedule.section, label: "Schedule" });
      addField({
        name: "date",
        label: "Date",
        value: record.date,
        type: "date",
        required: true,
        parent: schedule.grid,
      });
      addField({
        name: "time",
        label: "Start time",
        value: record.time,
        type: "time",
        required: true,
        parent: schedule.grid,
      });
      addField({
        name: "endTime",
        label: "End time",
        value: record.endTime,
        type: "time",
        help: "Optional",
        parent: schedule.grid,
      });

      const presentation = editorSection(
        "show-presentation",
        "Guide details",
        "Add the information visitors need to decide whether to go.",
      );
      sections.push({ section: presentation.section, label: "Details" });
      addField({
        name: "genres",
        label: "Genre or format",
        value: record.genres,
        required: true,
        placeholder: "Live music",
        parent: presentation.grid,
      });
      addField({
        name: "cover",
        label: "Cover or admission",
        value: record.cover,
        required: true,
        placeholder: "Free, $10 or Not listed",
        parent: presentation.grid,
      });
      addField({
        name: "summary",
        label: "Visitor summary",
        value: record.summary,
        type: "textarea",
        full: true,
        maxLength: 1200,
        placeholder: "What should someone know before heading out?",
        help: "Optional. Keep it short and specific.",
        parent: presentation.grid,
      });

      const artist = editorSection(
        "show-artist", "Artist profile",
        "Use an approved biography and the artist’s official listening link.",
        true,
      );
      sections.push({ section: artist.section, label: "Artist" });
      addField({
        name: "artistBio", label: "Artist biography", value: record.artistBio,
        type: "textarea", full: true, maxLength: 1200, parent: artist.grid,
      });
      addField({
        name: "listenUrl", label: "Official listening link", value: record.listenUrl,
        type: "url", full: true, maxLength: 2000, parent: artist.grid,
      });

      const coverage = editorSection("show-coverage", "Photos and video",
        "Add one public link to this performance. It also appears on the artist and venue pages. Enter a crew member’s first name to credit them on the crew page.", true);
      sections.push({section:coverage.section, label:"Coverage"});
      for (const [name,label] of [["coverageUrl","Instagram post, photo, or video URL"],["coverageTitle","Caption"],["coverageCredit","GRL contributor"]]) {
        addField({name,label,value:record[name] || "",type:name==="coverageUrl"?"url":"text",maxLength:name==="coverageUrl"?2000:120,full:true,parent:coverage.grid});
      }
      window.GRLCoveragePicker?.mount({
        container: coverage.grid,
        archive: window.GRLPostIndex,
        venues: venues(),
        titleInput: elements.editorFields.querySelector("#edit-title"),
        artistInput: elements.editorFields.querySelector("#edit-artist"),
        venueInput: elements.editorFields.querySelector("#edit-venueId"),
        coverageUrlInput: elements.editorFields.querySelector("#edit-coverageUrl"),
        coverageCreditInput: elements.editorFields.querySelector("#edit-coverageCredit"),
      });

      const verification = editorSection(
        "show-sources",
        "Sources and review",
        "Record where the listing came from and when it was last checked.",
      );
      sections.push({ section: verification.section, label: "Sources" });
      addField({
        name: "sourceStatus",
        label: "Source status",
        value: record.sourceStatus,
        placeholder: "GRL guide",
        parent: verification.grid,
      });
      addField({
        name: "verifiedAt",
        label: "Last checked",
        value: record.verifiedAt,
        type: "date",
        help: "Optional. Enter this after reviewing the source links.",
        parent: verification.grid,
      });
      addField({
        name: "sourceNote",
        label: "Public source note",
        value: record.sourceNote,
        type: "textarea",
        full: true,
        maxLength: 1200,
        help: "Optional. Appears in show details under “Check before you go” and in calendar descriptions.",
        parent: verification.grid,
      });
      addSourceEditor(record, verification.grid);
    } else {
      const basics = editorSection(
        "venue-basics",
        "Venue information",
        "Use the public name, complete address and official website.",
      );
      sections.push({ section: basics.section, label: "Basics" });
      addField({
        name: "name",
        label: "Venue name",
        value: record.name,
        required: true,
        full: true,
        placeholder: "Venue name",
        parent: basics.grid,
      });
      addField({
        name: "address",
        label: "Address",
        value: record.address,
        required: true,
        full: true,
        autocomplete: "street-address",
        parent: basics.grid,
      });
      addField({
        name: "url",
        label: "Website",
        value: record.url,
        type: "url",
        required: true,
        full: true,
        placeholder: "https://",
        parent: basics.grid,
      });
      const partner = makeElement("label", "owner-check full-field");
      const partnerControl = document.createElement("input");
      partnerControl.type = "checkbox";
      partnerControl.name = "partner";
      partnerControl.value = "yes";
      partnerControl.checked = record.partner === true;
      partner.append(partnerControl, makeElement("span", "", "Highlight as a confirmed venue partner"));
      basics.grid.append(partner);

      const presentation = editorSection(
        "venue-presentation",
        "Directory description",
        "Explain the room and list the features visitors care about.",
      );
      sections.push({ section: presentation.section, label: "Description" });
      addField({
        name: "description",
        label: "Description",
        value: record.description,
        type: "textarea",
        required: true,
        full: true,
        maxLength: 1200,
        placeholder: "Describe the venue, its music and the experience.",
        parent: presentation.grid,
      });
      addField({
        name: "features",
        label: "Features and amenities",
        value: Array.isArray(record.features) ? record.features.join("\n") : "",
        type: "textarea",
        full: true,
        help: "Enter one per line, such as Patio, Food or All ages.",
        parent: presentation.grid,
      });
    }
    const photo = editorSection(
      "record-photo",
      type === "show" ? "Performer photo" : "Venue photo",
      "Add a licensed image and complete credit when this record needs its own photo.",
      true,
    );
    photo.section.classList.add("photo-fields");
    sections.push({ section: photo.section, label: "Photo" });
    addPhotoFields(record, type, photo.grid);
    renderEditorShortcuts(sections);
    state.editor.initialState = editorState();
    elements.editorDialog.showModal();
    const first = elements.editorFields.querySelector(
      type === "show" ? "#edit-title" : "#edit-name",
    );
    const focusTarget = duplicated
      ? elements.editorFields.querySelector("#edit-date")
      : first;
    window.requestAnimationFrame(() => focusTarget?.focus());
  }

  function editorState() {
    return new URLSearchParams(new FormData(elements.editorForm)).toString();
  }

  function editorDirty() {
    return Boolean(state.editor && editorState() !== state.editor.initialState);
  }

  function editorFailure(message, target) {
    const error = new Error(message);
    error.focusTarget = target;
    return error;
  }

  function setEditorError(message, target = null) {
    elements.editorError.textContent = message;
    elements.editorError.hidden = !message;
    if (!message) return;
    const details = target?.closest("details");
    if (details) details.open = true;
    window.requestAnimationFrame(() => (target || elements.editorError).focus());
  }

  function sourcesFromEditor() {
    syncSourceRecords();
    const sources = state.editor.sourceRecords || [];
    if (!sources.length) throw new Error("Add at least one source.");
    return sources.map((source, index) => {
      const label = String(source.label || "").trim();
      const value = String(source.url || "").trim();
      const row = elements.editorFields.querySelector(`.source-row[data-index="${index}"]`);
      const labelInput = row?.querySelector('[data-source-field="label"]');
      const urlInput = row?.querySelector('[data-source-field="url"]');
      if (!label) throw editorFailure("Add a label for every published link.", labelInput);
      let url;
      try {
        url = new URL(value);
      } catch (_error) {
        throw editorFailure("Each published link needs a complete web address.", urlInput);
      }
      if (!/^https?:$/.test(url.protocol))
        throw editorFailure("Published links must begin with http:// or https://.", urlInput);
      return { ...source, label, url: value };
    });
  }

  function validateEditor() {
    let firstInvalid = null;
    for (const field of elements.editorForm.querySelectorAll("[required]")) {
      field.setCustomValidity("");
      field.removeAttribute("aria-invalid");
      if (!String(field.value).trim()) {
        field.setCustomValidity("Please complete this field.");
        field.setAttribute("aria-invalid", "true");
        firstInvalid ||= field;
      }
    }
    firstInvalid ||= [...elements.editorForm.elements].find(
      (field) => typeof field.checkValidity === "function" && !field.checkValidity(),
    );
    if (!firstInvalid) return true;
    firstInvalid.setAttribute("aria-invalid", "true");
    const label = firstInvalid.closest("label")?.querySelector("span")?.textContent || "required field";
    const message = firstInvalid.validity.valueMissing
      ? "Complete the required field: " + label + "."
      : label + ": " + (firstInvalid.validationMessage || "Enter a valid value.");
    setEditorError(message, firstInvalid);
    firstInvalid.reportValidity();
    return false;
  }

  function saveEditor(event) {
    event.preventDefault();
    setEditorError("");
    if (!state.editor || !validateEditor()) return;
    if (!state.editor.isNew && !editorDirty()) {
      closeEditor();
      setStatus("No changes to save.");
      return;
    }
    const data = new FormData(elements.editorForm);
    try {
      const type = state.editor.type;
      const updated = clone(state.editor.original);
      const photo = readPhoto(data);
      if (photo) updated.photo = photo;
      else delete updated.photo;
      updated.id = state.editor.original.id;
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(updated.id))
        throw new Error("The record ID must be lowercase kebab-case.");
      if (type === "show") {
        for (const field of [
          "title",
          "artist",
          "venueId",
          "date",
          "time",
          "endTime",
          "genres",
          "cover",
          "summary",
          "sourceStatus",
          "sourceNote",
          "verifiedAt",
        ])
          updated[field] = String(data.get(field) || "").trim();
        updated.sources = sourcesFromEditor();
        for (const field of ["artistBio", "listenUrl","coverageUrl","coverageTitle","coverageCredit"]) {
          const value = String(data.get(field) || "").trim();
          if (value) updated[field] = value;
          else delete updated[field];
        }
        if (updated.coverageUrl && (!/^https:\/\//i.test(updated.coverageUrl) || !isHttpUrl(updated.coverageUrl))) {
          throw editorFailure("Use a public https:// link for coverage.", elements.editorFields.querySelector("#edit-coverageUrl"));
        }
        if (updated.listenUrl && !isHttpUrl(updated.listenUrl))
          throw editorFailure(
            "The listening link must begin with http:// or https://.",
            elements.editorFields.querySelector("#edit-listenUrl"),
          );
        if (!isDate(updated.date) || !isTime(updated.time))
          throw editorFailure(
            "Enter a valid show date and start time.",
            !isDate(updated.date)
              ? elements.editorFields.querySelector("#edit-date")
              : elements.editorFields.querySelector("#edit-time"),
          );
        if (updated.endTime && !isTime(updated.endTime))
          throw editorFailure(
            "Enter a valid end time.",
            elements.editorFields.querySelector("#edit-endTime"),
          );
        if (updated.verifiedAt && !isDate(updated.verifiedAt))
          throw editorFailure(
            "Enter a valid checked date.",
            elements.editorFields.querySelector("#edit-verifiedAt"),
          );
      } else {
        for (const field of ["name", "address", "url", "description"])
          updated[field] = String(data.get(field) || "").trim();
        if (data.get("partner") === "yes") updated.partner = true;
        else delete updated.partner;
        if (!isHttpUrl(updated.url))
          throw editorFailure(
            "The venue website must begin with http:// or https://.",
            elements.editorFields.querySelector("#edit-url"),
          );
        updated.features = [
          ...new Set(
            String(data.get("features") || "")
              .split(/\r?\n/)
              .map((item) => item.trim())
              .filter(Boolean),
          ),
        ];
      }
      const collection = type === "show" ? shows() : venues();
      const index = collection.findIndex((item) => item.id === updated.id);
      if (state.editor.isNew) {
        if (index !== -1) throw new Error("This ID is already in use.");
        if (type === "show" && /^show-[a-f0-9]{32}$/.test(updated.id) &&
            collection.some(other=>scheduleKey(other)===scheduleKey(updated)))
          throw new Error("That show is already on the schedule. Edit the existing show instead.");
        collection.push(updated);
      } else {
        if (index === -1) throw new Error("This record no longer exists.");
        collection[index] = updated;
      }
      closeEditor();
      renderCatalog();
      setStatus(
        (type === "show" ? "Show" : "Venue") +
          " saved. Publish changes when ready.",
      );
    } catch (error) {
      setEditorError(error.message || "Review the form and try again.", error.focusTarget);
    }
  }

  function closeEditor() {
    const editorType = state.editor?.type;
    state.editor = null;
    elements.editorDialog.close();
    const target = state.returnFocus;
    const action = target?.dataset?.action || "";
    const id = target?.dataset?.id || "";
    state.returnFocus = null;
    window.requestAnimationFrame(() => {
      const replacement = action
        ? [...document.querySelectorAll("button[data-action]")].find(
            (button) => button.dataset.action === action && button.dataset.id === id,
          )
        : null;
      const fallback = editorType === "show" ? elements.addShow : elements.addVenue;
      (target?.isConnected ? target : replacement || fallback)?.focus();
    });
  }

  async function requestEditorClose() {
    if (!state.editor) return;
    if (
      editorDirty() &&
      !(await confirmAction({
        title: "Discard changes?",
        message: "Changes in this form have not been saved.",
        label: "Discard changes",
        danger: true,
      }))
    )
      return;
    closeEditor();
  }

  function confirmAction({ title, message, label, danger = true }) {
    if (state.confirmResolve) return Promise.resolve(false);
    elements.confirmTitle.textContent = title;
    elements.confirmMessage.textContent = message;
    elements.confirmAction.textContent = label;
    elements.confirmAction.className = danger
      ? "danger-button"
      : "primary-button";
    elements.confirmDialog.returnValue = "cancel";
    elements.confirmDialog.showModal();
    window.requestAnimationFrame(() => elements.confirmCancel.focus());
    return new Promise((resolve) => {
      state.confirmResolve = resolve;
    });
  }

  function finishConfirmation() {
    const resolve = state.confirmResolve;
    state.confirmResolve = null;
    if (resolve) resolve(elements.confirmDialog.returnValue === "confirm");
  }

  async function removeShow(id) {
    const show = shows().find((item) => item.id === id);
    if (!show) return;
    const published = Boolean(publishedRecord("show", id));
    const approved = await confirmAction({
      title: published ? "Remove this show from the guide?" : "Remove draft?",
      message: published
        ? (show.title || "This show") +
          " will be removed from the guide and archive after publishing. If the event was called off, use Mark cancelled instead so visitors can see the change."
        : (show.title || "This show") +
          " will be removed from the working copy. It has not been published.",
      label: published ? "Remove from guide" : "Remove draft",
    });
    if (!approved) return;
    state.catalog[state.showKey] = shows().filter((item) => item.id !== id);
    renderCatalog();
    setStatus(published ? "Removal staged. Publish when ready." : "Draft removed.");
    elements.addShow.focus();
  }

  async function setShowCancellation(id, cancelled) {
    const show = shows().find((item) => item.id === id);
    if (!show || cancelled === (show.status === "cancelled")) return;
    const returnToAgenda = Boolean(document.activeElement?.closest("#overview-panel"));
    const approved = await confirmAction({
      title: cancelled ? "Mark show cancelled?" : "Restore this show?",
      message: cancelled
        ? "The details and link stay intact. Publish to show the cancellation on the guide."
        : "Publish to remove the cancellation notice. Confirm the booking is going ahead before publishing.",
      label: cancelled ? "Mark cancelled" : "Restore show",
      danger: cancelled,
    });
    if (!approved || !shows().includes(show)) return;
    if (cancelled) show.status = "cancelled";
    else delete show.status;
    renderCatalog();
    setStatus(cancelled ? "Cancellation staged. Publish when ready." : "Restoration staged. Publish when ready.");
    const agendaControl = returnToAgenda
      ? [...desk("desk-agenda-list").querySelectorAll("button")].find(
          button => button.dataset.deskCancel === id || button.dataset.deskRestore === id,
        )
      : null;
    const libraryControl = [...elements.showsList.querySelectorAll("button[data-id]")].find(
      button => button.dataset.id === id &&
        ["cancel-show", "restore-show"].includes(button.dataset.action),
    );
    (agendaControl || libraryControl)?.focus();
  }

  async function removeVenue(id) {
    const venue = venues().find((item) => item.id === id);
    if (!venue) return;
    const linked = shows().filter((show) => show.venueId === id);
    if (linked.length) {
      setWorkspaceAlert(
        "This venue is used by " +
          linked.length +
          (linked.length === 1 ? " show" : " shows") +
          ". Reassign or remove those shows first.",
      );
      return;
    }
    const approved = await confirmAction({
      title: "Remove venue?",
      message:
        (venue.name || "This venue") +
        " will be removed from the working copy. Publish to make the removal public.",
      label: "Remove venue",
    });
    if (!approved) return;
    state.catalog.venues = venues().filter((item) => item.id !== id);
    renderCatalog();
    setStatus("Venue removed. Publish changes when ready.");
    elements.addVenue.focus();
  }

  async function publishCatalog() {
    if (!hasChanges() || state.busy || state.conflict || draftSession?.conflicted) return;
    if (editionFormChanged()) {
      selectTab("edition");
      if (!applyEdition(null, true)) return;
    }
    if (!isDirty()) return;
    clearMessages();
    try {
      validateCatalog(state.catalog, state.revision);
    } catch (error) {
      setWorkspaceAlert(error.message);
      return;
    }
    setBusy(true, "Publishing changes…");
    try {
      if (draftSession && !(await draftSession.preparePublish())) {
        setWorkspaceAlert("Review the account draft before publishing.");
        return;
      }
      const payload = await request("/catalog", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          revision: state.revision,
          catalog: state.catalog,
        }),
      });
      if (!Object.hasOwn(payload, "revision"))
        throw new ApiError(0, { reason: "invalid-revision" });
      if (payload.catalog !== undefined && !isCatalog(payload.catalog))
        throw new ApiError(0, { reason: "invalid-catalog" });
      const nextCatalog = payload.catalog
        ? clone(payload.catalog)
        : clone(state.catalog);
      nextCatalog.revision = payload.revision;
      validateCatalog(nextCatalog, payload.revision);
      state.revision = payload.revision;
      state.showKey = Array.isArray(nextCatalog.events) ? "events" : "shows";
      state.catalog = nextCatalog;
      state.publishedCatalog = clone(state.catalog);
      state.conflict = false;
      state.conflictDraft = null;
      elements.conflictPanel.hidden = true;
      elements.downloadDraft.hidden = true;
      renderEdition();
      renderCatalog();
      setStatus("Changes published. Revision " + String(state.revision) + ".");
    } catch (error) {
      if (error.status === 409 || error.status === 412) {
        state.conflict = true;
        state.conflictDraft = clone(state.catalog);
        elements.conflictPanel.hidden = false;
        elements.downloadDraft.hidden = false;
        setWorkspaceAlert(
          "Publishing stopped because the catalog changed elsewhere.",
        );
      } else if (error.status === 401 || error.status === 403) {
        showLogin(errorMessage(error), { preserveDraft: true });
      } else {
        setWorkspaceAlert(errorMessage(error));
      }
    } finally {
      setBusy(false);
      updateChangeState();
    }
  }

  async function reloadLatest() {
    if (state.busy) return;
    if (
      (hasChanges() || state.conflictDraft) &&
      !(await confirmAction({
        title: "Reload latest catalog?",
        message: "This discards the working draft and reloads the published guide.",
        label: "Reload latest",
        danger: true,
      }))
    )
      return;
    clearMessages();
    setBusy(true, "Loading the latest catalog…");
    try {
      await loadCatalog();
      setStatus("Latest catalog loaded.");
    } catch (error) {
      if (error.status === 401 || error.status === 403)
        showLogin(errorMessage(error), {preserveDraft:true});
      else setWorkspaceAlert(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function downloadUnpublishedCopy() {
    if (!state.catalog) return;
    const draft = clone(state.conflictDraft || state.catalog);
    if (!state.conflictDraft && editionFormChanged()) draft.edition = { ...draft.edition, ...editionFormValues() };
    if (!draft) return;
    const blob = new Blob([JSON.stringify(draft, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (state.conflictDraft || hasChanges() ? "grl-unpublished-catalog-" : "grl-catalog-") + localDate() + ".json";
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Catalog downloaded.");
  }

  async function signOut() {
    if (state.busy) return;
    setBusy(true);
    await draftSession?.flush();
    if (draftSession && !draftSession.protected) {
      setBusy(false);
      setWorkspaceAlert("Your draft has not finished saving. Retry sync before signing out.");
      return;
    }
    try {
      await request("/logout", { method: "POST" });
    } catch (_error) {
      // The in-memory token is cleared even if the server cannot be reached.
    } finally {
      setBusy(false);
      showLogin();
    }
  }

  function clearShowFilters({ focus = false } = {}) {
    elements.showSearch.value = "";
    elements.showDateFilter.value = "";
    showOptions.setAttribute("aria-expanded", "false");
    elements.showVenueFilter.value = "";
    elements.showSort.value = "upcoming";
    renderShows();
    if (focus) elements.showSearch.focus();
  }

  function clearVenueFilters({ focus = false } = {}) {
    elements.venueSearch.value = "";
    elements.venueSort.value = "name";
    renderVenues();
    if (focus) elements.venueSearch.focus();
  }

  function filterShowsByVenue(venueId) {
    const venue = venues().find((record) => record.id === venueId);
    if (!venue) return;
    elements.showSearch.value = "";
    elements.showDateFilter.value = "";
    elements.showVenueFilter.value = venueId;
    elements.showSort.value = "upcoming";
    selectTab("shows");
    renderShows();
    elements.showVenueFilter.focus();
    setStatus("Showing shows at " + venue.name + ".");
  }

  function handleRecordAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    clearMessages();
    const { action, id } = button.dataset;
    if (action === "edit-show") openEditor("show", id);
    if (action === "duplicate-show") {
      const show = shows().find((record) => record.id === id);
      if (show) openEditor("show", "", { seed: show, duplicate: true });
      else
        setWorkspaceAlert(
          "This show could not be duplicated. Open it and add a new show instead.",
        );
    }
    if (action === "remove-show") removeShow(id);
    if (action === "cancel-show") setShowCancellation(id, true);
    if (action === "restore-show") setShowCancellation(id, false);
    if (action === "edit-venue") openEditor("venue", id);
    if (action === "remove-venue") removeVenue(id);
    if (action === "filter-shows") filterShowsByVenue(id);
    if (action === "clear-show-filters") clearShowFilters({ focus: true });
    if (action === "clear-venue-filters") clearVenueFilters({ focus: true });
  }

  function handleTabKeys(event) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const order = ["overview", "scout", "shows", "venues", "operations", "edition"];
    if (event.key === "Home") return selectTab(order[0], true);
    if (event.key === "End") return selectTab(order.at(-1), true);
    const current = order.indexOf(state.activeTab),
      offset = event.key === "ArrowRight" ? 1 : -1,
      next = (current + offset + order.length) % order.length;
    selectTab(order[next], true);
  }

  const scheduleColumns = {
    id: "id", showid: "id", eventid: "id",
    date: "date", showdate: "date", eventdate: "date",
    time: "time", start: "time", starttime: "time",
    end: "endTime", endtime: "endTime",
    venue: "venue", venueid: "venue", venuename: "venue", location: "venue",
    artist: "artist", band: "artist", performer: "artist", act: "artist",
    title: "title", show: "title", event: "title",
    genre: "genres", genres: "genres",
    cover: "cover", admission: "cover",
    source: "source", sourceurl: "source", url: "source", link: "source",
    sourcelabel: "sourceLabel", verifiedat: "verifiedAt", lastchecked: "verifiedAt",
    summary: "summary", description: "summary", status: "status",
  };
  const scheduleDefaults = ["date", "time", "venue", "artist", "source", "endTime", "cover"];

  function importRows(raw) {
    const input = String(raw).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    if (!input.trim()) throw new Error("Paste your schedule or choose a file.");
    if (input.length > 100000) throw new Error("Keep the schedule under 100 KB.");
    let quoted = false;
    const separators = { ",": 0, "\t": 0, "|": 0 };
    for (let i = 0; i < input.length; i++) {
      const char = input[i];
      if (char === '"') quoted = !quoted;
      else if (!quoted && Object.hasOwn(separators, char)) separators[char]++;
      else if (!quoted && char === "\n" && Object.values(separators).some(Boolean)) break;
    }
    const delimiter = Object.keys(separators).sort((a, b) => separators[b] - separators[a])[0];
    const rows = [];
    let fields = [], cell = "", line = 1, rowLine = 1, closed = false;
    quoted = false;
    const finishCell = () => {
      fields.push(cell.trim());
      cell = "";
      closed = false;
    };
    const finishRow = () => {
      finishCell();
      if (fields.some(Boolean)) rows.push({ cells: fields, line: rowLine });
      fields = [];
      rowLine = line + 1;
    };
    for (let i = 0; i < input.length; i++) {
      const char = input[i];
      if (quoted) {
        if (char === '"' && input[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (char === '"') {
          quoted = false;
          closed = true;
        } else {
          cell += char;
          if (char === "\n") line++;
        }
      } else if (char === delimiter) finishCell();
      else if (char === "\n") {
        finishRow();
        line++;
      } else if (char === '"' && !cell.trim() && !closed) {
        quoted = true;
        cell = "";
      } else if (closed && !/\s/.test(char)) {
        throw new Error("Check the quotes on row " + rowLine + ".");
      } else {
        cell += char;
      }
    }
    if (quoted) throw new Error("An opening quote on row " + rowLine + " is not closed.");
    finishRow();
    const headers = rows[0]?.cells.map(cell => scheduleColumns[cell.toLowerCase().replace(/[^a-z]/g, "")] || "");
    const hasHeader = headers?.filter(Boolean).length >= 3;
    const columns = hasHeader ? headers : scheduleDefaults;
    if (hasHeader) {
      if (!["date", "time", "venue", "artist", "source"].every(key => columns.includes(key)))
        throw new Error("Use columns for date, time, venue, artist and source URL.");
      const namedColumns = columns.filter(Boolean);
      if (new Set(namedColumns).size !== namedColumns.length)
        throw new Error("Each column name can only appear once.");
      rows.shift();
    }
    if (!rows.length) throw new Error("The schedule has no show rows.");
    if (rows.length > 150) throw new Error("Import no more than 150 shows at a time.");
    return rows.map(row => {
      const data = Object.fromEntries(columns.filter(Boolean).map(key => [key, ""]));
      columns.forEach((key, index) => { if (key) data[key] = row.cells[index] || ""; });
      return { line: row.line, data, tooMany: row.cells.slice(columns.length).some(Boolean) };
    });
  }

  function importDate(raw) {
    const short = /^([01]?\d)\/([0-3]?\d)\/(\d{4})$/.exec(raw);
    const date = short ? short[3] + "-" + short[1].padStart(2, "0") + "-" + short[2].padStart(2, "0") : raw;
    return isDate(date) ? date : "";
  }

  function importTime(raw) {
    const time = String(raw || "").toLowerCase().replace(/[.\s]/g, "");
    const parts = /^(\d{1,2})(?::([0-5]\d))?(am|pm)$/.exec(time);
    if (parts) {
      const hour = Number(parts[1]);
      if (hour < 1 || hour > 12) return "";
      return String(hour % 12 + (parts[3] === "pm" ? 12 : 0)).padStart(2, "0") + ":" + (parts[2] || "00");
    }
    const military = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(time);
    return military ? military[1].padStart(2, "0") + ":" + military[2] : "";
  }

  function scheduleName(value) {
    return String(value || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
      .replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  function scheduleKey(record) {
    return [record.date, record.time, record.venueId, scheduleName(record.artist)].join("|");
  }

  function planSchedule(raw) {
    const items = [];
    const stored = shows();
    const plannedIds = new Set();
    const plannedKeys = new Set();
    for (const row of importRows(raw)) {
      const data = row.data;
      const headline = data.title || data.artist || "Untitled show";
      const report = (kind, reason, record = null, details = "") =>
        items.push({ line: row.line, kind, reason, record, details, label: headline });
      const fail = reason => report("error", reason);
      if (row.tooMany) { fail("This row has extra columns. Quote values that contain a separator."); continue; }
      const date = importDate(data.date);
      const time = importTime(data.time);
      const endTime = importTime(data.endTime);
      const verifiedAt = importDate(data.verifiedAt);
      const venueMatches = venues().filter(venue =>
        venue.id.toLowerCase() === data.venue.toLowerCase() ||
        scheduleName(venue.name) === scheduleName(data.venue));
      const venue = venueMatches[0];
      const errors = [];
      if (!date) errors.push("Use YYYY-MM-DD or M/D/YYYY.");
      if (!time) errors.push("Use a start time such as 7:30 PM or 19:30.");
      if (data.endTime && !endTime) errors.push("Check the end time.");
      if (data.verifiedAt && !verifiedAt) errors.push("Check the source review date.");
      if (venueMatches.length !== 1) errors.push(venueMatches.length > 1
        ? "More than one venue matches; use the venue’s exact ID."
        : "Venue not found. Use its exact name or add it in Venues first.");
      if (!data.artist) errors.push("Add the artist or act.");
      if (!isPublicHttpUrl(data.source) || data.source.length > 2000)
        errors.push("Add the complete public source link.");
      if (data.id && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.id))
        errors.push("Use a show ID with lowercase letters, numbers and hyphens only.");
      const status = (data.status || "").toLowerCase();
      if (!["", "active", "scheduled", "cancelled", "canceled"].includes(status))
        errors.push("Leave status blank or use Cancelled.");
      if (errors.length) { fail(errors.join(" ")); continue; }

      const key = scheduleKey({ date, time, venueId: venue.id, artist: data.artist });
      const exact = stored.filter(show => scheduleKey(show) === key);
      const byId = data.id && stored.find(show => show.id === data.id);
      const details = formatDate(date) + " · " + formatTime(time) + " · " + venue.name;
      if (exact.length > 1 || (byId && exact.length && exact[0].id !== byId.id) || (data.id && !byId && exact.length)) {
        fail("This row conflicts with an existing show. Check the show ID and listing before retrying.");
        continue;
      }
      const existing = byId || exact[0];
      if (!existing && !data.id && stored.some(show => show.date === date && show.venueId === venue.id &&
        scheduleName(show.artist) === scheduleName(data.artist))) {
        fail("That act already has a show here on this date at a different time. Use its show ID to change the time, or a new ID for a second set.");
        continue;
      }
      const id = existing?.id || data.id || ["show", date, time.replace(":", ""), venue.id,
        scheduleName(data.artist).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "act"].join("-");
      if ((!existing && stored.some(show => show.id === id)) || plannedIds.has(id) || plannedKeys.has(key)) {
        report("skip", "Duplicate or conflicting row; the first listing is kept.", null, details);
        continue;
      }
      plannedIds.add(id);
      plannedKeys.add(key);
      if (existing?.status === "cancelled") {
        report("skip", "Already cancelled. Use Restore show in the editor if it is going ahead.", null, details);
        continue;
      }
      const shouldCancel = /^cancel+ed$/.test(status);
      if (!existing && shouldCancel) {
        report("skip", "There is no matching show to cancel.", null, details);
        continue;
      }
      if (shouldCancel && scheduleKey(existing) !== key) {
        fail("The cancellation does not match that show’s current details. Use Mark cancelled on its listing.");
        continue;
      }
      const record = existing ? clone(existing) : {
        id, title: data.artist, artist: data.artist, genres: "Live music", cover: "Not listed",
        endTime: "", summary: "", sourceStatus: "GRL guide", sourceNote: "", verifiedAt: "", sources: [],
      };
      if (shouldCancel) {
        record.status = "cancelled";
      } else {
        Object.assign(record, { date, time, artist: data.artist, venueId: venue.id });
        for (const key of ["title", "genres", "cover", "summary", "verifiedAt", "endTime"])
          if (data[key]) record[key] = key === "endTime" ? endTime : key === "verifiedAt" ? verifiedAt : data[key];
      }
      if (!record.sources.some(source => source.url === data.source))
        record.sources.push({ label: data.sourceLabel || "Schedule source", url: data.source });
      const changed = existing ? changedFields(existing, record) : [];
      if (existing && !changed.length) report("skip", "Already matches this row.", null, details);
      else report(existing ? "update" : "add", existing ? changed.join(", ") : "New show", record, details);
    }
    return items;
  }

  function installScheduleImport() {
    const overviewButton = makeElement("button", "secondary-button", "Import schedule");
    const showsButton = makeElement("button", "secondary-button", "Import schedule");
    overviewButton.type = showsButton.type = "button";
    desk("desk-add-show").parentElement.append(overviewButton);
    const buttons = makeElement("div", "owner-import-buttons");
    elements.addShow.before(buttons);
    buttons.append(elements.addShow, showsButton);
    const dialog = makeElement("dialog", "modal owner-import-dialog");
    dialog.setAttribute("aria-labelledby", "owner-import-title");
    const form = makeElement("form", "owner-import-form");
    const top = makeElement("div", "owner-import-head");
    const title = makeElement("h2", "", "Import a schedule");
    title.id = "owner-import-title";
    const close = makeElement("button", "secondary-button", "Close");
    close.type = "button";
    top.append(title, close);
    const entry = makeElement("div", "owner-import-entry");
    const intro = makeElement("p", "", "Paste spreadsheet rows, choose a CSV, or type one show per line. Include date, local start time, existing venue name, artist, and source URL. Review and stage the rows first; they go live only when you click Publish.");
    const sample = makeElement("details", "owner-import-example");
    sample.append(makeElement("summary", "", "Column order and example"), makeElement("pre", "",
      "date | time | venue | artist | source URL\n2026-12-19 | 7:30 PM | Sample Venue | Example Band | https://example.com/show"));
    sample.append(makeElement("p", "", "Use YYYY-MM-DD, a time such as 7:30 PM or 19:30, and an official link for each show. Optional columns: title, end time, cover, genre, verified at, show ID, status. Use the show ID from the editor or catalog download to move an existing show."));
    const areaLabel = makeElement("label", "", "Schedule text");
    areaLabel.htmlFor = "owner-import-text";
    const area = makeElement("textarea");
    area.id = "owner-import-text";
    area.rows = 6;
    area.spellcheck = false;
    area.maxLength = 100000;
    area.placeholder = "Paste schedule here";
    const fileLabel = makeElement("label", "", "Or choose a CSV, TSV, or text file");
    fileLabel.htmlFor = "owner-import-file";
    const file = makeElement("input");
    file.id = "owner-import-file";
    file.type = "file";
    file.accept = ".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain";
    const preview = makeElement("button", "secondary-button", "Review schedule");
    preview.type = "submit";
    entry.append(intro, sample, areaLabel, area, fileLabel, file, preview);
    const result = makeElement("div", "owner-import-result");
    const feedback = makeElement("p", "owner-import-feedback");
    feedback.setAttribute("aria-live", "polite");
    feedback.tabIndex = -1;
    const list = makeElement("ul", "owner-import-review");
    const editionOption = makeElement("label", "owner-check owner-import-edition");
    const editionBox = makeElement("input");
    editionBox.type = "checkbox";
    editionOption.append(editionBox, makeElement("span", "", "Set guide edition dates to span the selected shows"));
    editionOption.hidden = true;
    const stage = makeElement("button", "primary-button", "Stage selected shows");
    stage.type = "button";
    stage.hidden = true;
    result.append(feedback, editionOption, stage, list);
    form.append(top, entry, result);
    dialog.append(form);
    document.body.append(dialog);

    let planned = [], snapshot = null, fileVersion = 0, focusOrigin = null;
    function resetReview(message = "") {
      planned = [];
      snapshot = null;
      list.replaceChildren();
      feedback.textContent = message;
      editionBox.checked = false;
      editionOption.hidden = stage.hidden = true;
    }
    const showDialog = event => {
      if (!state.catalog || state.busy || state.conflict) return;
      if (!venues().length) { setWorkspaceAlert("Add a venue before importing shows."); return; }
      focusOrigin = event.currentTarget;
      if (!dialog.open) dialog.showModal();
      area.focus();
    };
    overviewButton.addEventListener("click", showDialog);
    showsButton.addEventListener("click", showDialog);
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => focusOrigin?.focus());
    area.addEventListener("input", () => { fileVersion++; resetReview(); });
    file.addEventListener("change", async () => {
      const version = ++fileVersion;
      const selected = file.files?.[0];
      if (!selected) return;
      if (selected.size > 100000) {
        file.value = "";
        resetReview("Choose a schedule file under 100 KB.");
        return;
      }
      try {
        const content = await selected.text();
        if (version !== fileVersion) return;
        area.value = content;
        resetReview("File loaded. Review the schedule to check each row.");
      } catch (_error) {
        if (version === fileVersion) resetReview("The file could not be read. Try pasting its rows.");
      } finally {
        if (version === fileVersion) file.value = "";
      }
    });
    function selectedItems() {
      return planned.filter(item => item.check?.checked);
    }
    function updateStage() {
      const count = selectedItems().length;
      stage.disabled = !count;
      stage.textContent = count ? "Stage " + count + (count === 1 ? " show" : " shows") : "Stage selected shows";
    }
    form.addEventListener("submit", event => {
      event.preventDefault();
      resetReview();
      if (!state.catalog || state.busy || state.conflict) {
        feedback.textContent = "Reload the current catalog before importing.";
        return;
      }
      try {
        planned = planSchedule(area.value);
        snapshot = JSON.stringify(state.catalog);
      } catch (error) {
        feedback.textContent = error.message;
        feedback.focus();
        return;
      }
      const labels = { add: "Add", update: "Update", skip: "Skip", error: "Fix" };
      const counts = { add: 0, update: 0, skip: 0, error: 0 };
      for (const item of planned) {
        counts[item.kind]++;
        const row = makeElement("li", "owner-import-row");
        const copy = makeElement(item.record ? "label" : "div", "owner-import-line");
        if (item.record) {
          item.check = makeElement("input");
          item.check.type = "checkbox";
          item.check.checked = true;
          item.check.addEventListener("change", updateStage);
          copy.append(item.check);
        }
        const name = makeElement("span", "owner-import-row-copy");
        name.append(makeElement("strong", "", labels[item.kind] + " · Row " + item.line + " · " + item.label));
        if (item.details) name.append(makeElement("span", "", item.details));
        name.append(makeElement("span", "", item.reason));
        copy.append(name);
        row.dataset.importKind = item.kind;
        row.append(copy);
        list.append(row);
      }
      feedback.textContent = counts.add + " to add · " + counts.update + " to update · " + counts.skip + " skipped · " + counts.error + " to fix";
      editionOption.hidden = stage.hidden = !planned.some(item => item.record);
      updateStage();
      feedback.scrollIntoView({ block: "start" });
      feedback.focus({ preventScroll: true });
    });
    stage.addEventListener("click", () => {
      if (!state.catalog || state.busy || state.conflict || JSON.stringify(state.catalog) !== snapshot) {
        resetReview("The working catalog has changed. Review the schedule again.");
        return;
      }
      const chosen = selectedItems();
      if (!chosen.length) return;
      const working = clone(state.catalog);
      const collection = working[state.showKey];
      const locations = new Map(collection.map((record, index) => [record.id, index]));
      for (const item of chosen) {
        const index = locations.get(item.record.id);
        if (index === undefined) collection.push(item.record);
        else collection[index] = item.record;
      }
      if (editionBox.checked && editionFormChanged()) {
        feedback.textContent = "Save or discard the edition form, then review the import again.";
        feedback.focus();
        return;
      }
      if (editionBox.checked) {
        const dates = chosen.map(item => item.record.date).sort();
        working.edition.startDate = dates[0];
        working.edition.endDate = dates.at(-1);
        working.edition.label = dates.length === 1 || dates[0] === dates.at(-1)
          ? formatDate(dates[0]) : formatDate(dates[0]) + " – " + formatDate(dates.at(-1));
      }
      try { validateCatalog(working, state.revision); }
      catch (error) { feedback.textContent = error.message; feedback.focus(); return; }
      state.catalog = working;
      if (editionBox.checked) renderEdition();
      renderCatalog();
      area.value = "";
      resetReview();
      dialog.close();
      setStatus(chosen.length + (chosen.length === 1 ? " show staged." : " shows staged.") + " Review and publish when ready.");
    });
  }

  function submittedBandFields(item) {
    const data = {};
    for (const [key] of bandProfileFields) {
      const value = key === "photoUrl" ? profileText(item.uploadedPhotoUrl) || profileText(item[key]) : profileText(item[key]);
      if (value) data[key] = value;
    }
    return data;
  }

  function installBandProfileEditor(isInboxActive) {
    const dialog = makeElement("dialog", "modal owner-import-dialog owner-profile-dialog");
    dialog.setAttribute("aria-labelledby", "owner-profile-title");
    const head = makeElement("header", "owner-import-head");
    const title = makeElement("h2", "", "Review band profile");
    title.id = "owner-profile-title";
    const back = makeElement("button", "secondary-button", "Back");
    back.setAttribute("aria-label", "Back to inbox");
    back.type = "button";
    head.append(title, back);
    const form = makeElement("form", "owner-import-form owner-profile-form");
    form.noValidate = true;
    const entry = makeElement("div", "owner-import-entry");
    const name = makeElement("h3", "owner-profile-name");
    const context = makeElement("p", "", "Check the official link to make sure this is the right band. You can correct the proposed details before staging them.");
    const link = makeElement("a", "guide-link", "Open submitted official link");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const privateBox = makeElement("div", "owner-profile-private");
    const privateNote = makeElement("p", "owner-inbox-note");
    const preview = makeElement("button", "secondary-button", "Preview private photo");
    preview.type = "button";
    const previewNote = makeElement("p", "field-help", "This upload stays private unless you publish a profile that uses it.");
    const previewStatus = makeElement("p", "field-help");
    previewStatus.setAttribute("aria-live", "polite");
    const canvas = makeElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.hidden = true;
    privateBox.append(makeElement("strong", "", "Private to the inbox"), privateNote, preview, previewNote, previewStatus, canvas);
    const fieldset = makeElement("fieldset", "owner-profile-fields");
    fieldset.append(makeElement("legend", "", "Public fields"), makeElement("p", "field-help", "These are the only details staged for the guide. Review and click Publish to make them live."));
    const inputs = {};
    for (const [key, label, type, max] of bandProfileFields) {
      const id = "owner-band-" + key;
      const inputLabel = makeElement("label", "", label);
      inputLabel.htmlFor = id;
      const input = makeElement(type === "textarea" ? "textarea" : "input");
      if (type === "textarea") input.rows = 4;
      else input.type = type;
      input.id = id;
      input.maxLength = max;
      inputs[key] = input;
      fieldset.append(inputLabel, input);
    }
    const feedback = makeElement("p", "owner-import-feedback");
    feedback.setAttribute("role", "alert");
    const stage = makeElement("button", "primary-button", "Stage profile edits");
    stage.type = "submit";
    entry.append(name, context, link, privateBox, fieldset, feedback, stage);
    form.append(entry);
    dialog.append(head, form);
    document.body.append(dialog);
    let current = null, photoAbort = null;

    function error(message, field) {
      feedback.textContent = message;
      if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
    }

    function close() {
      photoAbort?.abort();
      dialog.close();
    }

    back.addEventListener("click", close);
    dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
    dialog.addEventListener("close", () => {
      current = null;
      privateNote.textContent = "";
      for (const input of Object.values(inputs)) input.value = "";
      canvas.hidden = true;
      canvas.width = canvas.height = 1;
    });
    form.addEventListener("input", event => {
      feedback.textContent = "";
      event.target.removeAttribute("aria-invalid");
    });
    preview.addEventListener("click", async () => {
      const review = current;
      if (!review || !review.item.uploadedPhotoUrl || !isInboxActive() || !dialog.open || photoAbort) return;
      const controller = photoAbort = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      preview.disabled = true;
      previewStatus.textContent = "Loading the private image…";
      try {
        const response = await adapter().request("/submissions/" + encodeURIComponent(String(review.item.id)) + "/photo", {
          headers: { Accept: "image/jpeg,image/png,image/webp", Authorization: "Bearer " + state.token },
          signal: controller.signal,
        });
        if (!response.ok || !/^image\/(jpeg|png|webp)(?:;|$)/i.test(response.headers.get("Content-Type") || "")) throw new Error("Unavailable image");
        const bitmap = await createImageBitmap(await response.blob());
        try {
          if (current !== review || !isInboxActive() || !dialog.open) return;
          const scale = Math.min(1, 720 / Math.max(bitmap.width, bitmap.height));
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          canvas.setAttribute("aria-label", profileText(inputs.photoAlt.value) || "Submitted band photo");
          canvas.hidden = false;
          previewStatus.textContent = "Private preview. Not published by this action.";
        } finally { bitmap.close(); }
      } catch (_error) {
        if (current === review && isInboxActive() && dialog.open) previewStatus.textContent = "The private photo could not load. Try again before approving it.";
      } finally {
        window.clearTimeout(timer);
        if (photoAbort === controller) photoAbort = null;
        if (current === review && dialog.open) preview.disabled = !canvas.hidden;
      }
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      const review = current;
      if (!review || !dialog.open || !isInboxActive() || state.busy || state.conflict) return;
      if (review.catalog !== state.catalog || review.revision !== state.revision) {
        error("The catalog changed while reviewing. Go back and reopen the profile.");
        return;
      }
      const profile = { artist: review.artist };
      for (const [key] of bandProfileFields) {
        const value = profileText(inputs[key].value);
        if (value) profile[key] = value;
        else delete profile[key];
      }
      const issue = bandProfileIssue(profile);
      if (issue) { error(issue[1], inputs[issue[0]]); return; }
      const working = clone(state.catalog);
      const profiles = working.bandProfiles || (working.bandProfiles = []);
      const index = profiles.findIndex(entry => bandProfileKey(entry.artist) === bandProfileKey(profile.artist));
      if (index < 0) profiles.push(profile);
      else if (changedFields(profiles[index], profile).length) profiles[index] = profile;
      try { validateCatalog(working, state.revision); }
      catch (problem) { error(problem.message); return; }
      state.catalog = working;
      renderCatalog();
      close();
      review.onStage(profile);
    });
    return {
      isOpen: () => dialog.open,
      open(item, onStage) {
        if (dialog.open || !isInboxActive() || !state.catalog || state.conflict) return;
        const existing = findBandProfile(state.catalog, item.artist);
        const artist = existing?.artist || profileText(item.artist);
        const submitted = submittedBandFields(item);
        current = { item, onStage, artist, catalog: state.catalog, revision: state.revision };
        name.textContent = artist || "Unnamed band";
        const official = isPublicHttpUrl(submitted.officialUrl) ? submitted.officialUrl : "";
        link.hidden = !official;
        if (official) link.href = official;
        else link.removeAttribute("href");
        privateBox.hidden = !item.notes && !item.uploadedPhotoUrl;
        privateNote.hidden = !item.notes;
        privateNote.textContent = profileText(item.notes);
        preview.hidden = previewNote.hidden = !item.uploadedPhotoUrl;
        preview.disabled = false;
        canvas.hidden = true;
        previewStatus.textContent = feedback.textContent = "";
        const newPhoto = submitted.photoUrl && submitted.photoUrl !== existing?.photoUrl;
        for (const [key] of bandProfileFields) {
          inputs[key].removeAttribute("aria-invalid");
          const relatedToPreviousPhoto = newPhoto && (key === "photoAlt" || key === "photoCredit");
          inputs[key].value = profileText(submitted[key]) || (relatedToPreviousPhoto ? "" : profileText(existing?.[key]));
        }
        dialog.showModal();
        dialog.scrollTop = 0;
        back.focus();
      },
    };
  }

  function installVenueInbox() {
    const trigger = makeElement("button", "secondary-button", "Venue & band inbox");
    trigger.id = "owner-submission-inbox-trigger";
    trigger.type = "button";
    desk("desk-add-show").parentElement.append(trigger);
    const dialog = makeElement("dialog", "modal owner-import-dialog owner-inbox-dialog");
    dialog.setAttribute("aria-labelledby", "owner-inbox-title");
    const layout = makeElement("div", "owner-inbox-layout");
    const top = makeElement("div", "owner-import-head");
    const title = makeElement("h2", "", "Submission inbox");
    title.id = "owner-inbox-title";
    const close = makeElement("button", "secondary-button", "Close");
    close.type = "button";
    top.append(title, close);
    const toolbar = makeElement("div", "owner-inbox-toolbar");
    const intro = makeElement("p", "", "Review venue requests and band profiles. Staging a submission does not publish it. Inbox notes are private.");
    const refresh = makeElement("button", "secondary-button", "Refresh");
    refresh.type = "button";
    toolbar.append(intro, refresh);
    const notice = makeElement("p", "owner-import-feedback");
    notice.setAttribute("aria-live", "polite");
    const list = makeElement("ul", "owner-import-review owner-inbox-list");
    layout.append(top, toolbar, notice, list);
    dialog.append(layout);
    document.body.append(dialog);
    let requests = [], activeLoad = 0, busy = false, ownerToken = "";
    const stagedBands = new Map();
    const activeRequests = () => requests.filter(item => item && !["processed", "dismissed"].includes(item.status));
    const bandEdit = installBandProfileEditor(() => dialog.open && state.token === ownerToken);

    function bandState(item) {
      const draft = findBandProfile(state.catalog, item.artist);
      const live = findBandProfile(state.publishedCatalog, item.artist);
      const staged = stagedBands.get(String(item.id));
      const submitted = submittedBandFields(item);
      const exactFields = bandProfileFields.filter(([key]) => submitted[key]);
      const liveMatches = live && draft && !changedFields(live, draft).length && (
        (staged && !changedFields(live, staged).length) ||
        (exactFields.length && exactFields.every(([key]) => live[key] === submitted[key]))
      );
      if (liveMatches) return { canProcess: true, label: "Published profile verified" };
      if (staged && draft && !changedFields(draft, staged).length)
        return { canProcess: false, label: "Staged in the draft · not published" };
      return { canProcess: false, label: "Needs approval" };
    }

    function reviewBand(item) {
      bandEdit.open(item, profile => {
        stagedBands.set(String(item.id), clone(profile));
        dialog.close();
        const updated = bandState(item).canProcess;
        setStatus(updated
          ? "That band profile already matches the published guide. Mark the request processed in the inbox."
          : "Band profile staged. Review and publish when ready. The inbox request is still open.");
      });
    }
    function copyRequest(item) {
      const venue = venues().filter(place =>
        place.id === item.venueId || scheduleName(place.name) === scheduleName(item.venueName));
      const url = String(item.sourceURL || item.sourceUrl || "");
      const artist = String(item.artist || "").trim();
      dialog.close();
      openEditor("show", "", { seed: {
        id: uniqueId("show"), title: artist, artist, venueId: venue.length === 1 ? venue[0].id : "",
        date: importDate(item.date), time: importTime(item.time), endTime: importTime(item.endTime),
        genres: "Live music", cover: "Not listed", summary: "", sourceStatus: "GRL guide",
        sourceNote: "", verifiedAt: "", sources: isPublicHttpUrl(url) ? [{ label: "Venue source", url }] : [],
      }});
      setStatus("Show form filled where possible. Check the details before saving. The inbox request is still open.");
    }
    async function markRequest(item, status) {
      if (busy || !state.token || !dialog.open) return;
      const band = item.kind === "band";
      if (band && status === "processed" && !bandState(item).canProcess) return;
      const token = state.token;
      const confirmed = await confirmAction({
        title: status === "processed" ? "Mark request processed?" : "Dismiss this request?",
        message: status === "processed"
          ? band ? "This closes the inbox request. The published band profile will not change."
            : "Do this after checking that the show has been handled. This does not publish or update a show."
          : band ? "This closes the band request. Any profile you already staged or published is kept."
            : "This closes the venue request without changing the guide.",
        label: status === "processed" ? "Mark processed" : "Dismiss request",
        danger: status === "dismissed",
      });
      if (!confirmed || token !== state.token || !dialog.open || busy ||
          (band && status === "processed" && !bandState(item).canProcess)) return;
      busy = true;
      render();
      try {
        await request("/submissions/" + encodeURIComponent(String(item.id)) + "/review", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        if (state.token !== token || !dialog.open) return;
        item.status = status;
        stagedBands.delete(String(item.id));
        notice.textContent = status === "processed" ? "Request marked processed." : "Request dismissed.";
      } catch (error) {
        if (state.token !== token || !dialog.open) return;
        notice.textContent = errorMessage(error);
      } finally {
        if (state.token === token && dialog.open) { busy = false; render(); refresh.focus(); }
      }
    }
    function render() {
      list.replaceChildren();
      refresh.disabled = busy;
      const pending = activeRequests();
      if (!pending.length && !busy) {
        list.append(makeElement("li", "owner-import-row", "No requests to review."));
        return;
      }
      for (const item of pending) {
        if (!/^[a-zA-Z0-9_-]+$/.test(String(item.id || ""))) continue;
        const band = item.kind === "band";
        const approval = band ? bandState(item) : null;
        const row = makeElement("li", "owner-import-row owner-inbox-row");
        row.append(makeElement("strong", "", String(item.artist || (band ? "Unnamed band" : "Unnamed show"))));
        if (band) {
          row.append(makeElement("p", "owner-listing-label", "Band profile · " + approval.label));
          const submitted = submittedBandFields(item);
          const summary = bandProfileFields.filter(([key]) => submitted[key]).map(([, label]) => label);
          if (summary.length) row.append(makeElement("p", "", "Proposed public fields: " + summary.join(", ") + "."));
        } else {
          row.append(makeElement("p", "", [
            item.venueName || "Venue not supplied", formatDate(item.date), showTimeLabel(item),
          ].filter(Boolean).join(" · ")));
        }
        if (item.receivedAt) {
          const stamp = new Date(item.receivedAt);
          if (!Number.isNaN(stamp.valueOf()))
            row.append(makeElement("p", "field-help", "Received " + new Intl.DateTimeFormat("en-US", {
              timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short",
            }).format(stamp) + " CT"));
        }
        if (item.notes) row.append(makeElement("p", "owner-inbox-note", "Private note: " + String(item.notes)));
        const url = String(item.sourceURL || item.sourceUrl || "");
        if (!band && isPublicHttpUrl(url)) {
          const link = makeElement("a", "guide-link", "Open submitted source");
          link.href = url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          row.append(link);
        }
        const actions = makeElement("div", "owner-import-buttons");
        const copy = makeElement("button", "primary-button", band ? "Review profile" : "Copy to show form");
        const done = makeElement("button", "secondary-button", "Mark processed");
        const dismiss = makeElement("button", "secondary-button", "Dismiss");
        copy.type = done.type = dismiss.type = "button";
        copy.disabled = done.disabled = dismiss.disabled = busy;
        if (band) {
          copy.disabled ||= state.conflict;
          done.disabled ||= !approval.canProcess || state.conflict;
        }
        copy.addEventListener("click", () => band ? reviewBand(item) : copyRequest(item));
        done.addEventListener("click", () => markRequest(item, "processed"));
        dismiss.addEventListener("click", () => markRequest(item, "dismissed"));
        actions.append(copy, done, dismiss);
        row.append(actions);
        list.append(row);
      }
    }
    async function loadInbox() {
      const version = ++activeLoad, token = state.token;
      if (!token || !dialog.open) return;
      busy = true;
      notice.textContent = "Loading submissions…";
      render();
      try {
        const payload = await request("/submissions");
        if (version !== activeLoad || token !== state.token || !dialog.open) return;
        if (!Array.isArray(payload.submissions)) throw new Error("Invalid submission inbox.");
        requests = payload.submissions;
        const count = activeRequests().length;
        notice.textContent = count + (count === 1 ? " request to review." : " requests to review.");
      } catch (error) {
        if (version !== activeLoad || token !== state.token || !dialog.open) return;
        requests = [];
        notice.textContent = error.status === 401 || error.status === 403
          ? "Log in again to open the inbox." : "The submission inbox could not load. Try refreshing.";
      } finally {
        if (version === activeLoad && token === state.token && dialog.open) { busy = false; render(); }
      }
    }
    trigger.addEventListener("click", () => {
      if (!state.catalog || !state.token || state.busy) return;
      if (state.token !== ownerToken) stagedBands.clear();
      ownerToken = state.token;
      requests = [];
      dialog.showModal();
      close.focus();
      loadInbox();
    });
    refresh.addEventListener("click", loadInbox);
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      activeLoad++;
      busy = false;
      requests = [];
      if (!elements.editorDialog.open && !bandEdit.isOpen()) trigger.focus();
    });
  }

  function installSocialCaption() {
    const trigger = makeElement("button", "desk-link", "Copy published lineup");
    trigger.type = "button";
    desk("desk-export").after(trigger);
    const dialog = makeElement("dialog", "modal owner-import-dialog");
    dialog.setAttribute("aria-labelledby", "owner-caption-title");
    const top = makeElement("div", "owner-import-head");
    const title = makeElement("h2", "", "Published lineup");
    title.id = "owner-caption-title";
    const close = makeElement("button", "secondary-button", "Close");
    close.type = "button";
    top.append(title, close);
    const box = makeElement("div", "owner-import-entry");
    const intro = makeElement("p", "", "Copy the next seven days from the published guide. Nothing posts to social media automatically.");
    const label = makeElement("label", "", "Caption");
    label.htmlFor = "owner-caption-text";
    const area = makeElement("textarea");
    area.id = "owner-caption-text";
    area.rows = 10;
    area.readOnly = true;
    const status = makeElement("p", "owner-import-feedback");
    status.setAttribute("aria-live", "polite");
    const copy = makeElement("button", "primary-button", "Copy caption");
    copy.type = "button";
    box.append(intro, label, area, status, copy);
    dialog.append(top, box);
    document.body.append(dialog);
    trigger.addEventListener("click", () => {
      if (!state.publishedCatalog || state.busy) return;
      const published = state.publishedCatalog;
      const today = localDate();
      const end = new Date(today + "T00:00:00Z");
      end.setUTCDate(end.getUTCDate() + 6);
      const endDate = end.toISOString().slice(0, 10);
      const dates = new Map();
      for (const show of [...(published.events || published.shows || [])].sort((a,b) => compareShowRecords(a,b,"soonest"))) {
        if (show.status === "cancelled" || show.date < today || show.date > endDate) continue;
        const venue = published.venues.find(place => place.id === show.venueId);
        if (!venue) continue;
        if (!dates.has(show.date)) dates.set(show.date, []);
        dates.get(show.date).push(showTimeLabel(show) + " · " + show.title + " at " + venue.name);
      }
      const url = new URL("../#guide", window.location.href).href;
      area.value = dates.size
        ? ["Live music in Grapevine", ...[...dates].map(([date, lines]) => formatDate(date) + "\n" + lines.join("\n")), "On the guide: " + url].join("\n\n")
        : "";
      status.textContent = dates.size ? "" : "No upcoming published shows in the next seven days.";
      copy.disabled = !dates.size;
      dialog.showModal();
      close.focus();
    });
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => trigger.focus());
    copy.addEventListener("click", async () => {
      area.focus();
      area.select();
      try {
        await window.navigator.clipboard.writeText(area.value);
        status.textContent = "Caption copied.";
      } catch (_error) {
        status.textContent = "Caption selected. Use your device’s Copy command.";
      }
    });
  }

  function installPublishedHistory() {
    const trigger = makeElement("button", "desk-link", "Published history");
    trigger.id = "owner-history-trigger";
    trigger.type = "button";
    desk("desk-export").after(trigger);
    const dialog = makeElement("dialog", "modal owner-import-dialog");
    dialog.setAttribute("aria-labelledby", "owner-history-title");
    const layout = makeElement("div", "owner-inbox-layout");
    const top = makeElement("div", "owner-import-head");
    const title = makeElement("h2", "", "Published history");
    title.id = "owner-history-title";
    const close = makeElement("button", "secondary-button", "Close");
    close.type = "button";
    top.append(title, close);
    const toolbar = makeElement("div", "owner-inbox-toolbar");
    toolbar.append(makeElement("p", "", "Undo a published change by restoring an earlier revision. It goes live immediately as a new revision. Nothing is deleted from history."));
    const message = makeElement("p", "owner-import-feedback");
    message.setAttribute("aria-live", "polite");
    const list = makeElement("ul", "owner-import-review owner-inbox-list");
    layout.append(top, toolbar, message, list);
    dialog.append(layout);
    document.body.append(dialog);
    let loading = 0;
    async function restore(entry) {
      if (!state.token || state.busy || state.conflict || hasChanges()) {
        message.textContent = "Publish or discard local draft changes, and reload the latest revision before restoring.";
        return;
      }
      const revision = state.revision, token = state.token;
      const approved = await confirmAction({
        title: "Restore revision " + entry.revision + "?",
        message: "This publishes the older catalog as a new revision. Public listings will change immediately.",
        label: "Restore and publish",
        danger: true,
      });
      if (!approved || !dialog.open || state.token !== token || state.revision !== revision || state.busy || state.conflict || hasChanges()) return;
      setBusy(true, "Restoring a published revision…");
      close.disabled = true;
      for (const button of list.querySelectorAll("button")) button.disabled = true;
      message.textContent = "Restoring revision " + entry.revision + "…";
      try {
        const payload = await request("/revisions/" + entry.revision + "/restore", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision }),
        });
        if (!Number.isInteger(payload.revision) || payload.revision <= revision)
          throw new ApiError(0, { reason: "invalid-revision" });
        validateCatalog(payload.catalog, payload.revision);
        useCatalog(payload);
        dialog.close();
        setStatus("Restored revision " + entry.revision + " as published revision " + state.revision + ".");
      } catch (error) {
        if (error.status === 409 || error.status === 412) {
          state.conflict = true;
          elements.conflictPanel.hidden = false;
          elements.conflictCopy.textContent = "The published catalog changed while you were reviewing history. Reload the latest version before restoring.";
          message.textContent = "History has changed. Close this window and reload the latest catalog before restoring.";
        } else {
          message.textContent = errorMessage(error) + " Reload the catalog to check the latest publication before retrying.";
        }
      } finally {
        close.disabled = false;
        setBusy(false);
      }
    }
    trigger.addEventListener("click", async () => {
      if (!state.token || !state.catalog || state.busy) return;
      const version = ++loading, token = state.token;
      list.replaceChildren();
      message.textContent = "Loading publication history…";
      dialog.showModal();
      close.focus();
      try {
        const payload = await request("/revisions");
        if (loading !== version || state.token !== token || !dialog.open) return;
        if (!Array.isArray(payload.revisions)) throw new Error("Invalid revision history.");
        const records = payload.revisions.filter(entry => Number.isInteger(entry?.revision) && entry.revision >= 0);
        const blocked = hasChanges() || state.conflict || state.busy;
        message.textContent = blocked
          ? "Finish or discard the working draft and reload if needed before restoring."
          : records.length ? "" : "No earlier publications are available.";
        for (const entry of records) {
          const row = makeElement("li", "owner-import-row owner-inbox-row");
          row.append(makeElement("strong", "", "Revision " + entry.revision + (entry.revision === state.revision ? " · Current" : "")));
          const date = new Date(entry.publishedAt || "");
          if (!Number.isNaN(date.valueOf())) row.append(makeElement("p", "", new Intl.DateTimeFormat("en-US", {
            timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short",
          }).format(date) + " CT"));
          if (entry.revision < state.revision) {
            const button = makeElement("button", "secondary-button", "Restore revision " + entry.revision);
            button.type = "button";
            button.disabled = blocked;
            button.addEventListener("click", () => restore(entry));
            row.append(button);
          }
          list.append(row);
        }
      } catch (error) {
        if (loading === version && state.token === token && dialog.open)
          message.textContent = error.status === 401 || error.status === 403
            ? "Log in again to view published history."
            : "Publication history could not load. Close this window and try again.";
      }
    });
    close.addEventListener("click", () => { if (!state.busy) dialog.close(); });
    dialog.addEventListener("cancel", event => { if (state.busy) event.preventDefault(); });
    dialog.addEventListener("close", () => { loading++; trigger.focus(); });
  }


  clearLegacyAccessKey();
  installScheduleImport();
  installVenueInbox();
  installSocialCaption();
  installPublishedHistory();
  window.GRLInstallCommerce?.({
    trigger: desk("desk-commerce"),
    getCatalog: () => state.publishedCatalog,
    isSignedIn: () => Boolean(state.token) && !elements.workspace.hidden,
    request,
  });
  const ownerBridge = Object.freeze({
    request,
    getCatalog: () => (state.catalog ? clone(state.catalog) : null),
    getPublishedCatalog: () => (state.publishedCatalog ? clone(state.publishedCatalog) : null),
    getState: () => ({
      revision: state.revision,
      changed: hasChanges(),
      conflict: state.conflict,
      busy: state.busy,
      signedIn: Boolean(state.token) && !elements.workspace.hidden,
    }),
    isSignedIn: () => Boolean(state.token) && !elements.workspace.hidden,
    isPublicHttpUrl,
    normalizeName: scheduleName,
    formatDate,
    formatTime,
    localDate,
    uniqueId,
    confirm: confirmAction,
    setStatus,
    setAlert: setWorkspaceAlert,
    selectTab,
    openShow: (id = "", seed = null) => openEditor("show", id, seed ? { seed } : {}),
    openVenue: (id = "") => openEditor("venue", id),
    stageCatalog(nextCatalog, message = "Changes staged. Publish when ready.") {
      if (!state.catalog || state.busy || state.conflict)
        throw new Error("The catalog is not ready for edits.");
      const next = clone(nextCatalog);
      next.revision = state.revision;
      validateCatalog(next, state.revision);
      state.catalog = next;
      renderCatalog();
      setStatus(message);
      return clone(state.catalog);
    },
    cancelShow: setShowCancellation,
    publish: publishCatalog,
    discard: discardCatalogDraft,
    reload: reloadLatest,
    replacePublished(payload) {
      useCatalog(payload);
      return clone(state.catalog);
    },
  });
  window.GRLOwnerBridge = ownerBridge;
  window.GRLInstallScout?.(ownerBridge);
  window.GRLInstallGuideExport?.({
    anchor: desk("desk-add-venue"),
    ...ownerBridge,
  });
  window.GRLInstallOperations?.({
    root: desk("operations-root"),
    ...ownerBridge,
  });
  window.GRLInstallReports?.({
    trigger: desk("owner-reports-trigger"),
    request,
    getCatalog: ownerBridge.getPublishedCatalog,
    isSignedIn: ownerBridge.isSignedIn,
  });
  desk("desk-change-list").before(makeElement("p", "field-help", "These are draft changes. They do not appear on the public guide until you publish them."));
  elements.loginForm.addEventListener("submit", signIn);
  elements.signIn.disabled = false;
  elements.showPassword?.addEventListener("change", () => {
    elements.password.type = elements.showPassword.checked ? "text" : "password";
  });
  elements.signOut.addEventListener("click", signOut);
  desk("draft-retry").addEventListener("click", () => draftSession?.flush());
  desk("draft-use-account").addEventListener("click", () => chooseDraft(false));
  desk("draft-use-local").addEventListener("click", () => chooseDraft(true));
  window.addEventListener("online", () => draftSession?.flush());
  elements.publish.addEventListener("click", publishCatalog);
  elements.reloadLatest.addEventListener("click", reloadLatest);
  elements.downloadDraft.addEventListener("click", downloadUnpublishedCopy);
  elements.addShow.addEventListener("click", () => {
    if (!venues().length) {
      setWorkspaceAlert("Add a venue before adding a show.");
      return;
    }
    openEditor("show");
  });
  elements.addVenue.addEventListener("click", () => openEditor("venue"));
  desk("scout-tab").addEventListener("click", () => selectTab("scout"));
  elements.showsTab.addEventListener("click", () => selectTab("shows"));
  elements.venuesTab.addEventListener("click", () => selectTab("venues"));
  elements.operationsTab.addEventListener("click", () => selectTab("operations"));
  elements.editionTab.addEventListener("click", () => selectTab("edition"));
  elements.showsTab.parentElement.addEventListener("keydown", handleTabKeys);
  elements.showSearch.addEventListener("input", renderShows);
  elements.showDateFilter.addEventListener("change", renderShows);
  for (const control of elements.showsPanel.querySelectorAll("[data-show-range]")) {
    control.addEventListener("click", () => {
      elements.showDateFilter.value = control.dataset.showRange;
      renderShows();
    });
  }
  elements.showVenueFilter.addEventListener("change", renderShows);
  elements.showSort.addEventListener("change", renderShows);
  elements.showFiltersClear.addEventListener("click", () =>
    clearShowFilters({ focus: true }),
  );
  elements.venueSearch.addEventListener("input", renderVenues);
  elements.venueSort.addEventListener("change", renderVenues);
  elements.venueFiltersClear.addEventListener("click", () =>
    clearVenueFilters({ focus: true }),
  );
  elements.editionForm.addEventListener("submit", applyEdition);
  elements.editionForm.addEventListener("input", (event) => {
    event.target.setCustomValidity("");
    event.target.removeAttribute("aria-invalid");
    setEditionError("");
    updateChangeState();
  });
  elements.showsList.addEventListener("click", handleRecordAction);
  elements.venuesList.addEventListener("click", handleRecordAction);
  elements.editorForm.addEventListener("submit", saveEditor);
  elements.editorForm.addEventListener("input", (event) => {
    event.target.setCustomValidity?.("");
    event.target.removeAttribute?.("aria-invalid");
    setEditorError("");
  });
  elements.editorCancel.addEventListener("click", requestEditorClose);
  elements.editorClose.addEventListener("click", requestEditorClose);
  elements.editorDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    requestEditorClose();
  });
  elements.confirmDialog.addEventListener("close", finishConfirmation);
  window.addEventListener("hashchange", clearLegacyAccessKey);
  window.addEventListener("beforeunload", (event) => {
    if (!editorDirty() && (draftSession?.protected ?? !hasChanges())) return;
    event.preventDefault();
    event.returnValue = "";
  });

  desk("overview-tab").addEventListener("click", () => selectTab("overview"));
  elements.workspace.addEventListener("click", event => {
    const tab = event.target.closest("[data-desk-tab]");
    if (tab) selectTab(tab.dataset.deskTab, true);
    const edit = event.target.closest("[data-desk-edit]");
    if (edit) openEditor("show", edit.dataset.deskEdit);
    const cancel = event.target.closest("[data-desk-cancel]");
    if (cancel) setShowCancellation(cancel.dataset.deskCancel, true);
    const restore = event.target.closest("[data-desk-restore]");
    if (restore) setShowCancellation(restore.dataset.deskRestore, false);
  });
  desk("desk-agenda-date").addEventListener("change", renderDeskAgenda);
  desk("desk-add-show").addEventListener("click", () => elements.addShow.click());
  desk("desk-add-venue").addEventListener("click", () => elements.addVenue.click());
  desk("desk-review-changes").addEventListener("click", () => desk("review-dialog").showModal());
  desk("desk-review-publish").addEventListener("click", () => {
    desk("review-dialog").close();
    publishCatalog();
  });
  desk("desk-export").addEventListener("click", downloadUnpublishedCopy);
  desk("desk-refresh").addEventListener("click", reloadLatest);
  desk("desk-discard").addEventListener("click", discardCatalogDraft);
  selectTab("overview");
})();
