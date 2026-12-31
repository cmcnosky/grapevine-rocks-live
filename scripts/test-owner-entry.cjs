// Run with node scripts/test-owner-entry.cjs. Every request is fulfilled locally or blocked.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("playwright-core")); }

const root = path.resolve(__dirname, "..");
const site = "https://grl.test";
const service = "https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site";
const now = new Date("2026-12-11T21:15:00Z"); // Friday afternoon in Grapevine
const today = "2026-12-11";
const venue = { id: "test-room", name: "Fixture Hall", address: "1 Fixture Way", url: "https://example.test/",
  features: [], description: "Synthetic venue" };
const sources = [{ label: "Fixture calendar", url: venue.url }];
const catalog = {
  schemaVersion: 1, revision: 5,
  edition: { label: "Test weekend", startDate: today, endDate: "2026-12-13", sourceCheckedDate: today },
  venues: [venue],
  shows: [{ id: "public-set", venueId: venue.id, artist: "Published Band", title: "Published Band",
    date: today, time: "19:00", genres: "Rock", cover: "Free", verifiedAt: today, sources }],
};
const scannedAt = now.getTime() / 1000;
const suggestion = { venueId: venue.id, time: "20:00", seen: scannedAt, sources };
const scout = { scannedAt, checks: [{ name: "Test scan", status: "ok", message: "Complete" }], items: [
  { ...suggestion, id: "undated", date: "", artist: "Undated Band" },
  { ...suggestion, id: "future", date: "2026-12-12", artist: "Draft Band" },
] };
const commerce = { version: 1, sponsor: null, features: [], venues: [], tickets: [], intake: {} };
const storefront = { version: 1, partnerships: { customQuote: true }, merch: { storeUrl: "", products: [] } };

