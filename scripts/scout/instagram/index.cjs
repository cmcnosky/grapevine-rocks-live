"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");

const execFileAsync = promisify(execFile);
const {readEmbed,accountMedia,merged}=require("./feed.cjs");
const {recover,confirm}=require("./recover.cjs");
const {knownPoster,recheckGuide}=require("./guide-check.cjs");
const PROFILE_URL = "https://www.instagram.com/grapevinerockslive/";
const SOURCE_LABEL = "GRL Instagram";
const SCOUT_UA = "GRLCalendarScout/1.0 (+https://cmcnosky.github.io/grapevine-rocks-live/)";
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function normalize(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function decodeEntities(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function shortcodeFromPk(value) {
  let number = BigInt(String(value).replace(/^POLARIS_/, ""));
  if (number === 0n) return "A";
  let result = "";
  while (number > 0n) {
    result = B64[Number(number % 64n)] + result;
    number /= 64n;
  }
  return result;
}

function postURL(node) {
  if (node.sourceURL) return node.sourceURL;
  const kind = node.product_type === "clips" || node.media_type === 2 ? "reel" : "p";
  return `https://www.instagram.com/${kind}/${shortcodeFromPk(node.pk)}/`;
}

function shortcodeFor(node) {
  if (node.code) return node.code;
  const match = String(node.sourceURL || "").match(/\/(?:p|reel)\/([\w-]+)/);
  return match?.[1] || shortcodeFromPk(node.pk);
}

async function get(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeout || 20000);
  try {
    const response = await fetch(url, {
      redirect: options.binary ? "manual" : "follow",
      signal: controller.signal,
      headers: {
        "user-agent": options.userAgent || SCOUT_UA,
        accept: options.accept || "text/html,application/xhtml+xml,image/avif,image/webp,image/*,*/*;q=0.8",
      },
    });
    if(options.binary && response.status>=300&&response.status<400&&response.headers.has("location")&&(options.depth||0)<3) {
      await response.body?.cancel();
      return get(safeMediaURL(new URL(response.headers.get("location"),url).href),{...options,depth:(options.depth||0)+1});
    }
    if(options.binary&&response.ok){
      if(!/^image\/(jpeg|jpg|png|webp|avif)/i.test(response.headers.get("content-type")||""))throw Error("Expected a photo");
      let size=0;const parts=[];
      for await(const chunk of response.body){
        if((size+=chunk.length)>16*1024*1024)throw Error("Poster exceeds reader limit");
        parts.push(chunk);
      }
      return Buffer.concat(parts);
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

async function poster(src){
  const u=safeMediaURL(src);
  try{return await get(u,{binary:true})}
  catch(error){
    if(error.cause?.code||error.name==="AbortError"||/^HTTP 5/.test(error.message))return get(u,{binary:true});
    throw error;
  }
}

function findTimeline(value) {
  const stack = [value];
  let best = null;
  while (stack.length) {
    const item = stack.pop();
    if (Array.isArray(item)) {
      stack.push(...item);
      continue;
    }
    if (!item || typeof item !== "object") continue;
    for(const candidate of [item.polaris_ordered_timeline_connection,item.polaris_timeline_connection]){
      if(!candidate?.edges)continue;
      if (!best || candidate.edges.length > best.edges.length) best = candidate;
    }
    stack.push(...Object.values(item));
  }
  return best;
}

function extractProfileNodes(html) {
  const scriptPattern = /<script[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  let best = null;
  while ((match = scriptPattern.exec(html))) {
    try {
      const timeline = findTimeline(JSON.parse(match[1]));
      if (timeline && (!best || timeline.edges.length > best.edges.length)) best = timeline;
    } catch {
      // Instagram includes unrelated JSON blocks. Only valid timeline blocks matter.
    }
  }
  if (!best?.edges?.length) return [];
  const seen = new Set();
  return best.edges
    .map((edge) => edge?.node)
    .filter((node) => node?.pk && node?.caption?.text)
    .filter((node) => {
      if (seen.has(node.pk)) return false;
      seen.add(node.pk);
      return true;
    });
}

function candidateImage(node) {
  if (node.imageURL) return node.imageURL;
  const candidates = node?.image_versions2?.candidates || [];
  return [...candidates].sort((a, b) => (b.width * b.height) - (a.width * a.height))[0]?.url || node.display_uri || "";
}

function safeMediaURL(value) {
  const url = new URL(decodeEntities(value));
  if(url.username||url.password||url.port)throw Error("invalid media url");
  const allowed = ["instagram.com", "cdninstagram.com", "fbcdn.net"];
  if (url.protocol !== "https:" || !allowed.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`)))
    throw new Error(`rejected non-Instagram media host: ${url.hostname}`);
  return url.href;
}

function stripMarkup(value) {
  return decodeEntities(String(value || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/^\s*grapevinerockslive\s*/i, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .trim();
}

function extractEmbed(html, fallback) {
  const captionMatch = html.match(/<div class=["']Caption["'][^>]*>([\s\S]*?)<\/div>/i);
  const imageMatch = html.match(/<img[^>]+class=["'][^"']*EmbeddedMediaImage[^"']*["'][^>]+src=["']([^"']+)/i)
    || html.match(/<img[^>]+src=["']([^"']+)["'][^>]+class=["'][^"']*EmbeddedMediaImage/i);
  return {
    ...fallback,
    caption: { text: captionMatch ? stripMarkup(captionMatch[1]) : fallback.accessibilityCaption || "" },
    imageURL: imageMatch ? decodeEntities(imageMatch[1]) : fallback.imageURL,
  };
}

async function readGuideImage(url) {
  const html=await get(url+"embed/captioned/",{timeout:9000});
  if(!html.includes(url)||!/<span class=["']UsernameText["']>grapevinerockslive<\/span>/i.test(html))
    throw Error("Unverified guide post");
  return poster(extractEmbed(html,{}).imageURL);
}

function loadPlaywright() { return require("playwright-core"); }

async function recheckPublic(nodes){
  return recover(nodes,get,extractEmbed);
}
async function discoverPublicPosts() {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome", args:["--disable-quic"], headless: true, env: {PATH:process.env.PATH, HOME:os.homedir(), TMPDIR:os.tmpdir()} });
  try {
    // Read both public tabs. Follow only account-specific links that the page
    // displays normally. Stop at a sign-in prompt, challenge or unchanged grid.
    const unique=new Map(),profileContent=[];
    async function tab(suffix) {
      const page=await browser.newPage();
      try {
        const url=PROFILE_URL+suffix;
        const response=await page.goto(url,{waitUntil:"domcontentloaded",timeout:24000});
        if(!response?.ok()||page.url().split("?")[0]!==url)return;
        const links=page.locator('a[href*="/grapevinerockslive/p/"],a[href*="/grapevinerockslive/reel/"]');
        await links.first().waitFor({state:"attached",timeout:16000});
        await page.waitForTimeout(1100);
        // Public grid labels often describe only the picture. Use the caption
        // actually attached to this account in the public timeline.
        const json=await page.locator('script[type="application/json"]').allTextContents();
        const timeline=extractProfileNodes(json.filter(s=>s.includes("timeline_connection")).map(s=>'<script type="application/json">'+s+'</script>').join(""));
        for(const node of timeline){
          if(node.user?.username?.toLowerCase()!=="grapevinerockslive"||!/^[\w-]{5,20}$/.test(node.code))continue;
          const type=node.media_type===2||node.product_type==="clips"?"reel":"p";
          profileContent.push({code:node.code,sourceURL:"https://www.instagram.com/"+type+"/"+node.code+"/",
            caption:{text:node.caption.text},timestamp:node.taken_at||undefined,imageURL:candidateImage(node),
            images:(node.carousel_media||[]).map(candidateImage).filter(Boolean)});
        }
        const seen=new Set();
        const until=Date.now()+16000;
        while(Date.now()<until){
          const before=seen.size;
          const batch=await links.evaluateAll(list=>list.map(a=>{
            const image=a.querySelector("img");
            return {sourceURL:a.href,imageURL:image?.currentSrc||image?.src||"",accessibilityCaption:image?.alt||""};
          }));
          for(const post of batch){
            const m=post.sourceURL.match(/^https:\/\/www\.instagram\.com\/grapevinerockslive\/(p|reel)\/([\w-]{5,20})\/?(?:\?|$)/);
            if(!m)continue;
            const [,type,code]=m;
            seen.add(code);
            if(!unique.has(code)||!unique.get(code).imageURL)unique.set(code,{...post,sourceURL:"https://www.instagram.com/"+type+"/"+code+"/",
              code,product_type:type==="reel"?"clips":"feed",media_type:type==="reel"?2:1});
          }
          if(seen.size===before||await page.locator('input[type=password],iframe[title*="captcha" i],[role=dialog]').count())break;
          await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
          await page.waitForTimeout(1300);
        }
      }finally{await page.close()}
    }
    await Promise.allSettled([tab(""),tab("reels/")]);
    const posts=merged([profileContent,[...unique.values()]]);
    const enriched=[];
    // Use the published timestamp of a post for year inference when available.
    for(let i=0;i<posts.length;i+=4){
      const batch=await Promise.all(posts.slice(i,i+4).map(async post=>{
        if(post.caption?.text&&post.timestamp)return post;
        return confirm(post,get,extractEmbed).catch(()=>null);
      }));
      enriched.push(...batch.filter(Boolean));
    }
    return enriched;
  } finally {
    await browser.close();
  }
}

function parseTsv(tsv) {
  const lines = String(tsv).split(/\r?\n/);
  const words = [];
  let width = 0;
  let height = 0;
  for (let index = 1; index < lines.length; index += 1) {
    const cells = lines[index].split("\t");
    if (cells.length < 12) continue;
    const [level, page, block, paragraph, line, word, left, top, wordWidth, wordHeight, confidence, ...textParts] = cells;
    const text = textParts.join("\t").trim();
    if (level === "1") {
      width = Number(wordWidth);
      height = Number(wordHeight);
    }
    if (level !== "5" || !text) continue;
    words.push({
      text,
      x: Number(left),
      y: Number(top),
      w: Number(wordWidth),
      h: Number(wordHeight),
      confidence: Number(confidence),
      lineKey: `${block}:${paragraph}:${line}`,
    });
  }
  return { words, width, height };
}

function monthNumber(value) {
  const key = normalize(value).slice(0, 3);
  return ({ jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 })[key] || 0;
}

function isoDate(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function guideDates(caption, today) {
  const text = String(caption || "").replace(/[–—]/g, "-");
  const match = text.match(/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s*(\d{1,2})\s*-\s*(?:(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s*)?(\d{1,2})\b/i);
  if (!match) return [];
  const startMonth = monthNumber(match[1]);
  const endMonth = monthNumber(match[3] || match[1]);
  const todayYear = Number(String(today).slice(0, 4));
  const todayMonth = Number(String(today).slice(5, 7));
  let year = todayYear;
  if (startMonth < todayMonth - 6) year += 1;
  if (startMonth > todayMonth + 6) year -= 1;
  const statedEndYear=text.slice(match.index+match[0].length).match(/^\s*,?\s*(20\d{2})\b/);
  if(statedEndYear)year=Number(statedEndYear[1])-(endMonth<startMonth?1:0);
  const start = new Date(Date.UTC(year, startMonth - 1, Number(match[2])));
  let endYear = year;
  if (endMonth < startMonth) endYear += 1;
  const end = new Date(Date.UTC(endYear, endMonth - 1, Number(match[4])));
  if (start.getUTCMonth()!==startMonth-1 || end.getUTCMonth()!==endMonth-1 || end-start>6*86400000) return [];
  const dates = [];
  for (let cursor = start; cursor <= end && dates.length < 7; cursor = new Date(cursor.getTime() + 86400000))
    dates.push(cursor.toISOString().slice(0, 10));
  return dates;
}

function parseClock(raw, meridiem) {
  let value = String(raw || "").replace(/[^0-9:]/g, "");
  if (!value) return "";
  if (!value.includes(":")) {
    if (value.length === 3) value = `${value[0]}:${value.slice(1)}`;
    else if (value.length === 4) value = `${value.slice(0, 2)}:${value.slice(2)}`;
    else value += ":00";
  }
  let [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes > 59) return "";
  if (/p/i.test(meridiem) && hours < 12) hours += 12;
  if (/a/i.test(meridiem) && hours === 12) hours = 0;
  if (hours > 23) return "";
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function parseTimes(raw) {
  const original = String(raw || "").toUpperCase();
  if (/\bMIDNIGHT\b/.test(original) && !/\d/.test(original))
    return [{ time: "", endTime: "00:00" }];
  let text = original
    .toUpperCase()
    .replace(/[–—]/g, "-")
    .replace(/\bNOON\b/g, "12 PM")
    .replace(/\bMIDNIGHT\b/g, "12 AM")
    .replace(/\bP\s*M\b/g, "PM")
    .replace(/\bA\s*M\b/g, "AM")
    .replace(/[|]/g, " ")
    .replace(/\s+/g, " ");
  const range = text.match(/(\d{1,2}(?::\d{1,2})?)\s*(AM|PM)?\s*-\s*(\d{1,2}(?::\d{1,2})?)\s*(AM|PM)/);
  if (range) {
    const endMeridiem = range[4];
    return [{ time: parseClock(range[1], range[2] || endMeridiem), endTime: parseClock(range[3], endMeridiem) }];
  }
  const all = [...text.matchAll(/(\d{1,2}(?::\d{1,2})?)\s*(AM|PM)/g)]
    .map((match) => parseClock(match[1], match[2]))
    .filter(Boolean);
  return [...new Set(all)].map((time) => ({ time, endTime: "" }));
}

function levenshtein(a, b) {
  const prior = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = prior[0];
    prior[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const old = prior[j];
      prior[j] = Math.min(prior[j] + 1, prior[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = old;
    }
  }
  return prior[b.length];
}

function venueIndex(catalog) {
  const venues = (catalog?.catalog || catalog || {}).venues || [];
  const fixed = {
    tolberts: ["tolberts", "tolbert s"],
    willhoites: ["willhoites", "willhoite s"],
    "ajs-on-main": ["ajs on main", "a j s on main"],
    "third-rail": ["third rail"],
    "cross-timbers": ["cross timbers","cross timbers winery","crosstimbers winery"],
    "hop-and-sting": ["hop sting", "hop and sting"],
    "palace-theatre": ["palace theatre"],
    "rock-and-brews": ["rock brews", "rock and brews"],
    "airport-cities-vfw": ["vfw", "airport cities vfw"],
    "grapevine-elks": ["elks lodge", "grapevine elks"],
    "randjs-bar-and-grill": ["r j s", "randjs", "r and j s"],
    "chez-fabien": ["chez fabien"],
    napolis: ["napolis", "napoli s", "napoli s italian kitchen", "napoli s italian kitchen and market","napolis italian kitchen and market","napoli s italian cafe"],
    "bohemian-bull": ["bohemian bull", "bohemian bull grapevine"],
    "grape-vine-springs": ["grape vine springs winery", "grapevine springs winery"],
    piaf: ["piaf"],
    chill: ["chill"],
  };
  return venues.flatMap((venue) => {
    const aliases = new Set([venue.name, ...(venue.aliases || []), ...(fixed[venue.id] || [])].map(normalize).filter(Boolean));
    return [...aliases].map((alias) => ({ alias, venueId: venue.id, venueName: venue.name }));
  });
}

function matchVenue(raw, index) {
  const value = normalize(raw).replace(/\bthe\b/g, " ").replace(/\s+/g, " ").trim();
  if (!value) return null;
  let best = null;
  for (const venue of index) {
    const alias = venue.alias.replace(/\bthe\b/g, " ").replace(/\s+/g, " ").trim();
    let score = value === alias ? 1 : 0;
    if (!score && (value.includes(alias) || alias.includes(value)) && Math.min(value.length, alias.length) >= 3) score = 0.9;
    if (!score) score = 1 - levenshtein(value, alias) / Math.max(value.length, alias.length, 1);
    if (!best || score > best.score) best = { ...venue, score };
  }
  return best?.score >= 0.48 ? best : null;
}

function joinWords(words) {
  const groups = new Map();
  for (const word of words) {
    if (!groups.has(word.lineKey)) groups.set(word.lineKey, []);
    groups.get(word.lineKey).push(word);
  }
  return [...groups.values()]
    .sort((a, b) => Math.min(...a.map((word) => word.y)) - Math.min(...b.map((word) => word.y)))
    .map((line) => line.sort((a, b) => a.x - b.x).map((word) => word.text).join(" "))
    .join(" ")
    .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9)]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanGuideCell(value) {
  return String(value || "")
    .replace(/^\s*\d?\s*(?:MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY)\s*,?\s*/i, "")
    .replace(/^\s*(?:JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|AUG(?:UST)?|SEP(?:T(?:EMBER)?)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)\.?\s*\d{1,2}\b\s*/i, "")
    .replace(/^\s*[-|*]+\s*|\s*[-|*]+\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseGuideTsv(tsv, dates, catalog, sourceURL) {
  const parsed = parseTsv(tsv);
  if (!parsed.width || !parsed.height || !dates.length) return [];
  const index = venueIndex(catalog);
  const quadrants = [
    { x: 0, y: 0.215, w: 0.5, h: 0.28 },
    { x: 0.5, y: 0.215, w: 0.5, h: 0.28 },
    { x: 0, y: 0.49, w: 0.5, h: 0.38 },
    { x: 0.5, y: 0.49, w: 0.5, h: 0.38 },
  ];
  const items = [];
  for (let quadrantIndex = 0; quadrantIndex < quadrants.length && quadrantIndex < dates.length; quadrantIndex += 1) {
    const q = quadrants[quadrantIndex];
    const box = { x: q.x * parsed.width, y: q.y * parsed.height, w: q.w * parsed.width, h: q.h * parsed.height };
    const words = parsed.words.filter((word) => {
      const centerX = word.x + word.w / 2;
      const centerY = word.y + word.h / 2;
      return word.confidence >= 0 && centerX >= box.x && centerX < box.x + box.w && centerY >= box.y && centerY < box.y + box.h;
    });
    const timeLines = new Map();
    for (const word of words) {
      const relativeX = (word.x + word.w / 2 - box.x) / box.w;
      const relativeY = (word.y + word.h / 2 - box.y) / box.h;
      if (relativeX < 0.76 || relativeY < 0.1) continue;
      if (!timeLines.has(word.lineKey)) timeLines.set(word.lineKey, []);
      timeLines.get(word.lineKey).push(word);
    }
    let rows = [...timeLines.values()]
      .map((lineWords) => ({
        y: lineWords.reduce((sum, word) => sum + word.y + word.h / 2, 0) / lineWords.length,
        raw: lineWords.sort((a, b) => a.x - b.x).map((word) => word.text).join(" "),
      }))
      .map((row) => ({ ...row, times: parseTimes(row.raw) }))
      .filter((row) => row.times.length);
    rows.sort((a, b) => a.y - b.y);
    const merged = [];
    for (const row of rows) {
      const prior = merged.at(-1);
      if (prior && Math.abs(prior.y - row.y) < box.h * 0.035) {
        prior.raw += ` ${row.raw}`;
        prior.times = parseTimes(prior.raw);
        prior.y = (prior.y + row.y) / 2;
      } else merged.push({ ...row });
    }
    rows = merged;
    let carryVenue = null;
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      const row = rows[rowIndex];
      const top = rowIndex === 0 ? box.y + box.h * 0.08 : (rows[rowIndex - 1].y + row.y) / 2;
      const bottom = rowIndex === rows.length - 1 ? box.y + box.h : (row.y + rows[rowIndex + 1].y) / 2;
      const rowWords = words.filter((word) => {
        const centerY = word.y + word.h / 2;
        return centerY >= top && centerY < bottom;
      });
      const venueRaw = cleanGuideCell(joinWords(rowWords.filter((word) => (word.x + word.w / 2 - box.x) / box.w < 0.42)));
      const titleRaw = cleanGuideCell(joinWords(rowWords.filter((word) => {
        const x = (word.x + word.w / 2 - box.x) / box.w;
        return x >= 0.42 && x < 0.76;
      })));
      const venue = matchVenue(venueRaw, index) || carryVenue;
      if (venue) carryVenue = venue;
      const title = titleRaw.replace(/^[-|*\s]+|[-|*\s]+$/g, "").trim() || "Instagram listing";
      for (const time of row.times) {
        const uncertainty = [];
        if (!venue) uncertainty.push(`venue OCR was not confidently matched (${venueRaw || "blank"})`);
        if (title === "Instagram listing") uncertainty.push("artist or program OCR was blank");
        if (!time.time) uncertainty.push("start time OCR was unresolved");
        items.push({
          artist: title,
          title,
          venueId: venue?.venueId || "",
          venueName: venue?.venueName || venueRaw,
          date: dates[quadrantIndex],
          time: time.time,
          endTime: time.endTime,
          sourceURL,
          sourceLabel: SOURCE_LABEL,
          notes: `Check OCR against independent source${uncertainty.length ? `; ${uncertainty.join("; ")}` : ""}. OCR text: ${venueRaw} | ${titleRaw} | ${row.raw}`,
        });
      }
    }
  }
  return items;
}

function explicitCaptionDate(caption, today) {
  const match = String(caption || "").match(/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/i);
  if (!match) return "";
  const month = monthNumber(match[1]);
  let year = Number(today.slice(0, 4));
  const thisMonth = Number(today.slice(5, 7));
  if (month < thisMonth - 6) year += 1;
  if (month > thisMonth + 6) year -= 1;
  const statedYear=caption.slice(match.index+match[0].length).match(/^\s*,?\s*(20\d{2})\b/);
  if(statedYear)year=Number(statedYear[1]);
  const date=isoDate(year, month, Number(match[2]));
  return new Date(Date.UTC(year,month-1,Number(match[2]))).toISOString().slice(0,10)===date ? date : "";
}

// Publish only unambiguous schedule lines attributed to the GRL account.
// Never treat the date of a reel or a relative "tonight" as the event date.
function captionRows(node,catalog,today){
  const body=node.caption?.text||"";
  const sourceURL=postURL(node);
  if(!/^https:\/\/www\.instagram\.com\/(?:p|reel)\/[\w-]{5,20}\/$/.test(sourceURL)||
    /cancel|postpon|rescheduled|closed|throwback|recap|last night|sold out/i.test(body))return [];
  const out=[],venues=venueIndex(catalog);
  for(const line of body.split(/\r?\n/)){
    const m=line.trim().match(/^(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*,? +)?([a-z]{3,9}\.? +\d{1,2}(?:st|nd|rd|th)?(?:,? +20\d\d)?)\s*[|:·—–-]\s*([^|·@]{2,90}?)\s+(?:at|@)\s+([^|·]{2,72}?)\s*[|·—–-]\s*(\d{1,2}(?::[0-5]\d)?\s*(?:am|pm)(?:\s*[-–]\s*\d{1,2}(?::[0-5]\d)?\s*(?:am|pm))?)\s*$/i);
    if(!m)continue;
    const date=explicitCaptionDate(m[1],today), artist=m[2].trim();
    if(!date||date<today||/\b(?:near|outside|join us|tonight|tomorrow)\b/i.test(artist))continue;
    if(!/20\d\d/.test(m[1])&&(!node.timestamp||Math.abs(node.timestamp*1000-Date.parse(date))>45*86400000))continue;
    const matches=venues.filter(x=>x.alias===normalize(m[3]));
    if(new Set(matches.map(x=>x.venueId)).size!==1)continue;
    const times=parseTimes(m[4]);
    if(times.length!==1||!times[0].time)continue;
    const {venueId,venueName}=matches[0];
    const posted=Number.isFinite(node.timestamp)&&node.timestamp>0&&node.timestamp<1e10?
      new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago"}).format(new Date(node.timestamp*1000)):"";
    out.push({date,artist,title:artist,venueId,venueName,...times[0],sourceURL,sourceLabel:SOURCE_LABEL,notes:"",evidence:"grl-explicit",...(posted?{posted}:{})});
  }
  return out;
}

function captionFallback(node, catalog, today) {
  const caption = node.caption?.text || "";
  const date = explicitCaptionDate(caption, today);
  if (!date || date < today) return [];
  const index = venueIndex(catalog);
  const normalized = normalize(caption);
  const venues = index.filter((venue) => normalized.includes(venue.alias)).sort((a, b) => b.alias.length - a.alias.length);
  const venue = venues[0];
  const times = parseTimes(caption);
  if (!venue || !times.length) return [];
  const pattern = new RegExp(`([^.!?\\n]{2,80})\\s+(?:at|@)\\s+${venue.alias.replace(/\s+/g, "\\s+")}`, "i");
  const match = normalize(caption).match(pattern);
  const rawTitle = match?.[1]?.split(/\b(?:on|this|join|catch)\b/).at(-1)?.trim() || "Instagram event post";
  const title = /^(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]* )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* [0-9]{1,2}$/i.test(rawTitle) ? "Instagram event post" : rawTitle;
  return times.map((time) => ({
    artist: title === "Instagram event post" ? "" : title,
    title,
    venueId: venue.venueId,
    venueName: venue.venueName,
    date,
    time: time.time,
    endTime: time.endTime,
    sourceURL: postURL(node),
    sourceLabel: SOURCE_LABEL,
    notes: "Caption match. Cross-check against venue schedule.",
  }));
}

function reviewItem(node, reason, dates = []) {
  return {
    artist: "",
    title: "Instagram post needs review",
    venueId: "",
    venueName: "",
    date: dates[0] || "",
    time: "",
    endTime: "",
    sourceURL: postURL(node),
    sourceLabel: SOURCE_LABEL,
    notes: `Review required: ${reason} Caption: ${String(node.caption?.text || "").replace(/\s+/g, " ").slice(0, 500)}`,
  };
}

async function tesseract(imagePath, mode="11") {
  const candidates = [process.env.TESSERACT_PATH, "/opt/homebrew/bin/tesseract", "/usr/local/bin/tesseract", "tesseract"].filter(Boolean);
  let lastError;
  for (const command of candidates) {
    try {
      const result = await execFileAsync(command, [imagePath, "stdout", "--psm", mode, "tsv"], {
        encoding: "utf8",
        timeout: 45000,
        maxBuffer: 16 * 1024 * 1024,
      });
      return result.stdout;
    } catch (error) {
      lastError = error;
      if (error.code !== "ENOENT") break;
    }
  }
  throw lastError || new Error("tesseract is not installed");
}

function uniqueItems(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = [normalize(item.title), item.venueId || normalize(item.venueName), item.date, item.time, item.sourceURL].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function collect({ catalog, today, cacheDir }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(today || ""))) throw new Error("today must be YYYY-MM-DD in America/Chicago");
  const directory = cacheDir || path.join(os.tmpdir(), "grl-instagram-scout");
  fs.mkdirSync(directory, { recursive: true });
  const checks = [];
  const items = [];
  const token=process.env.GRL_INSTAGRAM_TOKEN,batchFile=process.env.GRL_INSTAGRAM_BATCH;
  delete process.env.GRL_INSTAGRAM_TOKEN;
  delete process.env.GRL_INSTAGRAM_BATCH;
  let batch;
  if(batchFile){
    try{batch=JSON.parse(fs.readFileSync(batchFile,"utf8"))}
    catch{batch={failed:true}}
    finally{fs.rmSync(batchFile,{force:true})}
  }
  const api=batch?.posts?.length?batch.posts:token?await accountMedia(token).catch(()=>null):null;
  const [embed,grid]=api&&!batch?.incomplete?[[],[]]:await Promise.all([readEmbed(get).catch(()=>[]),discoverPublicPosts().catch(()=>[])]);
  const direct=merged([api,embed,grid]);
  const extra=api&&!batch?.incomplete?[]:await recheckPublic(direct);
  const nodes=merged([direct,extra]);
  const readable=nodes.filter(n=>n.caption?.text||n.imageURL);
  const sources=[api&&"account feed",embed.length&&"public embed",grid.length&&"public profile tabs",extra.length&&"rechecked Instagram links"].filter(Boolean);
  checks.push({name:"instagram-public-profile",url:PROFILE_URL,status:readable.length?"ok":"error",
    message:readable.length?"Read "+readable.length+" distinct GRL posts via "+sources.join(" and ")+". "+
      (batch?.pages?batch.pages+" account pages read.":api?"":"Public sample only."):"No readable GRL posts. Retrying on the next scan."});
  if(!direct.length&&extra.length){
    checks[0].status="review";checks[0].message="Rechecked "+extra.length+" known posts. Profile unavailable for new posts. Retrying.";
  }
  if(token&&!api||batch?.failed||batch?.renewalPending||batch?.incomplete){
    checks.push({name:"Instagram account connection",url:PROFILE_URL,status:"review",message:batch?.renewalPending?
      "Account renewal pending. Retrying next scan.":batch?.incomplete?"Some account media was incomplete. Also checked public posts.":"Account feed unavailable. Retrying next scan."});
  }
  // A weekly flyer can drop off the public grid well before the weekend.
  // Keep its independent check even when the profile itself fails to load.
  const checkOriginal=async()=>{
    if(checks.some(c=>c.url===catalog.edition?.guideURL&&c.status==="ok"))return;
    const result=await recheckGuide(catalog.edition,today,readGuideImage);
    if(result&&!checks.some(c=>c.url===result.url))checks.push(result);
  };
  if(!readable.length){await checkOriginal();return {items,checks}}
  // Resolve month/day references against the post's own year, never the
  // scan year. Old flyers from the same week in another year must stay old.
  const posted=node=>node.timestamp&&Number.isFinite(node.timestamp)?
    new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago"}).format(new Date(node.timestamp*1000)):today;
  const recent=node=>Date.parse(today)-Date.parse(posted(node))<=14*86400000;
  const range=node=>guideDates(node.caption?.text||node.accessibilityCaption,posted(node));
  const guideNodes=nodes.filter(n=>/\b(?:(?:live\s+)?music\s+(?:guide|lineup|calendar|schedule)|(?:weekend|weekday|weekly)\s+(?:guide|lineup|music)|grlguide|livemusicguide)\b/i.test((n.caption?.text||"")+" "+(n.accessibilityCaption||""))
    || (n.sourceURL.includes("/p/") && range(n).length>1));
  if(readable.length<nodes.length) {
    checks[0].status="review";checks[0].message+=" "+(nodes.length-readable.length)+(nodes.length-readable.length===1?" post unreadable.":" posts unreadable.");
  }
  console.log("Instagram: "+checks[0].message);
  // Inspect the artwork even when the caption is only a holiday greeting.
  // Text from the poster is used for discovery, never as unverified changes.
  const scans=new Map();
  for(const node of nodes.filter(n=>n.timestamp&&recent(n)&&n.sourceURL.includes("/p/")&&!range(n).length)){
    const src=candidateImage(node);
    if(!src)continue;
    try{
      const file=path.join(directory,"instagram-"+shortcodeFor(node)+"-0.jpg");
      fs.writeFileSync(file,await poster(src));
      const text=(await tesseract(file,"6")).split("\n").map(s=>s.split("\t")[11]||"").filter(Boolean).join(" ");
      const dates=guideDates(text,posted(node));
      if(!dates.length||!/(?:grapevin|willhoite|tolbert|live music|music guide)/i.test(text))continue;
      scans.set(node,{file,dates});
      if(!guideNodes.includes(node))guideNodes.push(node);
    }catch{checks.push({name:"instagram-guide-"+shortcodeFor(node),url:postURL(node),status:"review",message:"Could not read the poster image on this post."})}
  }
  for (const node of guideNodes) {
    const url = postURL(node);
    const dates = scans.get(node)?.dates||range(node);
    if (dates.length ? dates.every(date=>date<today) : !recent(node)) continue;
    const imageURL = candidateImage(node);
    if (!dates.length || !imageURL) {
      items.push(reviewItem(node, !dates.length ? "the guide date range could not be resolved." : "the guide image URL was absent.", dates));
      checks.push({ name: `instagram-guide-${shortcodeFor(node)}`, url, status: "review", message: "Guide post found, but its date range or image needs manual review." });
      continue;
    }
    if(catalog.edition?.guideURL===url&&catalog.edition?.guideThrough===dates.at(-1)&&scans.has(node)&&!node.images?.length&&
      knownPoster(catalog.edition,url,fs.readFileSync(scans.get(node).file))){
      checks.push({name:"instagram-guide-"+shortcodeFor(node),url,status:"ok",posterVerified:true,message:"Poster matches the reconciled GRL guide."});
      continue;
    }
    const pages=node.images?.length?node.images:[imageURL];
    for(const [n,imageURL] of pages.entries()){
    const extension = imageURL.includes(".png") ? ".png" : ".jpg";
    const imagePath = path.join(directory, `instagram-${shortcodeFor(node)}-${n}${extension}`);
    try {
      fs.writeFileSync(imagePath, await poster(imageURL));
      const tsv = await tesseract(imagePath);
      const detected = parseGuideTsv(tsv, dates, catalog, url);
      if (!detected.length) {
        items.push(reviewItem(node, "OCR returned no individual rows. Open the exact post and transcribe the guide.", dates));
        checks.push({ name: `instagram-guide-${shortcodeFor(node)}`, url, status: "review", message: "Guide image downloaded, but no individual rows passed OCR parsing." });
      } else {
        items.push(...detected);
        const uncertain = detected.filter((item) => item.notes.startsWith("Check OCR")).length;
        checks.push({
          name: `instagram-guide-${shortcodeFor(node)}`,
          url,
          status: uncertain ? "review" : "ok",
          message: `Extracted ${detected.length} individual listings from the guide image${uncertain ? `; ${uncertain} need field review` : ""}.`,
        });
      }
    } catch (error) {
      items.push(reviewItem(node, `guide image could not be read.`, dates));
      checks.push({ name: `instagram-guide-${shortcodeFor(node)}`, url, status: "review", message: `Public guide found. Image scan failed.` });
    }
    }
  }

  await checkOriginal();
  if (!checks.some(c=>c.name.startsWith("instagram-guide-"))) {
    checks[0].message+=" No current guide in these posts.";
  }
  let captionCount = 0,explicitCount=0;
  for (const node of nodes) {
    const direct=captionRows(node,catalog,today);
    if(direct.length){items.push(...direct);explicitCount+=direct.length;continue;}
    if (guideNodes.includes(node)) continue;
    const fallback = captionFallback(node, catalog, posted(node)).filter(row=>row.date>=today);
    if (fallback.length) {
      captionCount += fallback.length;
      items.push(...fallback);
    }
  }
  checks.push({
    name: "instagram-caption-fallback",
    url: PROFILE_URL,
    status: captionCount ? "review" : "ok",
    message: captionCount
      ? `Found ${captionCount} caption-derived listing${captionCount === 1 ? "" : "s"}; matching against venue schedules.`
      : explicitCount+" explicit schedule lines found in captions.",
  });
  // One service check per guide, even for a long multi-image carousel.
  const consolidated=new Map();
  for(const c of checks){
    const prior=consolidated.get(c.name);
    if(!prior)consolidated.set(c.name,c);
    else if(c.status!=="ok") {prior.message=c.message;prior.status=c.status}
  }
  const publicCodes=api?[]:readable.filter(n=>n.caption?.text&&n.caption.text!==n.accessibilityCaption).map(n=>n.code);
  return { items: uniqueItems(items), checks:[...consolidated.values()],publicCodes,
    posts:nodes.map(({sourceURL,caption,timestamp})=>({sourceURL,caption,timestamp})),connected:!!api&&!batch?.incomplete };
}

module.exports = {
  collect,readPublicPosts:discoverPublicPosts,recheckPublic,
  _test: {
    captionRows,captionFallback,readGuideImage,
    extractProfileNodes,
    guideDates,
    matchVenue,
    parseGuideTsv,
    parseTimes,
    parseTsv,
    postURL,
    safeMediaURL,
    shortcodeFromPk,
    venueIndex,
  },
};
