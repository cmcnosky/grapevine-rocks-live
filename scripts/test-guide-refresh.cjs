// Offline regression for a guide left open across a publication and an outage.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const packaged = require("../owner-content.json");
const live = structuredClone(packaged);
const events = [];
let requests = 0;
let available = false;
const window = {
  GRL_CATALOG_URL: "https://publishing.example.org/public/catalog.json",
  location: new URL("https://music.example.org/guide/"),
  setTimeout, clearTimeout, CustomEvent,
  dispatchEvent: event => events.push(event),
  async fetch(url) {
    requests++;
    if (new URL(url).origin === window.location.origin) return Response.json(packaged);
    return available ? Response.json(live) : new Response("", {status:503});
  },
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../guide.js"),"utf8"), {
  window, URL, Date, Intl, structuredClone, TextEncoder, AbortController, console: {warn() {}}
});
(async () => {
  const guide = window.GRLGuide;
  const first = await guide.ready;
  assert.equal(first.source, "packaged");
  assert.equal(first.stale, true);
  const prior = requests;
  available = true;
  await Promise.all(Array.from({length:48}, () => guide.refresh(true)));
  assert.equal(requests - prior, 1);
  assert.equal(guide.catalogStatus().source, "live");
  const changed = live.shows.find(show => !show.status || show.status === "scheduled");
  assert(changed);
  live.revision++;
  changed.status = "cancelled";
  await guide.refresh(true);
  const accepted = live.revision;
  assert.equal(guide.getCatalog().shows.find(s => s.id === changed.id).status, "cancelled");
  assert.match(guide.calendarFeed(guide.getCatalog()), /STATUS:CANCELLED/);
  live.revision--;
  delete changed.status;
  assert.equal((await guide.refresh(true)).stale, true);
  available = false;
  await guide.refresh(true);
  assert.equal(guide.catalogStatus().revision, accepted);
  assert.equal(guide.getCatalog().shows.find(s => s.id === changed.id).status, "cancelled");
  assert.equal(events.filter(e => e.type === "grl:catalog-ready").length, 2);
  assert.deepEqual(events.filter(e => e.type === "grl:catalog-status").map(e => e.detail.stale), [true,false,true]);
  console.log("Guide fallback, reconnect, coalescing, cancellation, and rollback checks passed.");
})().catch(error => { console.error(error); process.exitCode = 1; });
