'use strict';

const assert = require('node:assert/strict');
const { _internals } = require('./index.cjs');

const {
  extractJsonLdEvents,
  normalizeClock,
  parseEventDate,
  parseGoogleCalendarUrl,
  parsePalaceRss,
  parseSpotAppsCalendar,
  parseTimeRange
} = _internals;

assert.deepEqual(parseEventDate('2026-12-18T01:30:00Z'), { date: '2026-12-17', time: '19:30' });
assert.deepEqual(parseEventDate('2026-12-18T19:00:00'), { date: '2026-12-18', time: '19:00' });
assert.equal(normalizeClock('12:00 am'), '00:00');
assert.equal(normalizeClock('7:30 p.m.'), '19:30');
assert.deepEqual(parseTimeRange('6pm-9pm'), { time: '18:00', endTime: '21:00' });

const jsonLdFixture = `
<script type="application/ld+json">{
  "@context":"https://schema.org",
  "@graph":[{"@type":"Event","name":"A Real Band","startDate":"2026-12-19T19:00:00-06:00","endDate":"2026-12-19T21:00:00-06:00"}]
}</script>`;
assert.equal(extractJsonLdEvents(jsonLdFixture).length, 1);
assert.equal(extractJsonLdEvents(jsonLdFixture)[0].name, 'A Real Band');

const google = 'https://www.google.com/calendar/event?action=TEMPLATE&#038;text=Sylvester%20Jones&#038;dates=20261218T013000Z/20261218T033000Z&#038;ctz=America%2FChicago';
assert.deepEqual(parseGoogleCalendarUrl(_internals.decodeHtml(google)), {
  title: 'Sylvester Jones', date: '2026-12-17', time: '19:30', endTime: '21:30'
});

const spotAppsFixture = `
<div class="day-card has-events" data-date="2026-12-16"><div class="event-card-body">
  <span class="ev-time">6pm-9pm</span><span class="ev-title">Music Bingo</span>
</div></div>
<div class="day-card has-events" data-date="2026-12-17"><div class="event-card-body">
  <span class="ev-time">7:30pm-10pm</span><span class="ev-title">Live Band</span>
</div></div>`;
assert.deepEqual(parseSpotAppsCalendar(spotAppsFixture), [
  { date: '2026-12-16', title: 'Music Bingo', time: '18:00', endTime: '21:00' },
  { date: '2026-12-17', title: 'Live Band', time: '19:30', endTime: '22:00' }
]);

const palaceFixture = `<?xml version="1.0"?><rss><channel><item>
<title><![CDATA[The Texas Tenors: Deep in the Heart of Christmas]]></title>
<link>https://example.test/event/tenors</link>
<category><![CDATA[Live Events at Palace Theatre]]></category>
<category><![CDATA[Live Entertainment]]></category>
<description><![CDATA[12/15/2026 to 12/17/2026 - Tuesday, December 15 at 7:30 p.m. Wednesday, December 16 at 3 &amp; 7:30 p.m. Thursday, December 17 at 3 p.m. Reserved Seating]]></description>
</item></channel></rss>`;
assert.deepEqual(parsePalaceRss(palaceFixture).map(({ date, time }) => ({ date, time })), [
  { date: '2026-12-15', time: '19:30' },
  { date: '2026-12-16', time: '15:00' },
  { date: '2026-12-16', time: '19:30' },
  { date: '2026-12-17', time: '15:00' }
]);

console.log('venue collector unit tests passed');
