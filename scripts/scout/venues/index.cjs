'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const CHICAGO = 'America/Chicago';
const USER_AGENT = 'GRLCalendarScout/1.0 (+https://cmcnosky.github.io/grapevine-rocks-live/)';

const SOURCE_REGISTRY = [
  { id: 'cross-timbers', name: 'Cross Timbers Winery', url: 'https://crosstimberswinery.com/services/', label: 'Cross Timbers Winery events', adapter: 'jsonld', include: wineryEvent },
  { id: 'tolberts', name: 'Tolbert’s Restaurant & Chili Parlor', url: 'https://tolbertsrestaurant.com/calendar/', label: 'Tolbert’s official calendar', adapter: 'jsonld', include: event => !/^(?:closed\b|private (?:party|event)\b|no (?:live )?music\b)/i.test(cleanText(event.name)) },
  { id: 'willhoites', name: 'Willhoite’s Restaurant', url: 'https://www.willhoites.com/entertainment-calendar/', label: 'Willhoite’s official entertainment calendar', adapter: 'willhoites' },
  { id: 'ajs-on-main', name: 'AJ’s on Main', url: 'https://www.ajsonmaintx.com/', label: 'AJ’s official site', adapter: 'manual', message: 'Official site has no machine-readable public entertainment calendar. Review its social links or obtain a first-party feed.' },
  { id: 'third-rail', name: 'Third Rail at Harvest Hall', url: 'https://www.harvesthall.com/events', label: 'Harvest Hall official events', adapter: 'jsonld', include: entertainmentEvent },
  { id: 'glass-cactus', name: 'Glass Cactus', url: 'https://glasscactus.gaylordtexan.com/events', label: 'Glass Cactus official event calendar', adapter: 'manual', message: 'Official calendar is sparse or currently reports no events. Check it manually before concluding the venue has no show.' },
  { id: 'napolis', name: 'Napoli’s Italian Restaurant', url: 'https://www.napolisgrapevine.com/events/', label: 'Napoli’s official events page', adapter: 'manual', message: 'Official events page delegates listings to a social feed and exposes no dependable dated records to the collector.' },
  { id: 'hop-and-sting', name: 'Hop & Sting Brewing Co.', url: 'https://hopandsting.myshopify.com/pages/weekly-events', label: 'Hop & Sting official weekly events', adapter: 'manual', message: 'Official weekly page describes recurring activities but does not publish a dated live-music lineup. Review rather than infer occurrences.' },
  { id: 'hotel-vin-lobby', name: 'Hotel Vin Lobby Lounge', url: 'https://www.hotelvin.com/events', label: 'Hotel Vin official events', adapter: 'jsonld', include: entertainmentEvent },
  { id: 'rock-and-brews', name: 'Rock & Brews Grapevine', url: 'https://www.rockandbrews.com/grapevine', label: 'Rock & Brews official Grapevine page', adapter: 'manual', message: 'Official site blocks unattended event-page requests. Review the official location page/calendar in a browser; do not import sitemap titles without a date and venue match.' },
  { id: 'chez-fabien', name: 'Chez Fabien Bistro', url: 'https://chezfabienbistro.com/', label: 'Chez Fabien official events', adapter: 'eventon' },
  { id: 'piaf', name: 'PIAF Kitchen + Wine + Bar', url: 'https://piafkitchen.com/the-perch-rooftop-patio/', label: 'PIAF official events', adapter: 'eventon' },
  { id: 'grapevine-elks', name: 'Grapevine Elks Lodge #2483', url: 'https://www.elks.org/SharedElksOrg/lodges/files/2483_GrapevineCalendars.pdf', label: 'Grapevine Elks official calendar PDF', adapter: 'manual', message: 'The official lodge calendar is a PDF/image document. Review it manually; this collector will not guess shows from OCR.' },
  { id: 'airport-cities-vfw', name: 'Airport Cities VFW Post 10454', url: 'https://www.vfw10454.net/calendar', label: 'Airport Cities VFW official site', adapter: 'manual', message: 'No dependable dated entertainment calendar is exposed on the official site. Manual verification is required.' },
  { id: 'chill', name: 'Chill Bar & Grill', url: 'https://chilldfw.com/events', label: 'Chill official events page', adapter: 'manual', message: 'Official events route has no server-rendered dated lineup. Review the page/social channel manually or obtain a first-party feed.' },
  { id: 'bohemian-bull', name: 'Bohemian Bull Grapevine', url: 'https://www.bohemianbull.com/locations/grapevine-tx.html#upcoming-events', label: 'Bohemian Bull official Grapevine page', adapter: 'manual', message: 'Official page sends upcoming events to Facebook and exposes no dated first-party records. Review the linked official social calendar.' },
  { id: 'grape-vine-springs', name: 'Grape Vine Springs Winery', url: 'https://www.grapevinespringswinery.com/events', label: 'Grape Vine Springs official events', adapter: 'squarespace' },
  { id: 'palace-theatre', name: 'Palace Theatre', url: 'https://www.grapevinetexasusa.com/event/rss/', label: 'Grapevine official Palace event feed', adapter: 'palaceRss' },
  { id: 'randjs-bar-and-grill', name: 'R&J’s Bar & Grill', url: 'https://randjsbargrill.com/events', label: 'R&J’s official events calendar', adapter: 'spotapps' }
];

