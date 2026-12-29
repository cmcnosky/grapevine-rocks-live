// Offline regression for Jaime's public venue priority and chronological clocks.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
// This fixture exercises an expired December edition, independently of live imports.
const published = require("../owner-content.json");
const catalog = {
  ...published,
  edition: {startDate:"2026-12-08",endDate:"2026-12-20",sourceCheckedDate:"2026-12-08",label:"December 8–20, 2026"},
  shows: published.shows.filter(show => show.date <= "2026-12-20"),
};

let fixed = Date.parse("2026-12-15T18:00:00Z");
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
const guidePath = path.join(__dirname, "../guide.js");
const source = fs.readFileSync(guidePath, "utf8").replace(/\n\}\)\(\);\s*$/, `
  window.__GRLVenueOrderTest = Object.freeze({
    compareVenuePriority, compareEventsWithinDate, compareGuideEvents, daySections,
    directoryVenues, guideFilters, guideView, mapView, nextSetLink, listingVenueLink
  });
})();`);
vm.runInContext(source, context);

function idsFromRows(html) {
  return [...html.matchAll(/data-venue-id="([^"]+)"/g)].map(match => match[1]);
}

function venueIdsFromTonight(html) {
  return [...html.matchAll(/class="grl-venue-name" href="#venue\/([^"]+)"/g)].map(match => match[1]);
}

function venueIdsFromFilter(html) {
  return [...html.matchAll(/<option value="([^"]+)">/g)].map(match => match[1]);
}

