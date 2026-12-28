#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "owner", "guide-export.js"), "utf8");
const context = vm.createContext({
  window: { GRL_GUIDE_EXPORT_TESTING: true },
  URL,
  Intl,
});
vm.runInContext(source, context, { filename: "owner/guide-export.js" });
const tools = context.window.GRLGuideExportTest;
assert.ok(tools, "guide-export test hooks should load");

const venues = [
  { id: "zeta-room", name: "Zeta Room" },
  { id: "chill", name: "Chill Bar & Grill", partner: true },
  { id: "willhoites", name: "Willhoite’s Restaurant" },
  { id: "alpha-room", name: "Alpha Room", partner: true },
  { id: "ajs-on-main", name: "AJ’s on Main", partner: false },
  { id: "tolberts", name: "Tolbert’s Restaurant & Chili Parlor" },
];
const date = "2027-01-08";
const shows = [
  { id: "chill", date, time: "18:00", venueId: "chill", artist: "Chill act" },
  { id: "zeta", date, time: "15:00", venueId: "zeta-room", artist: "Zeta act" },
  { id: "alpha-late", date, time: "21:00", venueId: "alpha-room", artist: "Alpha late" },
  { id: "willhoites", date, time: "20:00", venueId: "willhoites", artist: "Willhoite’s act" },
  { id: "ajs", date, time: "22:00", venueId: "ajs-on-main", artist: "AJ’s act" },
  { id: "tolberts", date, time: "23:00", venueId: "tolberts", artist: "Tolbert’s act" },
  { id: "alpha-early", date, time: "19:00", venueId: "alpha-room", artist: "Alpha early" },
  { id: "cancelled", date, time: "12:00", venueId: "tolberts", artist: "Cancelled", status: "cancelled" },
];
const catalog = { venues, shows };

assert.deepEqual(
  Array.from(tools.publishedInRange(catalog, [date]), show => show.id),
  ["tolberts", "ajs", "willhoites", "alpha-early", "alpha-late", "zeta", "chill"],
  "published guide order should ignore unreliable partner flags and keep Chill last",
);
assert.deepEqual(Array.from(tools.outputSize), [2160, 2700], "downloads should be high-resolution portrait PNGs");
assert.equal(tools.MAX_ROWS, 7, "a slide should remain legible instead of overfilling");

const moreShows = Array.from({ length: 3 }, (_, index) => ({
  id: `alpha-extra-${index}`,
  date,
  time: `2${index}:30`,
  venueId: "alpha-room",
  artist: `Alpha extra ${index}`,
}));
const paged = tools.splitPages({ venues, shows: [...shows, ...moreShows] }, [date]);
assert.equal(paged.length, 2, "more than seven listings should create a second readable slide");
assert.ok(paged.every(page => page.shows.length <= 7), "no slide should exceed the row limit");
assert.equal(
  paged.flatMap(page => page.shows).map(show => show.id).join("|"),
  ["tolberts", "ajs", "willhoites", "alpha-early", "alpha-extra-0", "alpha-late", "alpha-extra-1", "alpha-extra-2", "zeta", "chill"].join("|"),
  "pagination should preserve the approved venue sequence",
);

assert.equal(tools.normalizedStart("2027-01-06", "weekdays"), "2027-01-04");
assert.equal(tools.normalizedStart("2027-01-06", "weekend"), "2027-01-08");
assert.deepEqual(Array.from(tools.dateRange("2027-01-04", "weekdays")), ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07"]);
assert.deepEqual(Array.from(tools.dateRange("2027-01-08", "weekend")), ["2027-01-08", "2027-01-09", "2027-01-10"]);

const caption = tools.captionText(catalog, [date], "weekend");
assert.ok(caption.indexOf("Tolbert’s act") < caption.indexOf("AJ’s act"));
assert.ok(caption.indexOf("AJ’s act") < caption.indexOf("Willhoite’s act"));
assert.ok(caption.indexOf("Willhoite’s act") < caption.indexOf("Alpha early"));
assert.ok(caption.indexOf("Zeta act") < caption.indexOf("Chill act"));
assert.ok(!caption.includes("Cancelled"), "cancelled listings must not reach the social caption");

console.log("guide export fixtures: PASS");
