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
const tab = new Map();
window.sessionStorage = {
  getItem: key => tab.get(key) ?? null,
  setItem: (key,value) => tab.set(key,value),
};
const boot = () => {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../guide.js"),"utf8"), {
    window, URL, Date, Intl, structuredClone, TextEncoder, AbortController, console: {warn() {}}
  });
  return window.GRLGuide;
};
(async () => {
  const guide = boot();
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
  const restored = boot();
  const fallback = await restored.ready;
  assert.equal(fallback.stale,true);
  assert.equal(fallback.revision,accepted,"A reload during an outage must retain the last cancellation");
  assert.equal(restored.getCatalog().shows.find(s=>s.id===changed.id).status,"cancelled");
  available=true;
  live.revision=accepted+1;
  assert.equal((await restored.refresh(true)).source,"live");
  assert.equal(restored.getCatalog().shows.find(s=>s.id===changed.id).status,undefined);
  available=false;
  for (const key of tab.keys()) tab.set(key,"{bad-data");
  assert.equal((await boot().ready).source,"packaged");
  Object.defineProperty(window,"sessionStorage",{get(){throw new Error("Storage disabled");}});
  assert.equal((await boot().ready).source,"packaged");
  available=true;
  assert.equal((await boot().ready).source,"live");
  console.log("Guide refresh, cancellation, outage reload, recovery, and unavailable storage passed.");
})().catch(error => { console.error(error); process.exitCode = 1; });
