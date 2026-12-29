/* Local browser checks. Does not send a submission, modify an account, or buy a ticket. */
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("playwright-core")); }
const root = path.resolve(__dirname, "..");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "owner-content.json"), "utf8"));
const fixedTime = new Date("2026-12-11T21:15:00Z");
const ticketId = "third-rail-graceland-ninjaz-2026-12-12";
const reanimateId = "third-rail-reanimate-1988-2026-12-18";
const justinId = "third-rail-justin-ross-and-deadwood-revival-2026-12-19";
const closedId = "third-rail-gen-x-blossoms-2026-12-11";
const elksId = "grapevine-elks-red-solo-cup-tx-2026-12-12";
const active = { version: 2,
  sponsor: { name: "Fixture Sponsor", text: "A fixture deal.", url: "https://example.com/sponsor", starts: "2026-12-11", ends: "2026-12-11" },
  features: [
    { showId: ticketId, starts: "2026-12-09", ends: "2026-12-12" },
    { showId: reanimateId, starts: "2026-12-12", ends: "2026-12-18" },
    { showId: "third-rail-not-real", starts: "2026-12-09", ends: "2026-12-12" },
  ],
  venues: [{ venueId: "third-rail", text: "Fixture venue upgrade.", reserveUrl: "https://example.com/reserve" }],
  tickets: [{ showId: elksId, url: "javascript:alert(1)" }],
  intake: { booking: true },
};
const empty = { version: 0, sponsor: null, features: [], venues: [], tickets: [],
  intake: { booking: false, fillIn: false, bandOptIn: false } };
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml" };
async function run() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/frame") {
      res.setHeader("content-type", "text/html");
      res.end('<iframe title="Third Rail calendar" src="http://127.0.0.1:' + server.address().port +
        '/venue-lineup.html?venue=third-rail" width="360" height="640"></iframe>');
      return;
    }
    const file = path.resolve(root, "." + (url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname));
    if (!file.startsWith(root + "/") || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end(); return;
    }
    res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream");
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const base = "http://127.0.0.1:" + port + "/";
  const browser = await chromium.launch({
    headless: true, ...(process.env.GRL_CHROME_CHANNEL ? {channel:process.env.GRL_CHROME_CHANNEL} : {}), ...(fs.existsSync("/usr/bin/chromium") ? { executablePath: "/usr/bin/chromium" } : {}),
    args: ["--no-sandbox"],
  });
  let tests = 0;
  async function check(test, details) {
    await test;
    ++tests;
    console.log("PASS", details);
  }
  try {
    const ctx = await browser.newContext();
    let config = empty;
    let currentCatalog = catalog;
    await ctx.route("https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/public/**", route => {
      const routePath = new URL(route.request().url()).pathname;
      if (routePath === "/public/catalog.json") return route.fulfill({ json: currentCatalog });
      if (routePath === "/public/monetization.json") return route.fulfill({ json: config });
      return route.abort();
    });
    // Live external links are verified separately; no external buy buttons are clicked by this test.
    const page = await ctx.newPage();
    const clientErrors = [];
    page.on("pageerror", error => clientErrors.push(error.message));
    await page.clock.setFixedTime(fixedTime);
    async function load(p = "") {
      await page.goto(base + p, { waitUntil: "domcontentloaded" });
      await page.evaluate(async () => {
        await Promise.all([window.GRLGuide.ready, window.GRLCommercial.ready]);
      });
    }
    await page.setViewportSize({ width: 390, height: 840 });
    await load("");
    await check(page.locator(".ed-opening").waitFor(), "Tonight’s home lineup");
    assert.equal(await page.locator(".grl-sponsor").count(), 0);
    await load("#guide/all");
    assert.equal(await page.locator(".grl-paid-feature").count(), 0);
    let getRow = id => page.locator('[data-event-id="' + id + '"]');
    for (const [id, num] of [[ticketId, "2005309364290"], [reanimateId, "2003930752826"], [justinId, "2003931174086"]]) {
      await getRow(id).getByRole("button", { name: /show details/i }).click();
      const button = getRow(id).getByRole("link", {name: /^View tickets for .+/i});
      await check(button.waitFor(), "Upcoming row ticket button " + num);
      assert.match(await button.getAttribute("href"), new RegExp("eventbrite\\.com/e/.+-" + num + "$"));
    }
    assert.equal(await getRow(closedId).locator(".grl-ticket-action").count(), 0);
    await getRow(closedId).getByRole("button", { name: /show details/i }).click();
    await check(getRow(closedId).getByText("Online ticket sales closed").waitFor(), "No CTA for organizer's closed sales");
    assert.equal(await getRow(elksId).locator(".grl-ticket-action").count(), 0);
    assert.equal(await getRow("tolberts-fossil-rock-2026-12-11").locator(".grl-ticket-action").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await load("#show/" + ticketId);
    await check(page.getByRole("link", {name: /^View tickets for .+/i}).waitFor(), "Deep-linked show detail ticket button");
    await load("venue-lineup.html?venue=third-rail");
    await check(page.getByText("This venue has not enabled an embedded lineup.").waitFor(), "Embed remains gated without an upgrade");
    await page.setViewportSize({ width: 320, height: 740 });
    config = active;
    currentCatalog = {...catalog, shows: catalog.shows.map(show => show.id === ticketId
      ? {...show, artistBio: "A fixture band bio."} : show)};
    await load("");
    await check(page.locator(".ed-opening + .grl-sponsor-wrap").getByText("Fixture Sponsor").waitFor(), "Paid sponsor directly follows, never precedes, tonight’s lineup");
    await check(page.locator(".grl-sponsor").getByText("Paid advertisement").waitFor(), "Visible sponsor disclosure");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await load("#guide/all");
    await check(page.locator(".grl-paid-feature").getByRole("link", { name: /Graceland Ninjaz/ }).first().waitFor(), "Date-bound labeled feature renders");
    assert.equal(await page.locator(".grl-paid-feature li").count(), 1);
    assert.equal(await getRow(ticketId).count(), 1);
    assert.equal(await getRow(elksId).locator(".grl-ticket-action").count(), 0);
    await load("#venue/third-rail");
    await check(page.getByRole("link", {name: "Reservations", exact: true}).waitFor(), "Approved venue details and reservations render");
    assert.equal(await page.getByRole("link", {name: "Reservations", exact: true}).getAttribute("href"), "https://example.com/reserve");
    await load("#artist/Graceland%20Ninjaz");
    await check(page.getByRole("link", {name: "Ask GRL about booking"}).waitFor(), "Booking inquiry routed to GRL, not straight to the artist");
    assert.equal(await page.getByRole("link", {name: "Ask GRL about booking"}).getAttribute("href"), "bookings.html?kind=booking&artist=Graceland%20Ninjaz");
    await page.goto("http://localhost:" + port + "/frame", { waitUntil: "domcontentloaded" });
    const frame = page.frameLocator("iframe");
    await check(frame.getByRole("link", {name: /Graceland Ninjaz/}).waitFor(), "Reusable embed renders across an origin and reads the same lineup");
    assert.equal(await frame.getByRole("link", {name: "Fossil Rock"}).count(), 0);
    currentCatalog = {...catalog, shows: catalog.shows.map(show => show.id === ticketId
      ? {...show, status: "cancelled"} : show)};
    await load("#show/" + ticketId);
    assert.equal(await page.locator(".grl-ticket-action").count(), 0);
    await load("#guide/all");
    assert.equal(await page.locator(".grl-paid-feature").count(), 0);
    await page.clock.setFixedTime(new Date("2026-12-20T21:15:00Z"));
    await load("#show/" + justinId);
    assert.equal(await page.locator(".grl-ticket-action").count(), 0);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await load("");
    assert.equal(await page.locator(".grl-sponsor").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(clientErrors, []);
    console.log("PASS", tests, "browser flow checks, plus cancellation, expiration, no placement leakage, outbound URL validity, mobile/desktop width, and no page errors");
  } finally {
    await browser.close();
    server.close();
  }
}
run().catch(error => { console.error(error); process.exit(1); });