// Check the rendered foreground against its nearest painted surface, since a
// shared theme can change an ancestor's background without changing the text.
async function expectLegible(page, selectors) {
  const results = await page.evaluate(selectors => {
    function luminance(rgb) {
      const channels = rgb.match(/[\d.]+/g).map(Number);
      if (channels.length !== 3) throw new Error("Expected opaque RGB, got " + rgb);
      const [r, g, b] = channels.map(c => c / 255).map(c =>
        c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
      return .2126 * r + .7152 * g + .0722 * b;
    }
    return selectors.map(selector => {
      const element = document.querySelector(selector);
      if (!element?.getClientRects().length) throw new Error("Missing visible " + selector);
      let surface = element;
      while (surface && getComputedStyle(surface).backgroundColor === "rgba(0, 0, 0, 0)") {
        surface = surface.parentElement;
      }
      const text = luminance(getComputedStyle(element).color);
      const paper = surface ? luminance(getComputedStyle(surface).backgroundColor) : 1;
      return [selector, (Math.max(text, paper) + .05) / (Math.min(text, paper) + .05)];
    });
  }, selectors);
  for (const [selector, ratio] of results) {
    assert.ok(ratio >= 4.5, selector + " has text contrast " + ratio.toFixed(2) + ":1");
  }
}

async function run() {
  const browser = await chromium.launch({
    headless: true, executablePath: process.env.GRL_CHROME_EXECUTABLE || undefined,
    args: ["--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND"],
  });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const errors = [], writes = [], inquiries = [];
    let saved = { version: 2, draft: null };
    const fixtures = {
      "/public/dispatch.json": {posts:[]}, "/public/catalog.json": catalog, "/public/monetization.json": commerce, "/public/storefront.json": storefront,
      "/owner/catalog": { revision: catalog.revision, catalog }, "/owner/scout": scout, "/owner/channels": {channels:[{platform:"Threads",state:"public",checked:scannedAt},{platform:"Instagram",state:"public",checked:scannedAt}]}, "/owner/proposals": {proposals:[]},
      "/owner/submissions": { submissions: [] }, "/owner/commerce-requests": { requests: [] },
      "/owner/commerce": commerce, "/owner/storefront": storefront,
    };
    const headers = { "Access-Control-Allow-Origin": site, "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS" };

    // No network passthrough, no shared browser profile, and no server listening on a port.
    await context.route("**/*", route => {
      const req = route.request();
      const { origin, pathname } = new URL(req.url());
      const method = req.method();
      if (origin === site && method === "GET") {
        if (pathname === "/crew-posts.json" || pathname === "/gary-posts.json") return route.fulfill({json:[]});
        const file = path.resolve(root, "." + pathname + (pathname.endsWith("/") ? "index.html" : ""));
        if (file.startsWith(root + path.sep) && /\.(html|css|js|png|webp|jpe?g|svg|woff2?|ico)$/i.test(file)
            && fs.existsSync(file)) return route.fulfill({ path: file });
      }
      if (origin === service) {
        const reply = json => route.fulfill({ headers, json });
        if (method === "OPTIONS") return route.fulfill({ status: 204, headers });
        if (method === "POST" && pathname === "/public/commerce-requests") {
          inquiries.push(req.postDataJSON());
          return reply({ status: "received" });
        }
        if (method !== "GET") writes.push(method + " " + pathname);
        if (pathname === "/owner/login" && method === "POST") return reply({ token: "synthetic-session" });
        if (pathname.startsWith("/owner/") && req.headers().authorization !== "Bearer synthetic-session") {
          errors.push("Missing fixture session at " + pathname);
          return route.abort();
        }
        if (method === "GET" && fixtures[pathname]) return reply(fixtures[pathname]);
        if (pathname === "/owner/logout" && method === "POST") return reply({});
        if (pathname === "/owner/draft") {
          if (method === "GET") return reply(saved);
          if (method === "PUT" && req.postDataJSON().version === saved.version) {
            saved = { version: saved.version + 1, draft: req.postDataJSON().draft };
            return reply(saved);
          }
        }
      }
      errors.push("Blocked unexpected request: " + method + " " + pathname);
      return route.abort();
    });

    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    page.setDefaultTimeout(6000);
    await page.clock.setFixedTime(now);
    const find = selector => page.locator(selector);
    const noCheckout = async () => {
      assert.equal(await find('a[href*="stripe.com"], [data-checkout], .product-buy, .external-store').count(), 0);
    };
    await page.goto(site + "/");
    await page.getByText("Published Band", { exact: false }).first().waitFor();
    await find('footer a[href="#partners"]').click();
    await find('main a[href="#inquiry/custom"]').first().waitFor();
    await noCheckout();
    await find('main a[href="#inquiry/custom"]').first().click();
    await find("#inquiry-form").waitFor();
    assert.equal(await find("#service").inputValue(), "custom");
    await noCheckout();
    assert.equal(await find("#sponsor-interest").isVisible(), false);
    await find('.mast-shortcuts a[href="#tv"]').click();
    await find(".ed-episode-name").first().waitFor();
    assert.deepEqual(await find(".ed-episode-name, .tv-page .channel").evaluateAll(nodes => nodes.map(a => a.hash)),
      ["#series/real-bartenders", "#series/late-night-lauren", "#series/garys-rock-run", "#series/melissa-on-main",
        "#series/party-like-kelly", "#series/band-of-the-month"]);
    await find('.ed-episode-name[href="#series/late-night-lauren"]').click();
    await find('a[href="#inquiry/sponsorship/late-night-lauren"]').click();
    await find("#sponsor-show").waitFor();
    assert.equal(await find("#sponsor-show").inputValue(), "Late Night Lauren");
    await find("#sponsor-scope").selectOption({label:"One episode"});
    await find("#service").selectOption("production");
    assert.equal(await find("#sponsor-interest").isVisible(), false);
    assert.equal(await find("#project").getAttribute("maxlength"), "900");
    await find("#project").fill("a".repeat(900));
    await find("#service").selectOption("sponsorship");
    assert.equal(await find("#project").evaluate(field => field.checkValidity()), false);
    assert.equal((await find("#project").inputValue()).length, 900);
    await find("#project").fill("Fall concert");
    await find('#inquiry-form [name="place"]').fill("Example venue");
    await find('#inquiry-form [name="name"]').fill("Example Person");
    await find('#inquiry-form [name="email"]').fill("inquiry@example.org");
    await find('#inquiry-form [name="permission"]').check();
    await find('#inquiry-form button[type="submit"]').click();
    await find("#inquiry-status h2").waitFor();
    assert.equal(inquiries.length, 1);
    assert.equal(inquiries[0].details, "Late Night Lauren · One episode\nFall concert");
    assert.equal(inquiries[0].service, "sponsorship");
    console.log("PASS Flagship order, sponsor form selection, length limits and offline receipt.");
    await find('footer a[href="shop/"]').click();
    await find("#merch-feature").waitFor();
    assert.equal(await page.evaluate(() => window.GRLStorefrontData.ready), true);
    await noCheckout();
    console.log("PASS Partner inquiries and merchandise stay checkout-free with empty payment settings.");

    await find('footer a[href="../#home"]').click();
    await find(".menu-toggle").click();
    await find('#primary a[href="login/"]').click();
    async function signIn() {
      await find("#login-form").waitFor();
      assert.ok(await find("#workspace").isHidden());
      await find("#username").fill("fixture-owner");
      await find("#password").fill("synthetic-password");
      await find("#sign-in").click();
      await find("#overview-panel").waitFor();
      assert.equal(await find("#password").inputValue(), "");
    }
    await signIn();
    for (const width of [1260, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await expectLegible(page, [
        "#workspace-title", "#change-state", "#shows-tab", ".desk-agenda h2", ".agenda-date",
        ".desk-show-time", ".desk-show-name strong", ".desk-show-name span", "[data-desk-edit]",
        ".desk-cancellation-link", ".desk-add h2", "#desk-review-status",
      ]);
    }
    await find("[data-desk-edit]").first().click();
    await find("#editor-save").waitFor();
    await expectLegible(page, ["#editor-save", "#editor-action-note"]);
    await find("#editor-cancel").click();
    console.log("PASS Schedule, tabs, editing actions and sidebar meet text contrast requirements.");
    for(const [name,copy] of [["Homepage & TV","Homepage feature"],["Social feeds","Public feed"],["Private packages","Package title"],["Quick start","Change a show"]]){
      await page.getByRole("button",{name,exact:true}).click();
      await find(".ed-desk").getByText(copy,{exact:false}).first().waitFor();
      if(name==="Social feeds")assert.doesNotMatch(await find(".ed-desk").innerText(),/threads/i);
      await find(".ed-desk").getByRole("button",{name:"Close"}).click();
    }
    assert.ok(await find("#publish").isDisabled());
    for (const tab of ["shows", "venues", "edition", "operations", "overview"]) {
      await find("#" + tab + "-tab").click();
      await find("#" + tab + "-panel").waitFor();
    }
    await find("#desk-commerce").click();
    await page.getByRole("button", { name: "Site settings" }).click();
    const approval = find('.rev-settings input[name="confirmApproved"]');
    await approval.waitFor();
    await expectLegible(page, [".rev-controls [aria-pressed=true]", ".rev-settings h3",
      ".rev-settings .rev-help", ".rev-settings .primary-button"]);
    assert.equal(await approval.isChecked(), false);
    await find(".rev-dialog").getByRole("button", { name: "Close" }).click();
    assert.deepEqual(writes, ["POST /owner/login"]);
    console.log("PASS Mobile login, owner tabs, and unchecked commercial approval.");

    await find("#scout-tab").click();
    const undated = find(".sc-list article").filter({ hasText: "Undated Band" });
    await undated.getByText(/Confirm date/).waitFor();
    assert.equal(await undated.getByRole("button", { name: "Approve for draft" }).count(), 0);
    await find(".sc-list article").filter({ hasText: "Draft Band" }).getByRole("button", { name: "Approve for draft" }).click();
    await find("#draft-status").filter({ hasText: /saved to your account/i }).waitFor();
    assert.deepEqual(saved.draft.catalog.shows.map(show => show.id), ["public-set", "show-future"]);
    await find("#overview-tab").click();
    await find("#desk-review-changes").click();
    assert.match(await find("#desk-change-list").innerText(), /Draft Band/);
    assert.ok(await find("#desk-review-publish").isEnabled());
    await find("#review-dialog").getByRole("button", { name: "Close" }).click();

    await find("#owner-guide-export-trigger").click();
    await find(".grl-guide-readiness:not(.is-checking)").waitFor();
    assert.match(await find(".grl-guide-readiness-state").innerText(), /Manual check before sharing/);
    assert.match(await find(".grl-guide-readiness-copy").innerText(), /Sat, Dec 12.*Sun, Dec 13/);
    // Encoding the full 2x guide PNG can take longer than an ordinary UI action.
    const preview = find(".grl-guide-slides figure img").first();
    await preview.waitFor({ timeout: 15000 });
    await preview.evaluate(image => image.decode());
    assert.ok(await page.getByRole("button", { name: "Download all PNGs" }).isEnabled());
    await find("#grl-guide-tab-caption").click();
    const caption = await find("#grl-guide-caption").inputValue();
    assert.match(caption, /Published Band/);
    assert.doesNotMatch(caption, /Draft Band|Undated Band/);
    await find("#grl-guide-tab-coverage").click();
    assert.equal(await find(".grl-guide-day-alerts li").count(), 2);
    await find(".grl-guide-studio").getByRole("button", { name: "Close" }).click();
    console.log("PASS Undated entry held for review, dated entry drafted, published-only caption and coverage warnings.");

    await find("#sign-out").click();
    // A different older draft must be recoverable, with no automatic publish or deletion.
    saved.draft.revision--;
    saved.draft.catalog.revision--;
    // A read-only owner snapshot can contain records the public guide must never promote.
    const excluded = [{ approved: false }, { status: "pending" }, { draft: true }, { confirmed: false },
      { published: false }, { status: "cancelled" }, { status: "tentative" }];
    const hiddenRows = excluded.map((flags, i) => ({
      ...catalog.shows[0], id: "held-" + i, title: "Held " + i, artist: "Held " + i, ...flags,
      date: i % 2 ? "2026-12-12" : "2026-12-13", sources: [{ label: "Held source", url: "https://example.test/held" }],
    }));
    const complete = ["scheduled", "approved", "confirmed"].map((status, i) => ({
      ...catalog.shows[0], id: "next-" + i, date: "2026-12-" + (18 + i), status,
    }));
    fixtures["/owner/catalog"].catalog = { ...catalog, shows: [...catalog.shows, ...hiddenRows, ...complete] };
    await signIn();
    await find("#download-draft").waitFor();
    assert.ok(await find("#publish").isDisabled());
    await find("#owner-guide-export-trigger").click();
    await find("#grl-guide-tab-caption").click();
    assert.doesNotMatch(await find("#grl-guide-caption").inputValue(), /Held/);
    await find("#grl-guide-tab-coverage").click();
    assert.equal(await find(".grl-guide-day-alerts li").count(), 2);
    assert.doesNotMatch(await find(".grl-guide-coverage-list").innerText(), /Held source/);
    await find("#grl-guide-start").fill("2026-12-18");
    await find(".grl-guide-readiness.is-ready").waitFor();
    assert.equal(await find(".grl-guide-day-alerts li").count(), 0);
    await find(".grl-guide-studio").getByRole("button", { name: "Close" }).click();
    console.log("PASS A fresh scan warns about missing dates and only approved listings count toward coverage.");
    await find("#sign-out").click();
    await find('#login-form a[href="../#guide"]').click();
    await find('[data-event-id="public-set"]').first().waitFor();
    assert.doesNotMatch(await find("main").innerText(), /Draft Band|Undated Band/);
    assert.deepEqual(writes, ["POST /owner/login", "PUT /owner/draft", "POST /owner/logout", "POST /owner/login", "POST /owner/logout"]);
    assert.equal(inquiries.length, 1);
    assert.deepEqual(errors, []);
    console.log("PASS Older draft protected, public guide isolated, no unexpected requests or page errors.");
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
