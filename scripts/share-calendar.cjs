"use strict";
// Render the homepage calendar for clients that read only the initial HTML.
// Use the site's actual schedule and venue order, including the Chicago clock.
const fs = require("node:fs");
const path = require("node:path");
const {createRequire} = require("node:module");
const {pathToFileURL} = require("node:url");
const {createHash} = require("node:crypto");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const template = path.join(__dirname, "share-calendar.html");
const imagePath = "assets/grl-live-calendar.jpg";
const videoPath = "assets/grl-live-calendar.mp4";
const maxRows = 6;

function clock(time) {
  const [hour, minute] = time.split(":").map(Number);
  return (hour % 12 || 12) + ":" + String(minute).padStart(2,"0") + (hour < 12 ? " AM" : " PM");
}

async function lineup(catalog, instant = Date.now()) {
  // Give the public guide one immutable snapshot. A failed validation must
  // never silently replace today's card with the built-in sample schedule.
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [instant])); }
    static now() { return instant; }
  }
  let validationError;
  const window = {
    location: new URL("https://grl.test/"), fetch: async () => Response.json(catalog),
    setTimeout, clearTimeout
  };
  const file = path.join(root, "guide.js");
  vm.runInNewContext(fs.readFileSync(file, "utf8"), {
    window, URL, Date: Clock, Intl, structuredClone, AbortController, TextEncoder,
    console:{ warn:(_, cause) => { validationError = cause; } }
  }, {filename:file});
  const guide = window.GRLGuide;
  const result = await guide.ready;
  if (result.source !== "packaged" || result.revision !== catalog.revision)
    throw new Error("Guide could not load the selected public schedule", {cause:validationError});
  const {tonight, next, local} = guide.homeSchedule();
  for (const file of ["listing-photos.js", "show-media.js", "spotlight.js"]) {
    vm.runInNewContext(fs.readFileSync(path.join(root, file), "utf8"), {window}, {filename:file});
  }
  const spotlight = window.GRLSpotlight(local.date);
  const venues = guide.getVenues();
  const date = tonight.length ? local.date : next[0]?.date;
  const shows = tonight.length ? tonight : next.filter(s => s.date === date);
  const order = new Map(venues.map((v, i) => [v.id, i]));
  const rows = shows.sort((a,b) => a.date.localeCompare(b.date) ||
    order.get(a.venueId) - order.get(b.venueId) || a.time.localeCompare(b.time) ||
    a.title.localeCompare(b.title, "en", {sensitivity:"base"}) || a.id.localeCompare(b.id)
  ).map(s => {
    const venue = venues[order.get(s.venueId)];
    // Only remove generic copy when the actual artist field confirms the name.
    const artist = s.title.replace(/^live music\s*[:-]\s*/i, "").replace(/\s+[·|]\s+live (in|at) .+$/i, "");
    return {
      name: artist === s.artist ? artist : s.title,
      venueId:s.venueId, venue: venue.name.replace(/^(Tolbert’s|Willhoite’s) Restaurant(?: & Chili Parlor)?$/, "$1"),
      time: s.date < local.date ? "Until " + clock(s.endTime) : clock(s.time)
    };
  });
  return {date, spotlight, rows:rows.slice(0,maxRows), more:Math.max(0,rows.length - maxRows)};
}

function dateLabel(date, year = false) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone:"America/Chicago", weekday:"short", month:"short", day:"numeric",
    year: year ? "numeric" : undefined
  }).format(new Date(date + "T12:00:00Z"));
}

