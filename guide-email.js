(() => {
  "use strict";

  const endpoint = "https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/public/guide-subscriptions";
  const storageKey = "grl-guide-email-subscription-v1";
  const sources = new Set(["home", "guide", "updates", "other"]);
  let sequence = 0;
  let sessionRecord;
  async function post(url, options) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      const payload = await response.json();
      return {response, payload};
    } catch {
      throw new Error("We couldn’t confirm the change. Check your connection and try again.");
    } finally { clearTimeout(timer); }
  }

  const escape = (value) => String(value).replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character]);
  const saved = () => {
    if (sessionRecord !== undefined) return sessionRecord;
    try {
      const record = JSON.parse(localStorage.getItem(storageKey) || "null");
      return record && /^[a-f0-9]{64}$/.test(record.token || "") && typeof record.email === "string" ? record : null;
    } catch (_error) {
      return null;
    }
  };
  const requestId = () => {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const text = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${text.slice(0, 8)}-${text.slice(8, 12)}-${text.slice(12, 16)}-${text.slice(16, 20)}-${text.slice(20)}`;
  };
  const sourceFor = (value) => sources.has(value) ? value : "other";

  function form(options = {}) {
    const settings = typeof options === "string" ? { source: options } : options;
    const id = `grl-guide-email-${++sequence}`;
    const source = sourceFor(settings?.source);
    const record = settings?.renew ? null : saved();
    const management = record ? `
      <div class="grl-email-manage" data-grl-email-manage>
        <p><strong>Signup request made on this browser.</strong> Use the original browser to withdraw.</p>
        <button class="grl-email-text-button" type="button" data-grl-email-renew>Sign up again</button>
        <button class="grl-email-text-button" type="button" data-grl-email-withdraw>Remove my email</button>
      </div>` : "";
    return `
      <section class="grl-email" aria-labelledby="${id}-title">
        <div class="grl-email-copy">
          <div>
            <p class="grl-email-kicker">GRL by email</p>
            <h2 id="${id}-title">Live Music Guide</h2>
            <p>Sign up for the weekday and weekend editions.</p>
          </div>
          <a class="grl-editions" href="#series/live-music-guide">
            <span aria-hidden="true">
              <img src="assets/series/DeQ9vHUtQfw.webp" alt="" loading="lazy" width="74" height="96">
              <img src="assets/series/Df6zjpSFMKI.webp" alt="" loading="lazy" width="74" height="96">
            </span>
            Past editions →
          </a>
        </div>
        ${record ? management : `<form class="grl-email-form" data-grl-email-signup data-source="${escape(source)}" novalidate>
          <div class="grl-email-fields">
            <label>Email address
              <input type="email" name="email" autocomplete="email" inputmode="email" maxlength="254" required>
            </label>
            <label>Confirm email
              <input type="email" name="confirmEmail" autocomplete="off" inputmode="email" maxlength="254" required>
            </label>
            <label class="grl-email-trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
            <label class="grl-email-consent"><input type="checkbox" name="permission" required> Email me the GRL Live Music Guide and related GRL updates. I can withdraw at any time.</label>
            <button type="submit">Join the list</button>
          </div>
          <p class="grl-email-status" role="status" aria-live="polite"></p>
        </form>`}
      </section>`;
  }

  function successPanel(formNode, enabled) {
    const panel = document.createElement("div");
    panel.className = "grl-email-success";
    const title = document.createElement("strong");
    title.textContent = "Thanks for your request.";
    const copy = document.createElement("p");
    copy.textContent = enabled ? "New signup? Check your inbox and confirm within 48 hours. A repeat request won’t undo an opt-out." : "Delivery is paused. Once it starts, sign up again to get a confirmation link. A repeat request won’t undo an opt-out.";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "grl-email-text-button";
    remove.dataset.grlEmailWithdraw = "";
    remove.textContent = "Remove my email";
    panel.append(title, copy, remove);
    panel.setAttribute("role", "status");
    formNode.replaceWith(panel);
  }

  async function submitSignup(formNode) {
    const status = formNode.querySelector(".grl-email-status");
    const button = formNode.querySelector("button[type=submit]");
    const data = new FormData(formNode);
    const email = String(data.get("email") || "").trim().toLowerCase();
    const confirmEmail = String(data.get("confirmEmail") || "").trim().toLowerCase();
    if (!formNode.checkValidity()) {
      formNode.reportValidity();
      return;
    }
    if (email !== confirmEmail) {
      formNode.elements.confirmEmail.focus();
      status.textContent = "Enter the same email address twice.";
      status.dataset.error = "true";
      return;
    }
    if (button.disabled) return;
    const id = formNode.dataset.lastEmail === email ? formNode.dataset.requestId : requestId();
    formNode.dataset.lastEmail = email;
    formNode.dataset.requestId = id;
    button.disabled = true;
    status.dataset.error = "false";
    status.textContent = "Saving your request…";
    try {
      const {response, payload} = await post(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        body: JSON.stringify({
          email,
          confirmEmail,
          requestId: id,
          source: sourceFor(formNode.dataset.source),
          permission: data.get("permission") === "on",
          website: String(data.get("website") || ""),
        }),
      });
      if (!response.ok || payload.status !== "requested" || !/^[a-f0-9]{64}$/.test(payload.token || "")) throw new Error(payload.error || "Reload the page to start a new subscription request.");
      const original = saved();
      sessionRecord = original?.email === email ? original : {email, token: payload.token};
      try { localStorage.setItem(storageKey, JSON.stringify(sessionRecord)); } catch (_error) { /* The request is still stored privately on the server. */ }
      successPanel(formNode, payload.confirmationEnabled === true);
    } catch (error) {
      status.textContent = error.message || "The request could not be saved. Try again.";
      status.dataset.error = "true";
      button.disabled = false;
    }
  }

  async function withdraw(button) {
    const record = saved();
    const host = button.closest(".grl-email");
    if (!record) {
      button.disabled = true;
      button.textContent = "No saved subscription on this browser";
      return;
    }
    button.disabled = true;
    button.textContent = "Removing…";
    try {
      const {response, payload} = await post(endpoint + "/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        body: JSON.stringify(record),
      });
      if (!response.ok || payload.status !== "withdrawn") throw new Error(payload.error || "The address could not be removed.");
      sessionRecord = null;
      try { localStorage.removeItem(storageKey); } catch (_error) { /* No action needed. */ }
      const message = document.createElement("p");
      message.className = "grl-email-removed";
      message.setAttribute("role", "status");
      message.textContent = "Your email was removed from the GRL guide list.";
      if (host) host.replaceChildren(message);
    } catch (error) {
      button.disabled = false;
      button.textContent = "Remove my email";
      const status = host?.querySelector(".grl-email-status") || document.createElement("p");
      status.className = "grl-email-status";
      status.dataset.error = "true";
      status.textContent = error.message || "The address could not be removed. Try again.";
      if (host && !status.isConnected) host.append(status);
    }
  }

  document.addEventListener("submit", (event) => {
    const formNode = event.target.closest?.("[data-grl-email-signup]");
    if (!formNode) return;
    event.preventDefault();
    submitSignup(formNode);
  });
  document.addEventListener("click", (event) => {
    const renew=event.target.closest?.("[data-grl-email-renew]");
    if(renew){
      const host=renew.closest(".grl-email");
      const replacement=document.createElement("div");
      replacement.innerHTML=form({renew:true,source:"other"});
      host.replaceWith(replacement.firstElementChild);
      return;
    }
    const button = event.target.closest?.("[data-grl-email-withdraw]");
    if (button) withdraw(button);
  });

  window.GRLEmail = Object.freeze({ form });
})();
