// Offline browser regression. Every request is served from disk, mocked or blocked.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("playwright-core")); }
const root = path.resolve(__dirname, "..");
const base = "https://grl.test/";
const catalog = {
  schemaVersion: 1, revision: 1,
  edition: { startDate: "2026-12-14", endDate: "2026-12-17", label: "Test week", sourceCheckedDate: "2026-12-14" },
  venues: [{
    id: "fixture-venue", name: "Fixture venue", address: "Grapevine, TX",
    url: "https://venue.test/", description: "Test venue", features: [],
  }],
};
function listing(id, extra = {}) {
  return {
    id, title: id, artist: id, venueId: "fixture-venue", date: "2026-12-15", time: "19:00",
    genres: "Live music", cover: "Not listed", sources: [{ label: "Test source", url: "https://venue.test/" }],
    ...extra,
  };
}
catalog.edition.notices = [
  { date: "2026-12-15", venueId: "fixture-venue", title: "No open jam" },
  { date: "2026-12-16", venueId: "fixture-venue", title: "Closed" },
];
catalog.shows = [
  listing("legacy"), listing("current", { status: "scheduled", cover: "VIP tickets required · 21+" }),
  listing("called-off", { status: "cancelled" }), listing("previous", { date: "2026-12-14" }),
  listing("private-draft", { status: "draft" }), listing("private-unconfirmed", { status: "unconfirmed" }),
  listing("private-tentative", { status: "Tentative" }), listing("private-pending", { status: "pending" }),
  listing("private-past", { status: "draft", date: "2026-12-14" }),
  listing("private-unapproved", { approved: false }), listing("private-unpublished", { published: false }),
  listing("private-unchecked", { confirmed: false }), listing("private-flagged", { draft: true }),
];

function checkFeed(calendar) {
  assert.doesNotMatch(calendar, /private-/);
  assert.equal((calendar.match(/^BEGIN:VEVENT\r$/gm) || []).length, 4);
  const cancelled = calendar.split("END:VEVENT").find(event => event.includes("UID:called-off@"));
  assert.match(cancelled, /STATUS:CANCELLED/);
}

(async () => {
  const executablePath = process.env.GRL_CHROME_EXECUTABLE ||
    (!process.env.GRL_CHROME_CHANNEL && fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.GRL_CHROME_CHANNEL });
  try {
    const page = await browser.newPage({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.clock.setFixedTime(new Date("2026-12-15T18:00:00Z"));
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.pathname === "/public/catalog.json") return route.fulfill({ json: catalog });
      if (url.pathname === "/public/monetization.json") return route.fulfill({ json: {
        version: 0, sponsor: null, features: [], venues: [], tickets: [], intake: {},
      } });
      if (url.origin + "/" !== base) return route.abort();
      const file = path.resolve(root, "." + (url.pathname === "/" ? "/index.html" : url.pathname));
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
      return route.fulfill({ path: file });
    });
    await page.goto(base);
    assert.equal((await page.evaluate(() => window.GRLGuide.ready)).source, "live");
    const state = await page.evaluate(data => {
      const guide = window.GRLGuide;
      const ids = list => list.map(event => event.id).sort();
      return {
        shows: ids(guide.getShows()), catalog: ids(guide.getCatalog().shows),
        cached: ids(JSON.parse(sessionStorage.getItem("grl-public-schedule-v1")).shows),
        tonight: ids(guide.homeSchedule().tonight),
        feed: guide.calendarFeed(), explicit: guide.calendarFeed(data),
      };
    }, catalog);
    for (const ids of [state.shows, state.catalog, state.cached]) {
      assert.deepEqual(ids, ["called-off", "current", "legacy", "previous"]);
    }
    assert.deepEqual(state.tonight, ["current", "legacy"]);
    checkFeed(state.feed);
    checkFeed(state.explicit);
    const main = page.locator("#main");
    async function checkView(selector) {
      await main.locator(selector).first().waitFor();
      assert.doesNotMatch(await main.innerHTML(), /private-/);
    }
    await checkView(".ed-list article.grl-event-row");
    await main.locator('[data-front-mode="week"]').click();
    assert.deepEqual(await main.locator(".home-guide .ed-notes b").allTextContents(), ["No open jam"]);
    await main.locator('a[href="#guide"]:visible').first().click();
    await checkView('#grl-guide-results [data-event-id="legacy"]');
    assert.deepEqual(await main.locator("#grl-guide-results .ed-notes b").allTextContents(), ["No open jam", "Closed"]);
    const query = main.locator("#grl-filter-query");
    assert.ok(await query.isVisible(), "Search stays available with mobile filters collapsed");
    assert.ok(await main.locator("#grl-filter-date").isHidden());
    await query.fill("current");
    const row = main.locator("#grl-guide-results article");
    assert.equal(await row.count(), 1);
    assert.deepEqual(await row.locator(".ed-flag").allTextContents(), ["VIP tickets required", "21+"]);
    await row.locator("h3").click();
    const disclosure = row.locator(".grl-details-toggle");
    assert.equal(await disclosure.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Escape");
    assert.equal(await disclosure.getAttribute("aria-expanded"), "false");
    await row.locator(".grl-start-time").click();
    assert.equal(await disclosure.getAttribute("aria-expanded"), "true");
    await disclosure.click();
    await main.locator("#grl-filter-toggle").click();
    await main.locator("#grl-guide-filters button[type=reset]").click();
    await checkView('#grl-guide-results [data-event-id="called-off"]');
    assert.equal(await query.inputValue(), "");
    const [download] = await Promise.all([
      page.waitForEvent("download"), main.locator("[data-grl-calendar-download]").click(),
    ]);
    checkFeed(fs.readFileSync(await download.path(), "utf8"));
    await page.goto(base + "#venue/fixture-venue");
    await checkView('[data-venue-id] [data-event-id="legacy"]');
    await page.goto(base + "#shows-archive");
    await checkView('#grl-guide-results [data-event-id="previous"]');
    for (const route of ["show/private-draft", "artist/private-draft"]) {
      await page.goto(base + "#" + route);
      await main.getByRole("heading", { name: route.startsWith("show/") ? "Show not found" : "Artist profile not found" }).waitFor();
      assert.doesNotMatch(await main.innerHTML(), /private-/);
    }
    await page.goto(base + "#show/called-off");
    await checkView(".grl-cancelled-label");
    // An incomplete review item must not displace a valid revision with stale fallback data.
    catalog.shows.push({ status: "draft" });
    catalog.revision++;
    const refreshed = await page.evaluate(() => window.GRLGuide.refresh(true));
    assert.equal(refreshed.revision, catalog.revision);
    assert.equal(refreshed.stale, false);
    assert.deepEqual(errors, []);
    console.log("Approval checks passed for Tonight, guide, venue, archive, deep links, cache, refresh and calendar downloads.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