// Animate the pick and both Live labels. The photograph, times, rows and date are held
// fixed. Mirror the second half of the symmetric four-second CSS cycle.
async function encodePulse(page) {
  const fps = 24, frames = 4 * fps;
  const temp = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "grl-glow-"));
  const frame = n => path.join(temp, String(n).padStart(3, "0") + ".png");
  const video = path.join(temp, "preview.mp4");
  try {
    for (let n = 0; n <= frames / 2; n++) {
      await page.evaluate(ms => {
        for (const a of document.getAnimations()) if (a.animationName === "grl-live") a.currentTime = ms;
      }, n * 1000 / fps);
      await page.screenshot({path:frame(n)});
      if (n > 0 && n < frames / 2) fs.linkSync(frame(n),frame(frames - n));
    }
    // Some preview clients play just once. Keep four beats in a single
    // compact silent clip, with no duplicated audio or independent timelines.
    require("node:child_process").execFileSync(process.env.FFMPEG || "ffmpeg", [
      "-nostdin","-loglevel","error","-framerate",String(fps),"-i",path.join(temp,"%03d.png"),
      "-vf","loop=loop=3:size=" + frames + ":start=0,scale=out_color_matrix=bt709,format=yuv420p",
      "-an","-c:v","libx264","-threads","3","-preset","veryfast","-crf","16",
      "-g",String(frames*4),"-colorspace","bt709","-color_trc","bt709","-color_primaries","bt709",
      "-movflags","+faststart",video
    ], {timeout:60000});
    const bytes = fs.readFileSync(video);
    if (bytes.length < 10000 || bytes.length > 2000000 || bytes.toString("ascii",4,8) !== "ftyp")
      throw Error("Invalid calendar animation");
    return bytes;
  } finally { fs.rmSync(temp, {recursive:true, force:true}); }
}

async function render(browser, model, animated = false) {
  const page = await browser.newPage({reducedMotion:"no-preference",viewport:{width:1200,height:630},deviceScaleFactor:1});
  try {
    await page.goto(pathToFileURL(template).href);
    await page.evaluate(async ({rows, more, date, spotlight}) => {
      const select = q => document.querySelector(q);
      const body = document.body;
      select("figure").dataset.artist = spotlight.artist;
      select("figure img").src = "../" + spotlight.src;
      select("figure img").alt = spotlight.alt;
      select(".subject").textContent = spotlight.artist;
      body.classList.add("count-" + rows.length);
      body.classList.toggle("few", rows.length <= 3);
      body.classList.toggle("sparse", rows.length <= 2);
      if (!rows.length) {
        select("header").remove();
        select("aside").hidden = false;
      } else {
        select("header div").textContent = date;
        if (more) select(".edition").textContent = "· " + rows.length + " of " + (rows.length + more);
      }
      for (const item of rows) {
        const row = select("template").content.firstElementChild.cloneNode(true);
        row.querySelector("time").textContent = item.time;
        row.querySelector("h2").textContent = item.name;
        row.querySelector("p").dataset.sign = item.venueId;
        row.querySelector("p").textContent = item.venue;
        select("section").append(row);
      }
      await Promise.all(Array.from(document.images, i => i.decode()));
      await document.fonts.ready;
      if ([...document.fonts].some(face => face.status !== "loaded")) throw Error("Missing GRL font");
      for (const el of document.querySelectorAll("time, h2, p")) {
        const min = el.matches("p") ? 23 : el.matches("time") ? 24 : 32;
        let size = parseFloat(getComputedStyle(el).fontSize);
        while (size > min && (el.scrollWidth > el.clientWidth || (el.matches("h2") && el.clientHeight > 105)))
          el.style.fontSize = --size + "px";
      }
      const overflow = [...document.querySelectorAll("h1, header, time")].some(el => el.scrollWidth > el.clientWidth);
      const pulses = document.getAnimations().filter(a => a.animationName === "grl-live");
      if (pulses.length !== 3 || !select(".ed-pick") || !select(".ed-name b") || !select(".ed-live"))
        throw Error("Missing calendar mark, Live label or shared clock");
      for (const a of pulses) { a.pause(); a.currentTime = 0; }
      if (select("main").scrollHeight > innerHeight || overflow) throw Error("Calendar overflows link image");
    }, {...model, date:model.date && dateLabel(model.date)});
    const still = await page.screenshot({type:"jpeg",quality:95});
    return animated ? {still, clip:await encodePulse(page)} : still;
  } finally { await page.close(); }
}

