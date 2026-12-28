"use strict";

const assert = require("node:assert/strict");
const { _test } = require("./index.cjs");

assert.equal(_test.shortcodeFromPk("4052095602370379294"), "Dg773s_NX4e");
assert.equal(_test.postURL({ pk: "4052095602370379294", media_type: 1, product_type: "feed" }), "https://www.instagram.com/p/Dg773s_NX4e/");
assert.deepEqual(_test.guideDates("Dec 14-17 Live Music Guide", "2026-12-14"), [
  "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17",
]);
assert.deepEqual(_test.guideDates("Dec 31-Jan 2 weekend guide", "2026-12-30"), [
  "2026-12-31", "2027-01-01", "2027-01-02",
]);
assert.deepEqual(_test.parseTimes("7-9 PM"), [{ time: "19:00", endTime: "21:00" }]);
assert.deepEqual(_test.parseTimes("8 PM-MIDNIGHT"), [{ time: "20:00", endTime: "00:00" }]);
assert.deepEqual(_test.parseTimes("MIDNIGHT"), [{ time: "", endTime: "00:00" }]);
assert.deepEqual(_test.parseTimes("3 PM & 7:30 PM"), [
  { time: "15:00", endTime: "" }, { time: "19:30", endTime: "" },
]);

const profilePayload = {
  require: [{ nested: { xig_user_by_igid_v2: { polaris_timeline_connection: { edges: [{ node: {
    pk: "4052095602370379294",
    media_type: 1,
    product_type: "feed",
    caption: { text: "Dec 14-17 Live Music Guide" },
    image_versions2: { candidates: [] },
  } }] } } } }],
};
const html = `<script type="application/json" data-sjs>${JSON.stringify(profilePayload)}</script>`;
assert.equal(_test.extractProfileNodes(html).length, 1);
assert.equal(_test.extractProfileNodes(html.replace("polaris_timeline_connection","polaris_ordered_timeline_connection"))[0].caption.text, "Dec 14-17 Live Music Guide");

const catalog = { venues: [
  { id: "tolberts", name: "Tolbert’s Restaurant & Chili Parlor" },
  { id: "willhoites", name: "Willhoite’s Restaurant" },
] };
assert.equal(_test.matchVenue("TOLBERT'", _test.venueIndex(catalog)).venueId, "tolberts");
assert.equal(_test.matchVenue("WILLHOITE'S", _test.venueIndex(catalog)).venueId, "willhoites");
assert.equal(_test.safeMediaURL("https://scontent-dfw5-1.cdninstagram.com/example.jpg"), "https://scontent-dfw5-1.cdninstagram.com/example.jpg");
assert.throws(() => _test.safeMediaURL("https://example.com/not-instagram.jpg"), /rejected non-Instagram/);

assert.deepEqual(_test.guideDates("Dec 31-Jan 2, 2026 weekend guide","2026-12-28"),
  ["2025-12-31","2026-01-01","2026-01-02"]);
const caption = text => _test.captionFallback({sourceURL:"https://www.instagram.com/p/abc123/",caption:{text}},catalog,"2026-12-28");
assert.equal(caption("Dec 30, 2025 at 8 PM at Tolbert's").length,0);
assert.equal(caption("Dec 27 at 8 PM at Tolbert's").length,0);
assert.equal(caption("Dec 30, 2026 at 8 PM at Tolbert's").length,1);
console.log("instagram collector unit tests passed");
