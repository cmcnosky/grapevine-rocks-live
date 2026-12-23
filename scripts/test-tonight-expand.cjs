// Offline regression for the homepage's compact Tonight strip.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const catalog = require("../owner-content.json");

const fixed = Date.parse("2026-12-15T18:00:00Z");
class FixedDate extends Date {
  constructor(...args) { super(...(args.length ? args : [fixed])); }
  static now() { return fixed; }
}

const window = {
  location: new URL("https://grapevine-rocks-live.test/"),
  setTimeout,
  clearTimeout,
  dispatchEvent() {},
  fetch: async () => Response.json(catalog),
};
const context = vm.createContext({
  window, URL, Date: FixedDate, Intl, structuredClone, TextEncoder, AbortController,
  setTimeout, clearTimeout, console, CustomEvent: class {},
});
vm.runInContext(fs.readFileSync(path.join(__dirname, "../guide.js"), "utf8"), context);

(async () => {
  await window.GRLGuide.ready;
  const schedule = window.GRLGuide.homeSchedule();
  assert(schedule.tonight.length > 3, "Fixture date must have more than three shows");
  const rows = window.GRLGuide.homeRows(schedule);
  const todaysDates = rows.match(/class="grl-listing-date grl-date-today"><time [^>]+>Today<\/time>/g);
  assert.equal(todaysDates?.length, schedule.tonight.length, "Highlight every Today badge");
  assert.match(rows, /class="grl-listing-date"><time [^>]+>[^<]+<\/time>/, "Later dates keep their usual color");
  assert.doesNotMatch(window.GRLGuide.homeRows({ ...schedule, tonight: [] }), /grl-date-today/);
  const html = window.GRLGuide.tonightView(schedule);
  assert.match(html, /data-grl-tonight-toggle/);
  assert.match(html, new RegExp("See All " + schedule.tonight.length + " Shows"));
  assert.equal((html.match(/data-grl-tonight-overflow-item hidden/g) || []).length,
    schedule.tonight.length - 3);
  assert.match(html, /href="#guide\/tonight"[^>]*>Calendar/);

  for (const count of [0, 1, 2, 3, 4]) {
    const variant = window.GRLGuide.tonightView({ ...schedule, tonight: schedule.tonight.slice(0, count) });
    assert.equal(variant.includes("data-grl-tonight-toggle"), count > 3);
    assert.equal((variant.match(/data-grl-tonight-overflow-item hidden/g) || []).length, Math.max(0, count - 3));
  }

  // A social edition may cover dates outside the approved calendar. Its link
  // belongs only on the empty strip and must never make an event look live.
  const emptyStrip = date => window.GRLGuide.tonightView({
    ...schedule, local: { ...schedule.local, date }, dateCovered: false, tonight: [], next: [],
  });
  const originalShows = window.GRLGuide.getShows();
  assert.doesNotMatch(emptyStrip("2026-12-15"), /grl-posted-guide/);
  const picks = [
    { code: "past", title: "Earlier edition" },
    { code: "weekly", title: "Dec 14–17, 2026", startDate: "2026-12-14", endDate: "2026-12-17" },
  ];
  window.GRLSocial = { programs: { "live-music-guide": { groups: [{ picks }] } } };
  for (const date of ["2026-12-14", "2026-12-15", "2026-12-17"]) {
    const empty = emptyStrip(date);
    assert(empty.includes('href="https://www.instagram.com/p/weekly/"'));
    assert.match(empty, /Dec 14–17 guide on Instagram/);
    assert.doesNotMatch(empty, /id="grl-tonight-list"/);
  }
  for (const date of ["2026-12-13", "2026-12-18"]) {
    assert.doesNotMatch(emptyStrip(date), /grl-posted-guide/);
  }
  assert.doesNotMatch(window.GRLGuide.tonightView(schedule), /grl-posted-guide/);
  assert.deepEqual(window.GRLGuide.getShows(), originalShows);

  const items = Array.from({ length: schedule.tonight.length - 3 }, () => ({ hidden: true }));
  const classes = new Set();
  const longLabel = { textContent: "" };
  const shortLabel = { textContent: "" };
  const attributes = new Map([["aria-controls", "grl-tonight-list"], ["aria-expanded", "false"]]);
  const list = {
    children: Array.from({ length: schedule.tonight.length }),
    querySelectorAll: () => items,
    classList: { toggle(name, on) { if (on) classes.add(name); else classes.delete(name); } },
  };
  const toggle = {
    getAttribute: name => attributes.get(name) || null,
    setAttribute: (name, value) => attributes.set(name, value),
    querySelector: selector => selector === ".home-action-long" ? longLabel : shortLabel,
  };
  context.document = { getElementById: id => id === "grl-tonight-list" ? list : null };
  assert.equal(window.GRLGuide.setTonightExpanded(toggle, true), true);
  assert(items.every(item => !item.hidden));
  assert(classes.has("is-expanded"));
  assert.equal(attributes.get("aria-expanded"), "true");
  assert.equal(longLabel.textContent, "Show fewer");
  window.GRLGuide.setTonightExpanded(toggle, false);
  assert(items.every(item => item.hidden));
  assert(!classes.has("is-expanded"));
  assert.equal(attributes.get("aria-expanded"), "false");
  assert.equal(longLabel.textContent, "See All " + schedule.tonight.length + " Shows");
  console.log("Tonight strip defaults to three, expands in place, collapses, and keeps the full calendar link.");
})().catch(error => { console.error(error); process.exitCode = 1; });