async function launch() {
  const {chromium} = createRequire(path.join(__dirname,"scout/package.json"))("playwright-core");
  return chromium.launch(process.env.GRL_CHROME_EXECUTABLE ?
    {executablePath:process.env.GRL_CHROME_EXECUTABLE} : {channel:"chrome"});
}

function altText({date, rows, more, spotlight}) {
  const listing = date ? dateLabel(date, true) + ". " +
    rows.map(r => r.time + " " + r.name + " at " + r.venue.replace(/\.$/, "")).join(". ") +
    (more ? ". Plus " + more + " more" : "") + ". " : "";
  return "Grapevine Rocks Live music guide. " + listing + "Artist spotlight: " + spotlight.alt;
}

// Keep a stable asset path for old shares. Change the URL only for visible
// changes, so bots can fetch a fresh card without committing a new file per day.
function metadata(html, model) {
  const digest = createHash("sha256").update(JSON.stringify(model));
  for (const file of [__filename, template, "live-glow.css", "spotlight.css", "photo-finish.js", model.spotlight.src.split("?")[0],
    "assets/grl-pick-mark.svg", "assets/barlow-condensed-bold.woff2", "assets/dm-sans.woff2"]) {
    digest.update(fs.readFileSync(path.resolve(root, file)));
  }
  const key = (model.date || "guide") + "-" + digest.digest("hex").slice(0,12);
  const base = html.match(/<link rel="canonical" href="(https:[^"]+\/)">/)?.[1];
  if (!base) throw new Error("Missing canonical homepage URL");
  const url = new URL(imagePath + "?v=" + key, base).href;
  const video = new URL(videoPath + "?v=" + key, base).href;
  const alt = altText(model).replaceAll("&","&amp;").replaceAll('"',"&quot;")
    .replaceAll("<","&lt;").replaceAll(">","&gt;").replace(/\s+/g, " ");
  for (const tag of ["og:image","og:image:secure_url","twitter:image","og:image:alt","twitter:image:alt","og:video","og:video:secure_url"]) {
    const pattern = new RegExp('(<meta (?:property|name)="' + tag + '" content=")[^"]*(">)',"g");
    if (html.match(pattern)?.length !== 1) throw new Error("Missing or duplicate " + tag);
    const value = tag.endsWith(":alt") ? alt : tag.startsWith("og:video") ? video : url;
    html = html.replace(pattern, (_, start, end) => start + value + end);
  }
  return html;
}

async function publish(catalog, instant = Date.now(), dir = root) {
  const model = await lineup(catalog, instant);
  const file = path.join(dir,"index.html");
  const image = path.join(dir,imagePath);
  const video = path.join(dir,videoPath);
  const before = fs.readFileSync(file, "utf8");
  const after = metadata(before, model);
  if (before === after && [image, video].every(f => fs.existsSync(f) && fs.statSync(f).size > 10000)) return false;
  const browser = await launch();
  try {
    const {still:bytes, clip} = await render(browser, model, true);
    if (bytes.length < 10000 || bytes.length > 1000000) throw Error("Unexpected preview file size");
    fs.writeFileSync(image, bytes);
    fs.writeFileSync(video, clip);
    fs.writeFileSync(file, after);
    return true;
  } finally { await browser.close(); }
}

if (require.main === module) {
  const catalog = JSON.parse(fs.readFileSync(process.argv[2] || path.join(root,"owner-content.json"),"utf8"));
  publish(catalog).then(changed => console.log("Public revision", catalog.revision,
    changed ? "updated the calendar preview." : "has the same calendar preview."))
    .catch(e => { console.error(e); process.exitCode = 1; });
}
module.exports = {launch, lineup, render, metadata, publish};