async function collect({ catalog, today, cacheDir } = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today || '')) {
    throw new TypeError('collect({today}) requires a YYYY-MM-DD date in America/Chicago');
  }
  const venues = new Map(((catalog && catalog.venues) || []).map((venue) => [venue.id, venue]));
  const context = { today, cacheDir, venues };
  const settled = await Promise.all(SOURCE_REGISTRY.map((source) => runSource(source, context)));
  const items = settled.flatMap((result) => result.items || []);
  const checks = settled.map((result) => result.check);

  const unique = new Map();
  for (const item of items) {
    const normalized = normalizeItem(item, venues);
    if (!normalized || normalized.date < today) continue;
    const key = [normalized.venueId, normalized.date, normalized.time, normalized.title.toLowerCase()].join('|');
    if (!unique.has(key)) unique.set(key, normalized);
  }

  return {
    items: [...unique.values()].sort(sortItems),
    checks
  };
}

async function runSource(source, context) {
  try {
    if (source.adapter === 'manual') return manualCheck(source, context);
    const adapter = ADAPTERS[source.adapter];
    if (!adapter) throw new Error(`Unknown adapter ${source.adapter}`);
    const result = await adapter(source, context);
    const cacheNote = result.fromCache ? ` Live retrieval failed; data came from cache saved ${result.cachedAt}.` : '';
    const sparse = result.items.length === 0;
    const status = result.status || (sparse || result.fromCache ? 'review' : 'ok');
    const message = result.message || (sparse
      ? 'Official source loaded, but no safely importable current show was found; review manually.'
      : `Imported ${result.items.length} dated event${result.items.length === 1 ? '' : 's'} from the official source.`);
    return {
      items: result.items.map((item) => ({
        ...item,
        notes: [item.notes, result.fromCache ? `Review: cached official response from ${result.cachedAt}; live retrieval failed.` : ''].filter(Boolean).join(' ')
      })),
      check: { name: source.name, url: source.url, status, message: `${message}${cacheNote}`.trim() }
    };
  } catch (error) {
    return {
      items: [],
      check: {
        name: source.name,
        url: source.url,
        status: 'error',
        message: `Official source could not be collected: ${safeError(error)}`
      }
    };
  }
}