(async () => {
  await window.GRLGuide.ready;
  const hooks = window.__GRLVenueOrderTest;
  const venues = window.GRLGuide.getVenues();

  // Test the sign layouts without relying on an image download or a DOM.
  for (const venue of venues) {
    const html = hooks.listingVenueLink(venue, venue.id);
    assert(html.includes('href="#venue/' + venue.id + '"'));
    if (html.includes('venue-sign')) assert(html.includes('aria-label="'));
  }
  const sign = hooks.listingVenueLink({ name: "Hop & Sting Brewing Co." }, "hop-and-sting");
  assert(sign.includes('aria-label="Hop &amp; Sting Brewing Co."'));
  assert(sign.includes('data-sign="hop-and-sting"'));
  const renamed = hooks.listingVenueLink({ name: "New <Hall> & Pub" }, "tolberts");
  assert(!renamed.includes('data-sign'));
  assert(renamed.includes("New &lt;Hall&gt; &amp; Pub"));

  window.GRLPhotos = { artists: {}, venues: {} };
  context.document = { addEventListener() {} };
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../scene.js"), "utf8"), context);
  const sceneVenues = [...venues].sort(window.GRLScene.compareVenues);

  assert.deepEqual([...venues].slice(0, 3).map(venue => venue.id),
    ["tolberts", "ajs-on-main", "willhoites"], "Partner venues lead in Jaime's exact order");
  assert.equal(venues.at(-1).id, "chill", "Chill is always last");
  assert.deepEqual(sceneVenues.map(venue => venue.id), [...venues].map(venue => venue.id),
    "Shared scene rails use the same partner-first, Chill-last order");
  assert.deepEqual([...hooks.directoryVenues("")].map(venue => venue.id), [...venues].map(venue => venue.id),
    "The searchable venue directory uses the shared public order");
  assert.deepEqual(venueIdsFromFilter(hooks.guideFilters([], "upcoming")), [...venues].map(venue => venue.id),
    "The guide's venue filter uses the shared public order");
  window.GRLCityMap = { view: mapVenues => mapVenues.map(venue => venue.id) };
  assert.deepEqual([...hooks.mapView("")], [...venues].map(venue => venue.id),
    "The public map receives venues in the shared public order");
  const middleNames = [...venues].slice(3, -1).map(venue => venue.name);
  assert.deepEqual(middleNames, middleNames.slice().sort((a, b) =>
    a.localeCompare(b, "en", { sensitivity: "base" })), "Independent venues are alphabetical");

  const dateEvents = [...window.GRLGuide.getShows()].filter(event => event.date === "2026-12-16");
  assert(dateEvents.length >= 8, "Fixture date must exercise multiple venues and repeat times");
  const ordered = [...dateEvents].sort(hooks.compareGuideEvents);
  const uniqueVenues = [...new Set(ordered.map(event => event.venueId))];
  assert.deepEqual(uniqueVenues.slice(0, 3), ["tolberts", "ajs-on-main", "willhoites"]);
  assert.equal(uniqueVenues.at(-1), "chill");
  const chillTimes = ordered.filter(event => event.venueId === "chill").map(event => event.time);
  assert.deepEqual(chillTimes, chillTimes.slice().sort(), "Shows at the same venue are ordered by time");

  const sectionHTML = hooks.daySections(dateEvents.slice().reverse());
  assert.deepEqual(idsFromRows(sectionHTML), ordered.map(event => event.venueId),
    "Date sections apply venue priority without depending on source order");

  const schedule = window.GRLGuide.homeSchedule();
  const chronologicalKeys = window.GRLGuide.getShows().map(event => event.date + "T" + event.time);
  assert.deepEqual(chronologicalKeys, chronologicalKeys.slice().sort(),
    "The public schedule model remains chronological across dates and times");
  const chronologicalTimes = [...schedule.tonight].map(event => event.time);
  assert.deepEqual(chronologicalTimes, chronologicalTimes.slice().sort(),
    "The schedule model remains chronological for live and countdown logic");
  const displayTonight = [...schedule.tonight].sort(hooks.compareEventsWithinDate);
  assert.deepEqual(venueIdsFromTonight(window.GRLGuide.tonightView(schedule)),
    displayTonight.map(event => event.venueId), "Tonight's strip uses the public venue order");
  assert.deepEqual(idsFromRows(window.GRLGuide.homeRows(schedule)).slice(0, displayTonight.length),
    displayTonight.map(event => event.venueId), "Homepage rows use the same public venue order");

  const futureStarts = [...schedule.tonight].filter(event => event.time > schedule.local.time);
  const earliest = futureStarts[0];
  const nextLink = hooks.nextSetLink(schedule);
  assert(earliest, "Fixture must include a future show today");
  assert(nextLink, "A future show exposes a next-set link");
  assert.equal(earliest.time, Math.min(...futureStarts.map(event => Number(event.time.replace(":", ""))))
    .toString().padStart(4, "0").replace(/^(\d{2})(\d{2})$/, "$1:$2"),
  "Countdown selection still follows the earliest chronological start");
  const earliestCount = futureStarts.filter(event => event.time === earliest.time).length;
  assert.equal(nextLink.href, earliestCount > 1 ? "#guide/tonight" : "#show/" + encodeURIComponent(earliest.id),
    "The next-set link targets the chronologically earliest start");
  assert.match(nextLink.label, earliestCount > 1 ? new RegExp("^" + earliestCount + " shows") : /^Next set/,
    "The next-set label describes the chronologically earliest start");

  const expired = window.GRLGuide.tonightView({
    ...schedule,
    local: { ...schedule.local, date: "2026-12-28" },
    dateCovered: false,
    tonight: [],
    next: [],
  });
  assert.match(expired, /href="#venues">Check venue schedules<\/a>/,
    "An expired calendar points people to venue schedules");
  assert.match(expired, /href="https:\/\/www\.instagram\.com\/grapevinerockslive\/"/,
    "An expired dated guide falls back to GRL's evergreen Instagram profile");

  fixed = Date.parse("2027-01-05T18:00:00Z");
  window.GRLEmail = { form: () => "" };
  window.GRLSocial = { programs: { "live-music-guide": { groups: [{ picks: [{
    code: "december-only", title: "Dec 14–17, 2026", startDate: "2026-12-14", endDate: "2026-12-17",
  }] }] } } };
  const januaryGuide = hooks.guideView("upcoming");
  assert.match(januaryGuide, /No upcoming shows are listed here yet\./,
    "The January guide does not invent dates after the confirmed December calendar");
  assert.match(januaryGuide, /Last listing · Sun, Dec 20, 2026/,
    "The empty guide identifies the last actual confirmed listing");
  assert.match(januaryGuide, /href="#venues">Venue schedules<\/a><a href="#submit">Submit a show<\/a>/,
    "The empty guide offers useful venue and submission paths");
  assert.match(januaryGuide, /href="https:\/\/www\.instagram\.com\/grapevinerockslive\/"/,
    "The empty guide links to the evergreen GRL profile");
  assert.doesNotMatch(januaryGuide, /instagram\.com\/p\/december-only/,
    "An expired December guide is not presented as January coverage");
  assert.match(januaryGuide, /class="grl-venue-sources"/, "Partner sources are available during schedule gaps");
  assert.ok(januaryGuide.includes("https://tolbertsrestaurant.com/calendar/") &&
    januaryGuide.includes("https://www.willhoites.com/entertainment-calendar/"),
    "Guests can open partner calendars without any invented events");
  assert.doesNotMatch(januaryGuide, /data-event-id=/,
    "The January guide remains blank when no future dates are confirmed");

  console.log("Venue priority, date grouping, per-venue time order, and chronological next-set state are consistent.");
})().catch(error => { console.error(error); process.exitCode = 1; });
