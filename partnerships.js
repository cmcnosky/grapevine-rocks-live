(() => {
  "use strict";

  const PLAN_IDS = ["community", "featured", "premier"];
  const SERVICE_IDS = ["production", "sponsorship"];
  const defaults = Object.freeze({
    plans: Object.freeze([
      Object.freeze({
        id: "community",
        name: "Community",
        summary: "Partner badge in the guide",
        benefits: Object.freeze([
          "Venue profile",
          "Partner recognition in the twice-weekly music guides",
          "Regular music coverage",
        ]),
      }),
      Object.freeze({
        id: "featured",
        name: "Featured",
        summary: "One social post per month",
        benefits: Object.freeze([
          "All Community benefits",
          "One dedicated promotional social post per month",
          "Opportunities for a coordinated feature",
        ]),
      }),
      Object.freeze({
        id: "premier",
        name: "Premier",
        summary: "Two posts and priority placement",
        benefits: Object.freeze([
          "All Featured benefits",
          "Two dedicated promotional posts per month",
          "Priority placement and special campaign planning",
        ]),
      }),
    ]),
    services: Object.freeze([
      Object.freeze({
        id: "production",
        name: "Production and spotlights",
        summary: "Plan an owner interview, a behind-the-scenes feature, or coverage of a special event. Choose the filming, editing, and promotion your project needs. Paid media is a separate expense.",
        exampleLabel: "Guitar Joe at the Guitar Loft on Instagram",
        exampleUrl: "https://www.instagram.com/p/Dd7zZY7NKOb/",
      }),
      Object.freeze({
        id: "sponsorship",
        name: "Advertising and sponsorship",
        summary: "Explore a program placement, a social campaign, or an event sponsorship. Discuss placement, timing, and creative with GRL for your campaign.",
        exampleLabel: "Alister King on Real Bartenders on Instagram",
        exampleUrl: "https://www.instagram.com/reel/Df3BniVt2Sc/",
      }),
    ]),
  });

  const state = { plans: defaults.plans, services: defaults.services, customQuoteEnabled: true };
  const clean = (value, max = 300) => typeof value === "string" ? value.trim().slice(0, max) : "";
  const html = (value) => clean(String(value ?? ""), 4000).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
  const safeHttps = (value, stripeOnly = false) => {
    try {
      const url = new URL(clean(value, 1800));
      if (url.protocol !== "https:" || url.username || url.password) return "";
      if (stripeOnly && url.hostname !== "buy.stripe.com") return "";
      return url.href;
    } catch (_) {
      return "";
    }
  };
  const positiveCents = (value) => Number.isSafeInteger(value) && value > 0 && value < 100000000 ? value : 0;
  const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const formatPrice = (plan) => {
    const cents = positiveCents(plan.priceCents);
    if (!cents) return "";
    const interval = plan.interval === "month" ? " per month" : plan.interval === "year" ? " per year" : "";
    return dollars.format(cents / 100) + interval;
  };
  const normalizeBenefits = (benefits, fallback) => {
    if (!Array.isArray(benefits)) return fallback;
    const seen = new Set();
    const result = benefits.slice(0, 12).map(value => clean(value, 300)).filter(value => value && !seen.has(value.toLowerCase()) && seen.add(value.toLowerCase()));
    return result.length ? Object.freeze(result) : fallback;
  };
  const configuredById = (records, ids) => {
    const result = new Map();
    if (!Array.isArray(records)) return result;
    records.slice(0, 20).forEach(record => {
      const id = clean(record?.id, 40).toLowerCase();
      if (!ids.includes(id) || result.has(id)) return;
      result.set(id, record);
    });
    return result;
  };
  function consume(body) {
    const partnerships = body?.partnerships;
    const configuredPlans = configuredById(partnerships?.plans, PLAN_IDS);
    state.plans = defaults.plans.map(fallback => {
      const record = configuredPlans.get(fallback.id);
      if (!record) return fallback;
      if (record.active === false) return null;
      return Object.freeze({
        ...fallback,
        name: clean(record.name, 80) || fallback.name,
        summary: clean(record.summary, 240) || fallback.summary,
        benefits: normalizeBenefits(record.benefits, fallback.benefits),
        priceCents: positiveCents(record.priceCents),
        interval: ["month", "year", "one-time"].includes(record.interval) ? record.interval : "",
        checkoutUrl: safeHttps(record.checkoutUrl, true),
      });
    }).filter(Boolean);
    state.customQuoteEnabled = partnerships?.customQuoteEnabled !== false && partnerships?.customQuote !== false;

    const configuredServices = configuredById(body?.services, SERVICE_IDS);
    state.services = defaults.services.map(fallback => {
      const record = configuredServices.get(fallback.id);
      if (!record) return fallback;
      if (record.active === false) return null;
      return Object.freeze({
        ...fallback,
        name: clean(record.name, 100) || fallback.name,
        summary: clean(record.summary, 600) || fallback.summary,
        exampleLabel: clean(record.exampleLabel, 150) || fallback.exampleLabel,
        exampleUrl: safeHttps(record.exampleUrl) || fallback.exampleUrl,
        priceCents: positiveCents(record.priceCents),
        checkoutUrl: safeHttps(record.checkoutUrl, true),
      });
    }).filter(Boolean);
    return true;
  }
  const checkoutAction = (record, inquiryLabel) => {
    const price = formatPrice(record);
    if (record.checkoutUrl && price) {
      return `<a class="partner-action" href="${html(record.checkoutUrl)}" rel="external" data-checkout="${html(record.id)}">Choose ${html(record.name)}</a>`;
    }
    return `<a class="partner-action" href="#inquiry/${html(record.id)}">${html(inquiryLabel)}</a>`;
  };
  const priceMarkup = record => {
    const price = formatPrice(record);
    return price ? `<span class="partner-price"><strong>${html(price)}</strong></span>` : "";
  };
  const planTicket = plan => `
    <details class="partner-ticket partner-ticket--${html(plan.id)}">
      <summary>
        <span class="partner-ticket-title"><strong>${html(plan.name)}</strong><small>${html(plan.summary)}</small>${priceMarkup(plan)}</span>
        <span class="partner-ticket-stub" aria-hidden="true"><span class="partner-ticket-toggle"></span></span>
      </summary>
      <div class="partner-ticket-body">
        <ul>${plan.benefits.map(benefit => `<li>${html(benefit)}</li>`).join("")}</ul>
        ${checkoutAction(plan, `Ask about ${plan.name}`)}
      </div>
    </details>`;
  const comparison = plans => plans.length ? `
    <details class="partner-compare">
      <summary><span>${plans.length === 3 ? "Compare all three plans" : "Compare available plans"}</span><span aria-hidden="true">+</span></summary>
      <div class="partner-table-scroll" tabindex="0" role="region" aria-label="Venue plan comparison">
        <table>
          <thead><tr><th scope="col">Plan</th><th scope="col">Best for</th><th scope="col">What is included</th><th scope="col">Price</th></tr></thead>
          <tbody>${plans.map(plan => `<tr><th scope="row">${html(plan.name)}</th><td data-label="Best for">${html(plan.summary)}</td><td data-label="What is included"><ul>${plan.benefits.map(benefit => `<li>${html(benefit)}</li>`).join("")}</ul></td><td data-label="Price">${html(formatPrice(plan) || "Request a quote")}</td></tr>`).join("")}</tbody>
        </table>
      </div>
    </details>` : "";
  const placementDemo = () => `
    <section class="partner-placement" aria-labelledby="partner-placement-title">
      <div class="partner-placement-copy">
        <p class="partner-label">Example listing</p>
        <h3 id="partner-placement-title">A badge beside your venue</h3>
        <p>Partner venues receive a visible GRL partner badge on eligible listings. The badge recognizes their support; it does not determine listing order.</p>
      </div>
      <article class="partner-demo-card" aria-label="Example partner listing">
        <span class="partner-demo-date">FRI<br><strong>20</strong></span>
        <span><small>6:00 PM</small><strong>Live music at a participating venue</strong><span class="grl-partner-badge">GRL Partner</span></span>
      </article>
    </section>`;
  const serviceCard = service => `
    <article class="partner-project partner-project--${html(service.id === "production" ? "production" : "sponsor")}">
      <p class="partner-label">${service.id === "production" ? "For businesses and venues" : "For sponsors"}</p>
      <h3>${html(service.name)}</h3>
      <p>${html(service.summary)}</p>
      ${priceMarkup(service)}
      <a class="partner-example" href="${html(service.exampleUrl)}" rel="external">See ${html(service.exampleLabel)}</a>
      ${checkoutAction(service, service.id === "production" ? "Plan a project" : "Discuss sponsorship")}
    </article>`;

  function render() {
    const tickets = state.plans.map(planTicket).join("");
    const services = state.services.map(serviceCard).join("");
    return `<div class="partners-page">
      <header class="partner-intro">
        <div class="wrap">
          <p class="partner-label">Partnerships and production</p>
          <h1>Work with GRL</h1>
          <p class="partner-deck">Promote your shows, spotlight your business, or sponsor a local series.</p>
        </div>
      </header>
      <nav class="partner-subnav" aria-label="Partnership page">
        <div class="wrap"><button type="button" data-partner-target="partner-venues">Venue plans</button><button type="button" data-partner-target="partner-projects-title">Projects and sponsorships</button></div>
      </nav>
      <section class="partner-memberships" aria-labelledby="partner-venues">
        <div class="wrap">
          <h2 id="partner-venues">Venue partnership plans</h2>
          <p class="partner-section-intro">Any venue can <a href="#submit">submit a show</a>. Partners receive added recognition and promotion. Open a plan to see what it includes.</p>
          <div class="partner-ticket-grid">${tickets}</div>
          <div class="partner-plan-tools">${state.customQuoteEnabled ? '<a href="#inquiry/custom">Request a custom quote</a>' : ""}</div>
          ${comparison(state.plans)}
          ${placementDemo()}
        </div>
      </section>
      <section class="partner-projects" aria-labelledby="partner-projects-title">
        <div class="wrap">
          <h2 id="partner-projects-title">Projects and sponsorships</h2>
          <p class="partner-section-intro">Build a one-time story, campaign, or sponsorship around your business and audience.</p>
          <div class="partner-project-grid">${services}</div>
          <p class="partner-terms">GRL confirms scope, timing, deliverables, and payment terms before work begins. Paid advertising costs are separate.</p>
        </div>
      </section>
    </div>`;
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

  window.GRLPartners = Object.freeze({ render, ready });
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-partner-target]");
    if (!button) return;
    const target = document.getElementById(button.dataset.partnerTarget);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();
