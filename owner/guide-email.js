(() => {
  "use strict";

  const origin = "https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site";
  const baseApi = window.GRL_OWNER_API;
  if (baseApi?.request) {
    window.GRL_OWNER_API = Object.freeze({
      request(path, options = {}) {
        if (path === "/subscribers") {
          return fetch(origin + "/owner/subscribers", {
            ...options,
            credentials: "omit",
            cache: "no-store",
            referrerPolicy: "no-referrer",
            redirect: "error",
          });
        }
        return baseApi.request(path, options);
      },
    });
  }

  const previousInstaller = window.GRLInstallOperations;
  if (typeof previousInstaller !== "function") return;

  const make = (tag, className = "", text = "") => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const csvValue = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  };

  window.GRLInstallOperations = (api) => {
    previousInstaller(api);
    const grid = api.root?.querySelector(".operations-grid");
    if (!grid || grid.querySelector("[data-guide-email-card]")) return;

    const card = make("details", "operations-card operations-card--pink");
    card.dataset.guideEmailCard = "";
    const summary = make("summary", "operations-card-summary");
    const summaryCopy = make("span", "operations-card-summary-copy");
    summaryCopy.append(make("strong", "", "Guide email list"), make("span", "", "Unlock, review and export subscribers"));
    const toggle = make("span", "operations-card-summary-toggle");
    toggle.setAttribute("aria-hidden", "true");
    const heading = make("h3", "operations-card-title");
    heading.append(summaryCopy, toggle);
    summary.append(heading);
    const copy = make("p", "operations-card-copy", "Use the separate subscriber key to view requests, export a CSV or remove an address. The export includes unconfirmed requests. Only confirmed addresses are eligible for guide delivery.");
    const status = make("p", "operations-status", "Subscriber list locked");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const unlockForm = make("form", "operations-actions");
    unlockForm.autocomplete = "on";
    const keyLabel = make("label");
    const keyText = make("span", "", "Subscriber access key");
    const keyInput = make("input");
    keyInput.type = "password";
    keyInput.name = "grl-subscriber-access-key";
    keyInput.autocomplete = "current-password";
    keyInput.spellcheck = false;
    keyInput.required = true;
    keyInput.inputMode = "text";
    keyInput.setAttribute("aria-describedby", "grl-subscriber-key-help");
    keyLabel.append(keyText, keyInput);
    const keyHelp = make("span", "operations-help", "This key is separate from the editor login and is cleared after 10 minutes or when you sign out.");
    keyHelp.id = "grl-subscriber-key-help";
    keyLabel.append(keyHelp);
    const view = make("button", "primary-button", "Unlock subscribers");
    const exportButton = make("button", "secondary-button", "Export CSV");
    view.type = "submit";
    exportButton.type = "button";
    exportButton.disabled = true;
    unlockForm.append(keyLabel, view);
    const list = make("ul", "operations-compact-list");
    card.append(summary, copy, unlockForm, exportButton, status, list);
    grid.insertBefore(card, grid.children[3] || null);
    let records = [];
    let accessKey = "";
    let resetTimer = 0;

    const resetAccess = (message = "Subscriber list locked") => {
      window.clearTimeout(resetTimer);
      resetTimer = 0;
      accessKey = "";
      records = [];
      keyInput.value = "";
      list.replaceChildren();
      exportButton.disabled = true;
      view.disabled = false;
      view.textContent = "Unlock subscribers";
      status.textContent = message;
    };
    const renewAccess = () => {
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => resetAccess("Subscriber access locked after 10 minutes. Enter the key again."),10*60*1000);
    };

    const render = () => {
      list.replaceChildren();
      for (const record of records.slice(0, 50)) {
        const item = make("li");
        const details = make("span", "", record.email + " · " + (record.mailStatus || "Unconfirmed"));
        const requested = new Date(record.requestedAt);
        if (!Number.isNaN(requested.valueOf())) details.append(document.createTextNode(" · " + requested.toLocaleDateString()));
        const remove = make("button", "secondary-button", "Remove");
        remove.type = "button";
        remove.setAttribute("aria-label", "Remove " + record.email);
        remove.addEventListener("click", async () => {
          if (!window.confirm("Remove this address from the GRL guide list?")) return;
          if (!accessKey) {
            resetAccess("Subscriber access expired. Enter the key again.");
            keyInput.focus();
            return;
          }
          remove.disabled = true;
          try {
            await api.request("/subscribers", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: record.email, accessKey }) });
            records = records.filter((entry) => entry.email !== record.email);
            status.textContent = `${records.length} active subscription request${records.length === 1 ? "" : "s"}`;
            exportButton.disabled = records.length === 0;
            render();
            renewAccess();
          } catch (_error) {
            resetAccess("Subscriber access was reset. Enter the key and try again.");
            keyInput.focus();
          }
        });
        item.append(details, remove);
        list.append(item);
      }
      if (records.length > 50) list.append(make("li", "", `${records.length - 50} more available in the CSV export`));
    };

    const load = async () => {
      if (!api.isSignedIn()) {
        resetAccess("Log in to unlock the private email list.");
        status.textContent = "Log in to view the private email list.";
        return false;
      }
      const candidate = keyInput.value.trim() || accessKey;
      if (!candidate) {
        keyInput.reportValidity();
        keyInput.focus();
        return false;
      }
      view.disabled = true;
      status.textContent = "Unlocking…";
      try {
        const payload = await api.request("/subscribers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accessKey: candidate }) });
        accessKey = candidate;
        records = Array.isArray(payload.subscribers) ? payload.subscribers : [];
        status.textContent = `${records.length} active subscription request${records.length === 1 ? "" : "s"}`;
        exportButton.disabled = records.length === 0;
        render();
        renewAccess();
        return true;
      } catch (_error) {
        resetAccess("Subscriber key not accepted.");
        keyInput.focus();
        return false;
      } finally {
        view.disabled = false;
        if (accessKey) view.textContent = "Refresh subscribers";
      }
    };

    unlockForm.addEventListener("submit", (event) => {
      event.preventDefault();
      load();
    });
    exportButton.addEventListener("click", async () => {
      if (!accessKey) {
        resetAccess("Subscriber access expired. Enter the key again.");
        keyInput.focus();
        return;
      }
      if (!records.length) return;
      const rows = [["Email", "Source", "Consent recorded", "Requested", "Last updated", "Email status", "Confirmed at"], ...records.map((record) => [record.email, record.source, record.consentAt, record.requestedAt, record.updatedAt, record.mailStatus || "Unconfirmed", record.confirmedAt || ""])];
      const csv = rows.map((row) => row.map(csvValue).join(",")).join("\r\n") + "\r\n";
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `grl-guide-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      renewAccess();
    });
    window.addEventListener("grl-owner-session", (event) => {
      if (event.detail?.signedIn === false) resetAccess("Subscriber list locked");
    });
    window.addEventListener("pagehide", () => {
      window.clearTimeout(resetTimer);
      accessKey = "";
      records = [];
    });
  };
})();