async function manualCheck(source, context) {
  try {
    const page = await fetchPage(source.url, context.cacheDir);
    // Some venues move between an embedded social feed and native events.
    // Re-detect first-party event markup on every read, even for an empty site.
    if(!page.fromCache && source.id==="napolis" && new URL(page.finalUrl).origin===new URL(source.url).origin){
      const events=extractJsonLdEvents(page.text).filter(e=>{
        if(!entertainmentEvent(e))return false;
        const where=cleanText(e.location?.name||"");
        if(!/^napoli[’']?s\b/i.test(where))return false;
        const address=e.location?.address;
        return /^309 S(?:outh)?\.? Main St/i.test(address?.streetAddress||"")&&/^Grapevine$/i.test(address.addressLocality||"");
      }).map(e=>jsonLdToItem({...e,url:source.url},source,source.url)).filter(x=>x?.date>=context.today&&x.time);
      if(events.length)return {items:events,check:{name:source.name,url:source.url,status:"ok",message:"Read "+events.length+" events on the restaurant’s own schedule."}};
    }
    const blocked = page.status >= 400 || /just a moment|captcha|cf-chl-/i.test(page.text.slice(0, 10000));
    return {
      items: [],
      check: {
        name: source.name,
        url: source.url,
        status: 'review',
        message: `${source.message}${blocked ? ` Automated request was blocked or returned HTTP ${page.status}.` : ''}${page.fromCache ? ` Live retrieval failed; cached response from ${page.cachedAt} was used only to validate the review link.` : ''}`
      }
    };
  } catch (error) {
    return {
      items: [],
      check: { name: source.name, url: source.url, status: 'review', message: `${source.message} Link validation failed in this run: ${safeError(error)}` }
    };
  }
}

const ADAPTERS = {
  async jsonld(source, context) {
    const page = await fetchPage(source.url, context.cacheDir);
    const events = extractJsonLdEvents(page.text)
      .filter((event) => source.include(event))
      .map((event) => {
        const row=jsonLdToItem(event, source, page.finalUrl);
        if(row&&source.id==="cross-timbers"&&row.time)row.evidence="winery-address";
        return row;
      })
      .filter((item) => item && item.date >= context.today);
    return { items: events, fromCache: page.fromCache, cachedAt: page.cachedAt };
  },

  async willhoites(source, context) {
    const listing = await fetchPage(source.url, context.cacheDir);
    const eventLinks = absoluteLinks(listing.text, listing.finalUrl, /\/calendar\/[^"'#?]+\/?/i).slice(0, 30);
    const batch = await fetchPageBatch(eventLinks, context.cacheDir);
    const items = [];
    let usedCache = listing.fromCache;
    let cachedAt = listing.cachedAt;
    for (const { page } of batch.pages) {
      usedCache ||= page.fromCache;
      cachedAt ||= page.cachedAt;
      const text = stripHtml(page.text);
      const match = text.match(/\bDate\s+([A-Z][a-z]{2})\s+(\d{1,2})\s+(\d{4})\s+Time\s+(\d{1,2}:\d{2}\s*(?:a\.?m\.?|p\.?m\.?))/i);
      const title = decodeHtml((page.text.match(/<h1[^>]*>([^<]+)<\/h1>/i) || page.text.match(/<title[^>]*>([^<]+?)(?:\s+-\s+Willhoites|<\/title>)/i) || [])[1] || '').trim();
      if (!match || !title) continue;
      const date = `${match[3]}-${String(monthNumber(match[1])).padStart(2, '0')}-${String(match[2]).padStart(2, '0')}`;
      const time = normalizeClock(match[4]);
      if (!time || date < context.today) continue;
      items.push(baseItem(source, {
        artist: activityTitle(title) ? '' : title,
        title,
        date,
        time,
        endTime: '',
        sourceURL: page.finalUrl,
        notes: ''
      }));
    }
    return {
      items,
      fromCache: usedCache,
      cachedAt,
      status: 'review',
      message: `Imported ${items.length} structured event${items.length === 1 ? '' : 's'}. The official page also publishes a monthly lineup as an image, so review that poster for acts not represented by event records.${batch.failures.length ? ` ${batch.failures.length} linked event page${batch.failures.length === 1 ? '' : 's'} could not be fetched.` : ''}`
    };
  },

  async eventon(source, context) {
    const listing = await fetchPage(source.url, context.cacheDir);
    const host = new URL(listing.finalUrl).hostname.replace(/^www\./, '');
    const eventLinks = [...new Set((listing.text.match(new RegExp(`https?:\\/\\/(?:www\\.)?${escapeRegex(host)}\\/events\\/[^\\"' <]+`, 'gi')) || [])
      .map((url) => decodeHtml(url).replace(/[),.;]+$/, '')))].slice(0, 50);
    const batch = await fetchPageBatch(eventLinks, context.cacheDir);
    const items = [];
    let usedCache = listing.fromCache;
    let cachedAt = listing.cachedAt;
    for (const { url, page } of batch.pages) {
      usedCache ||= page.fromCache;
      cachedAt ||= page.cachedAt;
      const calendarUrl = decodeHtml((page.text.match(/https:\/\/www\.google\.com\/calendar\/event\?[^"' <]+/i) || [])[0] || '');
      const parsed = parseGoogleCalendarUrl(calendarUrl);
      if (!parsed || parsed.date < context.today) continue;
      items.push(baseItem(source, {
        artist: activityTitle(parsed.title) ? '' : parsed.title,
        title: parsed.title,
        date: parsed.date,
        time: parsed.time,
        endTime: parsed.endTime,
        sourceURL: url,
        notes: ''
      }));
    }
    return {
      items,
      fromCache: usedCache,
      cachedAt,
      status: batch.failures.length ? 'review' : undefined,
      message: batch.failures.length ? `Imported ${items.length} official events, but ${batch.failures.length} linked event page${batch.failures.length === 1 ? '' : 's'} could not be fetched.` : undefined
    };
  },

  async squarespace(source, context) {
    const listing = await fetchPage(source.url, context.cacheDir);
    const eventLinks = absoluteLinks(listing.text, listing.finalUrl, /\/events\/\d{4}\/\d{1,2}\/\d{1,2}\/[^"'#?]+/i).slice(0, 50);
    const batch = await fetchPageBatch(eventLinks, context.cacheDir);
    const items = [];
    let usedCache = listing.fromCache;
    let cachedAt = listing.cachedAt;
    for (const { url, page } of batch.pages) {
      usedCache ||= page.fromCache;
      cachedAt ||= page.cachedAt;
      const event = extractJsonLdEvents(page.text)[0];
      if (!event) continue;
      const cleanName = decodeHtml(String(event.name || '')).replace(/\s+—\s+Grape Vine Springs Winery$/i, '').trim();
      if (/^(?:bingo|trivia|class|tour|tasting)\b/i.test(cleanName)) continue;
      const item = jsonLdToItem({ ...event, name: cleanName, url }, source, url);
      if (item && item.date >= context.today) items.push(item);
    }
    return {
      items,
      fromCache: usedCache,
      cachedAt,
      status: batch.failures.length ? 'review' : undefined,
      message: batch.failures.length ? `Imported ${items.length} official events, but ${batch.failures.length} linked event page${batch.failures.length === 1 ? '' : 's'} could not be fetched.` : undefined
    };
  },

  async spotapps(source, context) {
    const page = await fetchPage(source.url, context.cacheDir);
    const records = parseSpotAppsCalendar(page.text)
      .filter((record) => entertainmentEvent({ name: record.title }))
      .filter((record) => record.date >= context.today)
      .map((record) => baseItem(source, {
        artist: activityTitle(record.title) ? '' : record.title,
        title: record.title,
        date: record.date,
        time: record.time,
        endTime: record.endTime,
        sourceURL: page.finalUrl,
        notes: ''
      }));
    return { items: records, fromCache: page.fromCache, cachedAt: page.cachedAt };
  },

  async palaceRss(source, context) {
    const page = await fetchPage(source.url, context.cacheDir);
    const items = parsePalaceRss(page.text)
      .filter((item) => item.date >= context.today)
      .map((item) => baseItem(source, { ...item, notes: '' }));
    return { items, fromCache: page.fromCache, cachedAt: page.cachedAt };
  }
};

function baseItem(source, fields) {
  return {
    artist: fields.artist || '',
    title: fields.title || '',
    venueId: source.id,
    venueName: source.name,
    date: fields.date || '',
    time: fields.time || '',
    endTime: fields.endTime || '',
    sourceURL: fields.sourceURL || source.url,
    sourceLabel: source.label,
    notes: fields.notes || ''
  };
}

function normalizeItem(item, venues) {
  const venue = venues.get(item.venueId);
  const normalized = {
    artist: cleanText(item.artist),
    title: cleanText(item.title),
    venueId: String(item.venueId || ''),
    venueName: cleanText((venue && venue.name) || item.venueName),
    date: String(item.date || ''),
    time: String(item.time || ''),
    endTime: String(item.endTime || ''),
    sourceURL: String(item.sourceURL || ''),
    sourceLabel: cleanText(item.sourceLabel),
    notes: cleanText(item.notes)
  };
  if (!normalized.title || !normalized.venueId || !normalized.venueName || !/^\d{4}-\d{2}-\d{2}$/.test(normalized.date) || !/^\d{2}:\d{2}$/.test(normalized.time)) return null;
  if (normalized.endTime && !/^\d{2}:\d{2}$/.test(normalized.endTime)) return null;
  try {
    const parsed = new URL(normalized.sourceURL);
    if (!/^https?:$/.test(parsed.protocol)) return null;
  } catch {
    return null;
  }
  return normalized;
}

function jsonLdToItem(event, source, fallbackURL) {
  const title = cleanText(event.name);
  const start = parseEventDate(event.startDate);
  const end = parseEventDate(event.endDate);
  if (!title || !start || !start.time) return null;
  const artist = activityTitle(title) ? '' : inferArtist(title, event.performer);
  return baseItem(source, {
    artist,
    title,
    date: start.date,
    time: start.time,
    endTime: end && (end.date === start.date || (end.time < start.time &&
      Date.parse(end.date) - Date.parse(start.date) === 86400000)) ? end.time : '',
    sourceURL: validHttpUrl(event.url) || fallbackURL,
    notes: /cancel/i.test(event.eventStatus || '') ? "Canceled on the venue calendar. Check before changing the guide." :
      /postpon|reschedul/i.test(event.eventStatus || '') ? "Postponed or rescheduled. Confirm the new time." : ''
  });
}

function extractJsonLdEvents(html) {
  const events = [];
  for (const match of String(html).matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      walkJson(JSON.parse(match[1]), (value) => {
        const type = value && value['@type'];
        if ([].concat(type).some(t=>/^(?:Music|Social|Theater|PerformingArts)?Event$/.test(t))) events.push(value);
      });
    } catch {
      // A malformed JSON-LD block must not invalidate other valid event blocks.
    }
  }
  return events;
}

function walkJson(value, visitor) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const child of value) walkJson(child, visitor);
    return;
  }
  visitor(value);
  for (const child of Object.values(value)) walkJson(child, visitor);
}

function parseEventDate(value) {
  if (!value) return null;
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return { date: text, time: '' };
  const naive = text.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/);
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text);
  if (naive && !hasZone) return { date: naive[1], time: `${naive[2]}:${naive[3]}` };
  const date = new Date(text);
  if (Number.isNaN(date.valueOf())) return null;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: CHICAGO,
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date).filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function parseGoogleCalendarUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const title = cleanText(parsed.searchParams.get('text'));
    const dates = String(parsed.searchParams.get('dates') || '').split('/');
    const start = parseCompactDate(dates[0]);
    const end = parseCompactDate(dates[1]);
    if (!title || !start || !start.time) return null;
    return { title, date: start.date, time: start.time, endTime: end && end.date === start.date ? end.time : '' };
  } catch {
    return null;
  }
}

function parseCompactDate(value) {
  const match = String(value || '').match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (!match) return null;
  if (match[7]) return parseEventDate(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6] || '00'}Z`);
  return { date: `${match[1]}-${match[2]}-${match[3]}`, time: `${match[4]}:${match[5]}` };
}

function parseSpotAppsCalendar(html) {
  const records = [];
  const text = String(html);
  const starts = [...text.matchAll(/<div class="day-card has-events"[^>]*data-date="(\d{4}-\d{2}-\d{2})"/gi)];
  for (let index = 0; index < starts.length; index += 1) {
    const match = starts[index];
    const date = match[1];
    const segment = text.slice(match.index, index + 1 < starts.length ? starts[index + 1].index : text.length);
    const entryPattern = /<span class="ev-time">([^<]+)<\/span>\s*<span class="ev-title">([^<]+)<\/span>/gi;
    for (const entry of segment.matchAll(entryPattern)) {
      const range = parseTimeRange(decodeHtml(entry[1]));
      if (!range.time) continue;
      records.push({ date, title: cleanText(decodeHtml(entry[2])), ...range });
    }
  }
  return records;
}

function parsePalaceRss(xml) {
  const records = [];
  for (const itemMatch of String(xml).matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const item = itemMatch[1];
    const title = cleanText(xmlValue(item, 'title'));
    const link = cleanText(xmlValue(item, 'link'));
    const description = decodeHtml(xmlValue(item, 'description')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const categories = [...item.matchAll(/<category>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/category>/gi)].map((match) => cleanText(decodeHtml(match[1])));
    if (!categories.some((category) => /Palace (?:Arts Center|Theatre)/i.test(category))) continue;
    if (!categories.some((category) => /Live Entertainment|Concert|Music/i.test(category))) continue;
    const range = description.match(/(\d{2})\/(\d{2})\/(\d{4})\s+to\s+/);
    if (!range) continue;
    const year = Number(range[3]);
    const occurrencePattern = /(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})\s+at\s+((?:\d{1,2}(?::\d{2})?\s*(?:&\s*)?)+\s*(?:a\.?m\.?|p\.?m\.?))/gi;
    for (const occurrence of description.matchAll(occurrencePattern)) {
      const month = monthNumber(occurrence[1]);
      const date = `${year}-${String(month).padStart(2, '0')}-${String(occurrence[2]).padStart(2, '0')}`;
      const meridiem = /a\.?m\.?/i.test(occurrence[3]) ? 'am' : 'pm';
      const times = [...occurrence[3].matchAll(/\d{1,2}(?::\d{2})?/g)].map((match) => normalizeClock(`${match[0]} ${meridiem}`)).filter(Boolean);
      for (const time of times) {
        records.push({ artist: activityTitle(title) ? '' : title, title, date, time, endTime: '', sourceURL: link });
      }
    }
  }
  return records;
}

function xmlValue(xml, tag) {
  const match = String(xml).match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, 'i'));
  return match ? match[1].trim() : '';
}

function absoluteLinks(html, baseURL, pathPattern) {
  const links = [];
  for (const match of String(html).matchAll(/(?:href|data-full-url)=["']([^"']+)["']/gi)) {
    const raw = decodeHtml(match[1]);
    try {
      const url = new URL(raw, baseURL);
      if (url.protocol.startsWith('http') && pathPattern.test(url.pathname)) links.push(url.href);
    } catch {
      // Ignore malformed links.
    }
  }
  return [...new Set(links)];
}

async function fetchPage(url, cacheDir) {
  const key = crypto.createHash('sha256').update(url).digest('hex');
  const file = cacheDir ? path.join(cacheDir, `${key}.json`) : '';
  let cached = null;
  if (file) {
    try {
      const candidate = JSON.parse(await fs.readFile(file, 'utf8'));
      const age = Date.now() - Date.parse(candidate.fetchedAt || 0);
      if (Number.isFinite(age) && age <= 72 * 60 * 60 * 1000) cached = candidate;
    } catch { /* no usable cache */ }
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' }
    });
    const text = await response.text();
    const result = { text, status: response.status, finalUrl: response.url || url, fromCache: false, cachedAt: '' };
    if (response.status >= 500) throw new Error(`HTTP ${response.status}`);
    if (file && response.status < 400) {
      try {
        await fs.mkdir(cacheDir, { recursive: true });
        await fs.writeFile(file, JSON.stringify({ ...result, fetchedAt: new Date().toISOString() }), 'utf8');
      } catch {
        // Cache failures must not turn a successful first-party fetch into a source failure.
      }
    }
    return result;
  } catch (error) {
    if (cached && cached.text) {
      return { text: cached.text, status: cached.status || 200, finalUrl: cached.finalUrl || url, fromCache: true, cachedAt: cached.fetchedAt || 'unknown time' };
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function mapLimit(values, limit, worker) {
  const results = new Array(values.length);
  let cursor = 0;
  async function run() {
    while (cursor < values.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(values[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, values.length) }, run));
  return results;
}

async function fetchPageBatch(urls, cacheDir) {
  const entries = await mapLimit(urls, 4, async (url) => {
    try {
      return { url, page: await fetchPage(url, cacheDir), error: null };
    } catch (error) {
      return { url, page: null, error };
    }
  });
  return {
    pages: entries.filter((entry) => entry.page),
    failures: entries.filter((entry) => entry.error)
  };
}

function parseTimeRange(value) {
  const parts = cleanText(value).split(/\s*[-–—]\s*/);
  return { time: normalizeClock(parts[0]), endTime: normalizeClock(parts[1]) };
}

function normalizeClock(value) {
  const match = String(value || '').trim().toLowerCase().replace(/\./g, '').match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!match) return '';
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  if (hour > 23 || minute > 59 || (match[3] && hour > 12)) return '';
  if (match[3] === 'am' && hour === 12) hour = 0;
  if (match[3] === 'pm' && hour !== 12) hour += 12;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function wineryEvent(event){
  const loc=event.location,addr=loc?.address;
  return entertainmentEvent(event)&&/^cross timbers winery(?: llc)?$/i.test(cleanText(loc?.name||""))&&
    /^805 N(?:orth)?\.? Main St(?:reet)?\.?$/i.test(addr?.streetAddress||"")&&
    /^grapevine$/i.test(addr.addressLocality)&&/^(?:TX|texas)$/i.test(addr.addressRegion)&&
    (!addr.postalCode||String(addr.postalCode)==="76051")&&/T\d\d:\d\d/.test(event.startDate||"");
}
function entertainmentEvent(event) {
  const text = `${event && event.name || ''} ${event && event.description || ''}`;
  if (/\b(?:closed|closure|private event)\b/i.test(text)) return false;
  return /\b(?:live|music|musical|karaoke|concert|band|dj|trivia|bingo|open mic|singer|songwriter|dueling pianos?|acoustic set|jazz|bluegrass|blues jam)\b/i.test(text);
}

function activityTitle(title) {
  return /\b(?:karaoke|music bingo|trivia|open mic|dj night)\b/i.test(title || '');
}

function inferArtist(title, performer) {
  const performerName = typeof performer === 'string' ? performer : performer && performer.name;
  if (performerName) return cleanText(performerName);
  return cleanText(String(title).replace(/^live music\s*[:\-–—]?\s*/i, '').split(/\s+\|\s+Live\b/i)[0]);
}

function monthNumber(value) {
  const key = String(value || '').slice(0, 3).toLowerCase();
  return ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(key) + 1;
}

function decodeHtml(value) {
  return String(value || '')
    .replace(/&#0*38;|&amp;/gi, '&')
    .replace(/&apos;|&#0*39;|&#x0*27;/gi, "'")
    .replace(/&quot;|&#0*34;/gi, '"')
    .replace(/&nbsp;|&#0*160;/gi, ' ')
    .replace(/&ndash;|&#x0*2013;/gi, '–')
    .replace(/&mdash;|&#x0*2014;/gi, '—')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, decimal) => String.fromCodePoint(Number(decimal)));
}

function stripHtml(value) {
  return decodeHtml(String(value || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function cleanText(value) {
  return decodeHtml(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function validHttpUrl(value) {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function sortItems(a, b) {
  return a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.venueName.localeCompare(b.venueName) || a.title.localeCompare(b.title);
}

function safeError(error) {
  return String(error && error.message || error || 'unknown error').replace(/\s+/g, ' ').slice(0, 240);
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  collect,
  SOURCE_REGISTRY,
  _internals: {
    decodeHtml,
    extractJsonLdEvents,
    jsonLdToItem,
    normalizeClock,
    parseCompactDate,
    parseEventDate,
    parseGoogleCalendarUrl,
    parsePalaceRss,
    parseSpotAppsCalendar,
    parseTimeRange
  }
};
