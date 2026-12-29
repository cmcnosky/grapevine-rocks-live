(() => {
  "use strict";

  const PARTNERS = ["tolberts", "ajs-on-main", "willhoites"];
  const PARTNER_RANK = new Map(PARTNERS.map((id, index) => [id, index]));
  const CHILL_VENUE_ID = "chill";
  const BASE_WIDTH = 1080;
  const BASE_HEIGHT = 1350;
  const EXPORT_SCALE = 2;
  const MAX_ROWS = 7;

  const element = (tag, className = "", text = "") => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const records = catalog => Array.isArray(catalog?.shows)
    ? catalog.shows
    : Array.isArray(catalog?.events) ? catalog.events : [];

  const parseDate = value => new Date(String(value || "") + "T12:00:00Z");
  const isoDate = date => date.toISOString().slice(0, 10);
  const addDays = (value, count) => {
    const date = parseDate(value);
    date.setUTCDate(date.getUTCDate() + count);
    return isoDate(date);
  };

  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))
    && !Number.isNaN(parseDate(value).valueOf());

  const normalizedStart = (value, batch) => {
    const date = validDate(value) ? parseDate(value) : new Date();
    const weekday = date.getUTCDay();
    const mondayOffset = (weekday + 6) % 7;
    date.setUTCDate(date.getUTCDate() - mondayOffset + (batch === "weekend" ? 4 : 0));
    return isoDate(date);
  };

  const dateRange = (start, batch) => Array.from(
    { length: batch === "weekend" ? 3 : 4 },
    (_, index) => addDays(start, index),
  );

  const longDate = value => new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(parseDate(value));

  const shortDate = value => new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(parseDate(value));

  const timeMinutes = value => {
    const match = String(value || "").match(/^(\d{1,2}):(\d{2})/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : 24 * 60;
  };

  const displayTime = value => {
    const match = String(value || "").match(/^(\d{1,2}):(\d{2})/);
    if (!match) return "Time TBA";
    const hour = Number(match[1]);
    const minute = match[2];
    return `${hour % 12 || 12}:${minute} ${hour >= 12 ? "PM" : "AM"}`;
  };

  const showName = show => String(show?.title || show?.artist || "Live music").trim();
  const sourceItems = show => Array.isArray(show?.sources)
    ? show.sources.filter(source => source && source.url)
    : [];

  const safeUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (_error) {
      return "";
    }
  };

  const venueMap = catalog => new Map((catalog?.venues || []).map(venue => [venue.id, venue]));

  const partnerVenue = venueId => PARTNER_RANK.has(venueId);

  const venuePriority = venueId => partnerVenue(venueId)
    ? PARTNER_RANK.get(venueId)
    : venueId === CHILL_VENUE_ID ? 1000 : 100;

  // The venue sequence is a publishing rule: partner venues lead in Jaime's
  // specified order, the remaining rooms are alphabetical, and Chill is last.
  const venueOrder = (aId, bId, venues) => {
    const rank = venuePriority(aId) - venuePriority(bId);
    if (rank) return rank;
    if (aId === bId) return 0;
    return String(venues.get(aId)?.name || "").localeCompare(
      String(venues.get(bId)?.name || ""),
      "en-US",
      { sensitivity: "base" },
    );
  };

  // Match guide.js publication rules, excluding cancellations from social graphics and captions.
  const eligibleForGuide = show => show && show.approved !== false && show.published !== false &&
    show.draft !== true && show.confirmed !== false && (show.status == null || show.status === "" ||
      (typeof show.status === "string" && /^(scheduled|confirmed|approved|published)$/i.test(show.status)));

  const graphicOrder = (a, b, venues) =>
    venueOrder(a.venueId, b.venueId, venues)
    || timeMinutes(a.time) - timeMinutes(b.time)
    || showName(a).localeCompare(showName(b), "en-US", { sensitivity: "base" });

  const guideOrder = (a, b, venues) =>
    String(a.date).localeCompare(String(b.date))
    || graphicOrder(a, b, venues);

  const restrictions=show=>{
    const text=[show.cover,show.summary,show.title,show.genres].join(" "),tags=[];
    if(/\bVIP tickets? required/i.test(show.cover || ""))tags.push("VIP tickets required");
    else if(show.venueId==="palace-theatre"||/tickets? required|ticketed event|advance tickets only/i.test(text))tags.push("Tickets required");
    if(/\b21\s*\+|\b21 and (?:over|up|older)/i.test(text))tags.push("21+");
    return tags.length?" · "+tags.join(" · "):"";
  };
  const publishedInRange = (catalog, dates) => {
    const wanted = new Set(dates);
    const venues = venueMap(catalog);
    return records(catalog)
      .filter(show => eligibleForGuide(show) && wanted.has(show.date) && venues.has(show.venueId))
      .concat((catalog.edition?.notices||[]).filter(n=>wanted.has(n.date)&&venues.has(n.venueId)).map(n=>({...n,isNotice:true,time:""})))
      .sort((a, b) => guideOrder(a, b, venues));
  };

  const splitPages = (catalog, dates) => {
    const venues = venueMap(catalog);
    const selected = publishedInRange(catalog, dates);
    const pages = [];
    for (const date of dates) {
      const dayShows = selected.filter(show => show.date === date).sort((a, b) => graphicOrder(a, b, venues));
      const pageCount = Math.ceil(dayShows.length / MAX_ROWS);
      const baseSize = pageCount ? Math.floor(dayShows.length / pageCount) : 0;
      const largerPages = pageCount ? dayShows.length % pageCount : 0;
      let offset = 0;
      for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
        const size = baseSize + (pageIndex < largerPages ? 1 : 0);
        pages.push({ date, shows: dayShows.slice(offset, offset + size), part: pageIndex + 1, parts: pageCount });
        offset += size;
      }
    }
    return pages;
  };

  const displayFamily = '"Barlow Condensed", Impact, sans-serif';
  const sans = '"DM Sans", Arial, sans-serif';
  // Canvas needs the same spacing as display.css during measurement and drawing.
  const setType = (context, size, weight = 700, family = displayFamily) => {
    context.font = `${weight} ${size}px ${family}`;
    context.letterSpacing = family === displayFamily ? size * .032 + "px" : "0px";
  };

  const roundedRect = (context, x, y, width, height, radius = 14) => {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
  };

  const star = (context, cx, cy, outer, inner, points = 5) => {
    context.beginPath();
    for (let index = 0; index < points * 2; index++) {
      const radius = index % 2 ? inner : outer;
      const angle = -Math.PI / 2 + index * Math.PI / points;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (index === 0) context.moveTo(x, y); else context.lineTo(x, y);
    }
    context.closePath();
  };

  const coverImage = (context, image, x, y, width, height) => {
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const sourceWidth = width / scale;
    const sourceHeight = height / scale;
    const sourceX = (image.naturalWidth - sourceWidth) / 2;
    const sourceY = (image.naturalHeight - sourceHeight) / 2;
    context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
  };

  const loadLogo = () => new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    // Use the vector artwork so the logo remains crisp in the 2x PNG export.
    image.src = new URL("../assets/grl-pick-mark.svg", window.location.href).href;
  });

  const loadRoom = async (page, featuredRooms) => {
    if (page.shows.length > 3) return null;
    const rooms = page.shows.map(show => show.venueId).filter(id => window.GRLPhotos?.venues?.[id]?.src?.startsWith("assets/photos/venues/"));
    const venueId = rooms.find(id => !featuredRooms.has(id)) || rooms[0];
    const photo = window.GRLPhotos?.venues?.[venueId];
    if (!photo?.src?.startsWith("assets/photos/venues/")) return null;
    const image = new Image();
    image.src = new URL("../" + photo.src, window.location.href).href;
    try { await image.decode(); featuredRooms.add(venueId); return { image, venueId, credit: photo.credit }; }
    catch { return null; }
  };

  const loadMarks = async () => {
    const marks = new Map();
    await Promise.all([...PARTNERS,"guitar"].map(async id => {
      const img = new Image();
      img.src = new URL(id==="guitar" ? "../assets/bill-guitar.svg" :
        "../assets/venue-marks/"+id+(id === "ajs-on-main"?".webp":".png"),location.href);
      try { await img.decode(); marks.set(id,img); } catch { /* Use the venue's printed name. */ }
    }));
    return marks;
  };

  // Fit the complete billing. Shrink and wrap first, then condense only a
  // particularly long word. Never clip a second act or a restriction.
  function printLines(ctx, value, cx, cy, width, height, cap, color, weight = 900) {
    const words = value.trim().split(/\s+/);
    let size = Math.floor(cap), lines;
    do {
      setType(ctx,size,weight);
      lines = [words[0]];
      for (const word of words.slice(1)) {
        const next = lines.at(-1) + " " + word;
        if (ctx.measureText(next).width <= width) lines[lines.length-1] = next;
        else lines.push(word);
      }
      if (size * lines.length <= height && lines.every(line => ctx.measureText(line).width <= width * 1.12)) break;
      size -= 1;
    } while (size > 12);
    const step = Math.min(size,height/lines.length);
    setType(ctx,step,weight);
    ctx.fillStyle = color;
    lines.forEach((line,i) => ctx.fillText(line,cx,cy + (i-(lines.length-1)/2)*step,width));
  }

  const drawSlide = (canvas, page, pageNumber, totalPages, catalog, batch, logo, room, marks = new Map()) => {
    canvas.width = BASE_WIDTH * EXPORT_SCALE;
    canvas.height = BASE_HEIGHT * EXPORT_SCALE;
    const ctx = canvas.getContext("2d");
    ctx.scale(EXPORT_SCALE, EXPORT_SCALE);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.imageSmoothingQuality = "high";
    const venues = venueMap(catalog);
    const ink = "#0b0a0b", paper = "#fff0ce";
    const theme = window.GRLPoster.theme(page.date);
    const text = (value,x,y,color,size,width,weight=900,family=displayFamily) => {
      ctx.fillStyle=color;
      setType(ctx,size,weight,family);
      ctx.fillText(value,x,y,width);
    };
    const spark = (x,y,r,color) => {
      ctx.fillStyle = color;
      star(ctx,x,y,r,r*.424);
      ctx.fill();
    };
    ctx.fillStyle = paper;
    ctx.fillRect(0,0,1080,1350);
    ctx.fillStyle = ink;
    ctx.fillRect(14,14,1052,1322);
    for (const side of [-1,1]) {
      spark(540+side*455,78,48,theme.red);
      spark(540+side*375,78,41,theme.blue);
      spark(540+side*415,121,21,theme.gold);
    }
    const date = parseDate(page.date);
    const weekday = date.toLocaleDateString("en-US",{weekday:"long",timeZone:"UTC"}).toUpperCase();
    const number = (date.getUTCMonth()+1)+"/"+date.getUTCDate();
    setType(ctx,115,900);
    const dayWidth=Math.min(420,ctx.measureText(weekday).width);
    const numWidth=Math.min(230,ctx.measureText(number).width);
    text(weekday,540-numWidth/2-10,82,paper,115,dayWidth);
    text(number,540+dayWidth/2+10,82,theme.gold,115,numWidth);
    const header = batch === "weekend" ? "WEEKEND LIVE MUSIC GUIDE" : "WEEKDAY LIVE MUSIC GUIDE";
    const part = page.parts > 1 ? "   •   PART "+page.part+" OF "+page.parts : "";
    text(header+"   •   "+date.getUTCFullYear()+part,540,163,paper,30,955,850,sans);

    const drawShow = (show,x,y,w,h) => {
      const venue = venues.get(show.venueId);
      const colors = window.GRLPoster.theme(show.date,show.venueId);
      const mid = x+w/2;
      const pos = i => y+h*i;
      ctx.save();
      roundedRect(ctx,x,y,w,h,18);
      ctx.clip();
      ctx.fillStyle=ink;
      ctx.fillRect(x,y,w,h);
      ctx.fillStyle=colors.frame;
      ctx.globalAlpha=.23;
      for (let i=0;i<11;i++) for(let j=0;j<11-i;j++){
        const radius=2.4-.16*(i+j);
        ctx.beginPath();
        ctx.arc(x+i*9,y+j*9,radius,0,Math.PI*2);
        ctx.moveTo(x+w-i*9+radius,y+h-j*9);
        ctx.arc(x+w-i*9,y+h-j*9,radius,0,Math.PI*2);
        ctx.fill();
      }
      ctx.globalAlpha=1;
      for(const [inset,lineWidth,color] of [[0,10,colors.frame],[9,2,colors.title]]){
        ctx.strokeStyle=color;
        ctx.lineWidth=lineWidth;
        roundedRect(ctx,x+inset,y+inset,w-2*inset,h-2*inset,18-inset);
        ctx.stroke();
      }
      const isPartner = partnerVenue(show.venueId);
      const mark=marks.get(show.venueId);
      const name = (venue?.name||"Venue TBA").replace(/ Restaurant(?: & Chili Parlor)?$/,"").toUpperCase();
      const markHeight = Math.min(h*.20,115);
      if (mark) {
        const scale=Math.min((w-95)/mark.naturalWidth,markHeight/mark.naturalHeight);
        const mw=scale*mark.naturalWidth, mh=scale*mark.naturalHeight;
        ctx.drawImage(mark,mid-mw/2,pos(.155)-mh/2,mw,mh);
      } else {
        printLines(ctx,name,mid,pos(.16),w-86,markHeight,Math.min(59,h*.14),paper);
      }
      if (isPartner && marks.has("guitar")) {
        const icon=marks.get("guitar");
        ctx.drawImage(icon,x+19,y+12,Math.min(59,h*.15),h*.24);
        spark(x+w-41,pos(.139),22,colors.frame);
        spark(x+w-66,pos(.196),12,theme.gold);
      } else {
        for(const side of [-1,1]) spark(mid+side*(w/2-29),pos(.155),16,colors.frame);
      }
      if(isPartner) text("GRL PARTNER",mid,pos(.303),theme.gold,Math.min(26,h*.072),w-60,900,sans);
      const price = /^(?:free|no cover|\$\d+(?:\.\d{2})?)$/i.test(show.cover) ? " · "+show.cover : "";
      const tags = (restrictions(show)+price).replace(/^ · /,"").toUpperCase();
      const from = isPartner ? .36 : .28;
      const to = show.isNotice ? .91 : tags ? .68 : .75;
      printLines(ctx,showName(show).toUpperCase(),mid,pos((from+to)/2),w-43,h*(to-from),Math.min(88,h*.24),colors.title);
      if (!show.isNotice) {
        if(tags) text(tags,mid,pos(.748),paper,Math.min(30,h*.077),w-40,900,sans);
        const time = displayTime(show.time) + (show.endTime ? "–"+displayTime(show.endTime) : "");
        const height=Math.min(h*.16,77);
        setType(ctx,height*.83,700);
        const width=Math.min(w-58,ctx.measureText(time).width+36);
        ctx.translate(mid,pos(tags ? .882 : .857));
        ctx.rotate(-.025);
        ctx.fillStyle="#bd201d";
        ctx.fillRect(-width/2,-height/2,width,height);
        text(time,0,1,"#fff9ee",height*.83,width-18,700);
      }
      ctx.restore();
    };
    // One balanced block per row, preserving venue priority across rows and pages.
    const counts = [[],[1],[2],[1,2],[2,2],[2,3],[3,3],[2,2,3]][page.shows.length];
    const bottom = room ? (counts.length === 1 ? 684 : 872) : 1152;
    const rowHeight = (bottom-198-(counts.length-1)*10)/counts.length;
    let idx=0;
    counts.forEach((n,row)=>{
      const w = (1024-(n-1)*10)/n;
      for(let col=0;col<n;col++) drawShow(page.shows[idx++],28+(w+10)*col,198+row*(rowHeight+10),w,rowHeight);
    });
    if (room) {
      const y=bottom+12;
      coverImage(ctx,room.image,28,y,1024,1152-y);
      ctx.fillStyle="#0c0b0be8";
      ctx.fillRect(28,1100,1024,52);
      const venue=venues.get(room.venueId)?.name;
      const tidy = str => String(str||"").replaceAll("'","’").trim();
      const credit = room.credit && tidy(room.credit).endsWith(tidy(venue)) ? room.credit :
        [venue,room.credit].filter(Boolean).join(" • ");
      text(credit,540,1126,paper,25,985,800,sans);
    }
    ctx.fillStyle=paper;
    ctx.fillRect(28,1167,1024,5);
    if(logo) ctx.drawImage(logo,44,1185,125,125);
    text("GRAPEVINE ROCKS LIVE",542,1231,paper,78,702);
    text("@GRAPEVINEROCKSLIVE    •    LIKE, SHARE, FOLLOW & ROCK ON!",542,1292,theme.gold,24,745,850,sans);
    spark(982,1212,28,theme.red);
    text(pageNumber+" / "+totalPages,982,1276,theme.blue,37,104);
  };

  const canvasBlob = canvas => new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("The PNG could not be generated.")), "image/png");
  });

  const slug = value => String(value || "guide")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const captionText = (catalog, dates, batch) => {
    const venues = venueMap(catalog);
    const shows = publishedInRange(catalog, dates);
    if (!shows.length) return "";
    const lines = [
      "GRAPEVINE ROCKS LIVE",
      `${batch === "weekend" ? "Weekend" : "Weekday"} Live Music Guide · ${shortDate(dates[0])}–${shortDate(dates.at(-1))}`,
      "",
    ];
    for (const date of dates) {
      const dayShows = shows.filter(show => show.date === date);
      if (!dayShows.length) continue;
      lines.push(longDate(date).toUpperCase());
      for (const show of dayShows) {
        const partner = partnerVenue(show.venueId) ? "★ " : "";
        lines.push(`${show.isNotice?"Notice":displayTime(show.time)} · ${showName(show)} · ${partner}${venues.get(show.venueId)?.name || "Venue TBA"}${restrictions(show)}`);
      }
      lines.push("");
    }
    lines.push("Your ultimate guide for live music in Grapevine, Texas.");
    lines.push("Like, share, follow & rock on!");
    lines.push("");
    lines.push("Check the live guide for updates and full details.");
    lines.push("https://cmcnosky.github.io/grapevine-rocks-live/#guide");
    lines.push("");
    lines.push("#GrapevineRocksLive #GrapevineTX #LiveMusic #DFWMusic");
    const full = lines.join("\n");
    if (full.length <= 2180) return full;
    // Hold space for the sign-off and link, even on a very busy weekend.
    const compact = lines.map(line => line
      .replace("Tolbert’s Restaurant & Chili Parlor", "Tolbert’s")
      .replace("Willhoite’s Restaurant", "Willhoite’s")
      .replace("PIAF Kitchen + Wine + Bar", "PIAF")
      .replace("Rock & Brews Grapevine", "Rock & Brews")
      .replace("Third Rail at Harvest Hall", "Third Rail")
      .replace("The Texas Tenors: Deep in the Heart of Christmas", "The Texas Tenors")
      .replace("Airport Cities VFW Post 10454", "VFW 10454")
    ).join("\n");
    if (compact.length <= 2180) return compact;
    return [...lines.slice(0,3), ...dates.flatMap(date => {
      const count = shows.filter(show => show.date === date).length;
      return count ? [longDate(date) + " · " + count + (count === 1 ? " listing" : " listings")] : [];
    }), "", "Swipe through for the full lineup.", "", ...lines.slice(-7)].join("\n");
  };

  const checkedAge = (verifiedAt, today) => {
    if (!validDate(verifiedAt)) return null;
    return Math.round((parseDate(today) - parseDate(verifiedAt)) / 86400000);
  };

  const latestCheck = shows => shows
    .map(show => show.verifiedAt)
    .filter(validDate)
    .sort()
    .at(-1) || "";

  const uniqueSources = (shows, venue) => {
    const seen = new Set();
    const sources = [];
    for (const source of shows.flatMap(sourceItems)) {
      const url = safeUrl(source.url);
      if (!url || seen.has(url)) continue;
      seen.add(url);
      sources.push({ label: source.label || "Listing source", url });
    }
    const venueUrl = safeUrl(venue?.url);
    if (venueUrl && !seen.has(venueUrl)) sources.push({ label: `${venue.name} website`, url: venueUrl });
    return sources;
  };

  if (window.GRL_GUIDE_EXPORT_TESTING) {
    window.GRLGuideExportTest = Object.freeze({
      PARTNERS: [...PARTNERS],
      CHILL_VENUE_ID,
      MAX_ROWS,
      outputSize: [BASE_WIDTH * EXPORT_SCALE, BASE_HEIGHT * EXPORT_SCALE],
      normalizedStart,
      dateRange,
      venueMap,
      venueOrder,
      publishedInRange,
      splitPages,
      captionText,
      loadLogo, loadMarks, loadRoom,
      drawSlide,
    });
  }

  window.GRLInstallGuideExport = options => {
    if (!options || document.getElementById("owner-guide-export-trigger")) return;
    const anchor = options.anchor;
    if (!anchor) return;

    const trigger = element("button", "desk-link", "Create social guide");
    trigger.id = "owner-guide-export-trigger";
    trigger.type = "button";
    anchor.after(trigger);

    const dialog = element("dialog", "modal grl-guide-studio");
    dialog.setAttribute("aria-labelledby", "grl-guide-studio-title");
    const head = element("div", "grl-guide-studio-head");
    const title = element("h2", "", "Live Guide Studio");
    title.id = "grl-guide-studio-title";
    const close = element("button", "secondary-button", "Close");
    close.type = "button";
    head.append(title, close);

    const body = element("div", "grl-guide-studio-body");
    body.append(element("p", "grl-guide-lede", "Build the twice-weekly guide from the currently published listings, check venue coverage, and copy the matching caption. Draft changes never appear here until they are published."));

    const controls = element("div", "grl-guide-controls");
    const batchLabel = element("label", "", "Guide edition");
    const batch = element("select");
    batch.id = "grl-guide-batch";
    const weekdayOption = element("option", "", "Monday–Thursday");
    weekdayOption.value = "weekdays";
    const weekendOption = element("option", "", "Friday–Sunday");
    weekendOption.value = "weekend";
    batch.append(weekdayOption, weekendOption);
    batchLabel.append(batch);
    const startLabel = element("label", "", "Start date");
    const start = element("input");
    start.type = "date";
    start.id = "grl-guide-start";
    startLabel.append(start);
    const range = element("p", "grl-guide-range");
    range.setAttribute("aria-live", "polite");
    controls.append(batchLabel, startLabel, range);

    const readiness = element("section", "grl-guide-readiness is-checking");
    readiness.setAttribute("aria-label", "Guide sharing check");
    const readinessHead = element("div", "grl-guide-readiness-head");
    const readinessTitle = element("h3", "", "Before you share");
    const readinessState = element("strong", "grl-guide-readiness-state", "Checking sources…");
    readinessHead.append(readinessTitle, readinessState);
    const readinessMeta = element("div", "grl-guide-readiness-meta");
    const readinessScan = element("span", "", "Latest scan · Checking…");
    const readinessSources = element("span", "", "Source checks · Checking…");
    const readinessRevision = element("span", "", "Published revision · Checking…");
    readinessMeta.append(readinessScan, readinessSources, readinessRevision);
    const readinessCopy = element("p", "grl-guide-readiness-copy", "Loading the latest Show inbox status. Downloads stay available after you manually verify the lineup.");
    readinessCopy.setAttribute("aria-live", "polite");
    const reviewSources = element("button", "secondary-button", "Review in Show inbox");
    reviewSources.type = "button";
    reviewSources.addEventListener("click", () => {
      dialog.close();
      options.selectTab?.("scout", true);
    });
    readiness.append(readinessHead, readinessMeta, readinessCopy, reviewSources);
    const summary = element("p", "grl-guide-summary");

    const tabs = element("div", "grl-guide-tabs");
    tabs.setAttribute("role", "tablist");
    const tabData = [
      ["graphics", "Guide graphics"],
      ["caption", "Caption"],
      ["coverage", "Coverage check"],
      ["help", "How to update shows"],
    ];
    const tabButtons = new Map();
    const panels = new Map();
    for (const [key, label] of tabData) {
      const button = element("button", "", label);
      button.type = "button";
      button.id = `grl-guide-tab-${key}`;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", `grl-guide-panel-${key}`);
      button.setAttribute("aria-selected", key === "graphics" ? "true" : "false");
      button.tabIndex = key === "graphics" ? 0 : -1;
      tabs.append(button);
      tabButtons.set(key, button);
      const panel = element("section", "grl-guide-panel");
      panel.id = `grl-guide-panel-${key}`;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", button.id);
      panel.hidden = key !== "graphics";
      panels.set(key, panel);
    }

    const graphicActions = element("div", "grl-guide-actions");
    const downloadAll = element("button", "primary-button", "Download all PNGs");
    downloadAll.type = "button";
    const exportNote = element("p", "grl-guide-export-note", "Portrait PNGs are 2160 × 2700 pixels. Each day starts with Tolbert’s, AJ’s on Main and Willhoite’s, followed by other venues alphabetically, with Chill last.");
    graphicActions.append(downloadAll, exportNote);
    const slides = element("div", "grl-guide-slides");
    panels.get("graphics").append(graphicActions, slides);

    const captionGrid = element("div", "grl-guide-caption-grid");
    const captionLabel = element("label", "", "Published lineup caption");
    captionLabel.htmlFor = "grl-guide-caption";
    const caption = element("textarea");
    caption.id = "grl-guide-caption";
    caption.readOnly = true;
    const copyCaption = element("button", "primary-button", "Copy caption");
    copyCaption.type = "button";
    const captionStatus = element("p", "grl-guide-caption-status");
    captionStatus.setAttribute("aria-live", "polite");
    captionGrid.append(captionLabel, caption, copyCaption, captionStatus);
    panels.get("caption").append(captionGrid);

    const coverageIntro = element("div", "grl-guide-coverage-intro");
    const coverageCopy = element("div");
    coverageCopy.append(element("h3", "", "Venue coverage checklist"), element("p", "", "Check each venue’s schedule, then tick it off. A quiet night can be intentional."));
    const coverageCount = element("strong");
    coverageIntro.append(coverageCopy, coverageCount);
    const dayAlerts = element("ul", "grl-guide-day-alerts");
    const coverageList = element("ul", "grl-guide-coverage-list");
    panels.get("coverage").append(coverageIntro, dayAlerts, coverageList);

    const help = element("div", "grl-guide-help");
    const helpItems = [
      ["Add or edit a show", "Open Shows, then add a listing or select an existing one. Include the official source and verification date before saving the draft.", "Open Shows", "shows"],
      ["Cancel or restore a show", "Find the listing in Shows and choose Mark cancelled or Restore show. Canceling keeps the record and its links intact; restoring brings it back into the guide.", "Open Shows", "shows"],
      ["Create a recurring run or one-date exception", "Open Operations and choose Create recurring shows. Every generated date is an independent listing, so you can edit, move, cancel, or restore one occurrence without changing the rest of the run.", "Open Operations", "operations"],
      ["Review band and venue submissions", "Open Operations and review the submission inbox. Approve only after confirming the date, time, venue, and source.", "Open Operations", "operations"],
      ["Publish before exporting", "Review changes, then publish. This studio deliberately uses only the public published catalog so the graphic always matches what visitors can see.", "Go to overview", "overview"],
    ];
    for (const [heading, copy, buttonLabel, tab] of helpItems) {
      const card = element("article", "grl-guide-help-card");
      card.append(element("h4", "", heading), element("p", "", copy));
      const button = element("button", "secondary-button", buttonLabel);
      button.type = "button";
      button.addEventListener("click", () => {
        dialog.close();
        options.selectTab?.(tab, true);
      });
      card.append(button);
      help.append(card);
    }
    panels.get("help").append(help);

    body.append(controls, readiness, summary, tabs, ...panels.values());
    dialog.append(head, body);
    document.body.append(dialog);

    let urls = [];
    let logoPromise = null;
    let renderVersion = 0;
    let activeCatalog = null;
    let activeDates = [];

    const clearUrls = () => {
      for (const item of urls) URL.revokeObjectURL(item.url);
      urls = [];
    };

    const activateTab = key => {
      for (const [name, button] of tabButtons) {
        const active = name === key;
        button.setAttribute("aria-selected", String(active));
        button.tabIndex = active ? 0 : -1;
        panels.get(name).hidden = !active;
      }
      tabButtons.get(key)?.focus();
    };

    for (const [key, button] of tabButtons) button.addEventListener("click", () => activateTab(key));

    const scanStamp = value => {
      const date = new Date(Number(value) * 1000);
      if (!Number.isFinite(date.getTime())) return "Not available";
      return new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Chicago",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(date);
    };

    const scanAge = seconds => {
      if (!Number.isFinite(seconds)) return "not available";
      const minutes = Math.max(0, Math.floor((Date.now() / 1000 - seconds) / 60));
      if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
      const hours = Math.floor(minutes / 60);
      const remainder = minutes % 60;
      return remainder ? `${hours}h ${remainder}m ago` : `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    };

    const renderReadiness = async (version, missingDates) => {
      const revision = options.getState?.()?.revision;
      const coverageNote = missingDates.length
        ? `No published listings for ${missingDates.map(shortDate).join(" · ")}. Confirm these dates before sharing. `
        : "";
      readiness.className = "grl-guide-readiness is-checking";
      readinessState.textContent = "Checking sources…";
      readinessScan.textContent = "Latest scan · Checking…";
      readinessSources.textContent = "Source checks · Checking…";
      readinessRevision.textContent = Number.isInteger(revision)
        ? `Published revision · ${revision}`
        : "Published revision · Not available";
      readinessCopy.textContent = coverageNote + "Loading the latest Show inbox status. Downloads stay available after you manually verify the lineup.";

      try {
        if (typeof options.request !== "function") throw new Error("Source status is unavailable");
        const result = await options.request("/scout");
        if (version !== renderVersion || !dialog.open) return;
        const scannedAt = Number(result?.scannedAt);
        const hasScan = Number.isFinite(scannedAt) && scannedAt > 0;
        const checks = Array.isArray(result?.checks) ? result.checks : [];
        const manualChecks = checks.filter(check => check?.status !== "ok");
        const stale = !hasScan || Date.now() / 1000 - scannedAt > 45 * 60;
        const partial = !checks.length || manualChecks.length > 0;
        const needsReview = stale || partial || missingDates.length > 0;

        readiness.className = `grl-guide-readiness ${needsReview ? "is-warning" : "is-ready"}`;
        readinessState.textContent = needsReview ? "Manual check before sharing" : "Sources checked";
        readinessScan.textContent = hasScan
          ? `Latest scan · ${scanStamp(scannedAt)} · ${scanAge(scannedAt)}`
          : "Latest scan · Not available";
        readinessSources.textContent = checks.length
          ? `Source checks · ${checks.length - manualChecks.length} checked · ${manualChecks.length} need review`
          : "Source checks · No current status";
        readinessCopy.textContent = needsReview
          ? coverageNote + `${stale ? "The latest scan is missing or more than 45 minutes old. " : ""}${partial ? `${manualChecks.length || "Some"} source ${manualChecks.length === 1 ? "check needs" : "checks need"} review. ` : ""}Open Show inbox and manually verify the lineup before sharing. Downloads remain available after verification.`
          : `The scan is within 45 minutes and all ${checks.length} source ${checks.length === 1 ? "check is" : "checks are"} complete. Verify the final lineup before sharing.`;
      } catch (_error) {
        if (version !== renderVersion || !dialog.open) return;
        readiness.className = "grl-guide-readiness is-warning";
        readinessState.textContent = "Manual check before sharing";
        readinessScan.textContent = "Latest scan · Couldn’t load";
        readinessSources.textContent = "Source checks · Couldn’t load";
        readinessCopy.textContent = coverageNote + "Current source status could not be loaded. Open Show inbox and manually verify the lineup before sharing. Downloads remain available after verification.";
      }
    };

    const renderCoverage = (catalog, inRange, missingDates) => {
      coverageList.replaceChildren();
      dayAlerts.replaceChildren();
      const allShows = records(catalog).filter(eligibleForGuide);
      const venues = venueMap(catalog);
      const venueIds = new Set(venues.keys());
      const orderedIds = [...venueIds].filter(id => venues.has(id)).sort((a, b) => venueOrder(a, b, venues));

      for (const date of missingDates) {
        dayAlerts.append(element("li", "", `${longDate(date)} has no published listings. Confirm that this is intentional before exporting.`));
      }

      const today = options.localDate?.() || isoDate(new Date());
      let warningCount = 0;
      for (const venueId of orderedIds) {
        const venue = venues.get(venueId);
        const venueRangeShows = inRange.filter(show => show.venueId === venueId);
        const venueAllShows = allShows.filter(show => show.venueId === venueId);
        const checked = latestCheck(venueAllShows);
        const age = checkedAge(checked, today);
        const sourceMissing = venueRangeShows.some(show => !sourceItems(show).length);
        const needsScheduleCheck = !venueRangeShows.length;
        const stale = age === null || age > 4;
        const warnings = [];
        if (needsScheduleCheck) warnings.push("No shows listed for this venue. Check its calendar.");
        if (sourceMissing) warnings.push("One or more listings has no source link.");
        if (stale) warnings.push(checked ? `Latest recorded source check is ${age} days old.` : "No source-check date is recorded.");
        if (warnings.length) warningCount++;

        const row = element("li", `grl-guide-coverage-row${partnerVenue(venueId) ? " is-partner" : ""}${warnings.length ? " is-warning" : ""}`);
        const checkbox = element("input");
        checkbox.type = "checkbox";
        checkbox.setAttribute("aria-label", `Mark ${venue.name} checked`);
        const name = element("div", "grl-guide-coverage-name");
        name.append(element("strong", "", venue.name));
        if (partnerVenue(venueId)) name.append(element("span", "grl-partner-badge", "GRL Partner"));
        const status = element("div", "grl-guide-check-meta");
        status.append(element("strong", "", `${venueRangeShows.length} published ${venueRangeShows.length === 1 ? "show" : "shows"}`));
        status.append(document.createElement("br"));
        status.append(document.createTextNode(checked ? `Last source check: ${shortDate(checked)}` : "Last source check: not recorded"));
        const sourceBlock = element("div");
        const links = element("div", "grl-guide-source-links");
        for (const source of uniqueSources([...venueRangeShows, ...venueAllShows], venue).slice(0, 4)) {
          const link = element("a", "", source.label);
          link.href = source.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          links.append(link);
        }
        if (!links.childElementCount) links.append(element("span", "grl-guide-warning", "No source link recorded"));
        sourceBlock.append(links);
        for (const warning of warnings) sourceBlock.append(element("div", "grl-guide-warning", warning));
        row.append(checkbox, name, status, sourceBlock);
        coverageList.append(row);
      }
      coverageCount.textContent = warningCount
        ? `${warningCount} ${warningCount === 1 ? "venue needs" : "venues need"} review`
        : missingDates.length ? "Review missing dates" : "Coverage checks are current";
    };

    const render = async () => {
      const version = ++renderVersion;
      clearUrls();
      slides.replaceChildren();
      captionStatus.textContent = "";
      downloadAll.disabled = true;
      activeCatalog = options.getPublishedCatalog?.();
      if (!activeCatalog) {
        summary.textContent = "The published catalog is not available. Close this window, refresh, and try again.";
        return;
      }
      start.value = normalizedStart(start.value || options.localDate?.(), batch.value);
      activeDates = dateRange(start.value, batch.value);
      range.textContent = `${longDate(activeDates[0])} through ${longDate(activeDates.at(-1))}`;
      const selected = publishedInRange(activeCatalog, activeDates);
      const missingDates = activeDates.filter(date => !selected.some(show => show.date === date));
      renderReadiness(version, missingDates);
      summary.replaceChildren();
      summary.append(element("span", "", `${selected.length} published ${selected.length === 1 ? "listing" : "listings"}`));
      summary.append(element("span", "", `${new Set(selected.map(show => show.venueId)).size} venues`));
      summary.append(element("strong", "", "Published records only · canceled and draft shows excluded"));
      caption.value = captionText(activeCatalog, activeDates, batch.value);
      if (caption.value.includes("Swipe through for the full lineup.")) summary.append(element("span", "", "The full lineup is on the slides. The caption uses daily totals to fit."));
      copyCaption.disabled = !caption.value;
      renderCoverage(activeCatalog, selected, missingDates);

      const pages = splitPages(activeCatalog, activeDates);
      if (!pages.length) {
        slides.append(element("p", "grl-guide-empty", "There are no published shows in this date range. Check Coverage before creating a guide."));
        return;
      }

      logoPromise ||= Promise.all([loadLogo(),loadMarks()]);
      const [logo,marks] = await logoPromise;
      if (version !== renderVersion || !dialog.open) return;
      await Promise.allSettled(['900 42px "Barlow Condensed"','700 42px "Barlow Condensed"','850 26px "DM Sans"']
        .map(font => document.fonts?.load(font)));
      await document.fonts?.ready;
      const featuredRooms = new Set();
      for (let index = 0; index < pages.length; index++) {
        if (version !== renderVersion || !dialog.open) return;
        const page = pages[index];
        const figure = element("figure", "grl-guide-slide");
        const canvas = element("canvas");
        const previewLabel = `${batch.value === "weekend" ? "Weekend" : "Weekday"} live guide for ${longDate(page.date)}`;
        drawSlide(canvas, page, index + 1, pages.length, activeCatalog, batch.value, logo, await loadRoom(page, featuredRooms), marks);
        const blob = await canvasBlob(canvas);
        if (version !== renderVersion || !dialog.open) return;
        const url = URL.createObjectURL(blob);
        const filename = `grl-${batch.value === "weekend" ? "weekend" : "weekday"}-guide-${page.date}${page.part > 1 ? `-${page.part}` : ""}.png`;
        urls.push({ url, filename });
        const preview = element("img");
        preview.src = url;
        preview.alt = previewLabel;
        preview.width = BASE_WIDTH;
        preview.height = BASE_HEIGHT;
        const figcaption = element("figcaption");
        figcaption.append(element("span", "", `${shortDate(page.date)}${page.part > 1 ? ` · Part ${page.part}` : ""}`));
        const download = element("button", "secondary-button", "Download PNG");
        download.type = "button";
        download.addEventListener("click", () => {
          const link = element("a");
          link.href = url;
          link.download = filename;
          link.click();
        });
        figcaption.append(download);
        figure.append(preview, figcaption);
        slides.append(figure);
      }
      downloadAll.disabled = !urls.length;
    };

    batch.addEventListener("change", () => {
      start.value = normalizedStart(start.value || options.localDate?.(), batch.value);
      render();
    });
    start.addEventListener("change", () => {
      start.value = normalizedStart(start.value, batch.value);
      render();
    });

    copyCaption.addEventListener("click", async () => {
      if (!caption.value) return;
      try {
        await navigator.clipboard.writeText(caption.value);
        captionStatus.textContent = "Caption copied.";
      } catch (_error) {
        caption.focus();
        caption.select();
        captionStatus.textContent = "Caption selected. Use your device’s Copy command.";
      }
    });

    downloadAll.addEventListener("click", () => {
      for (const file of urls) {
        const link = element("a");
        link.href = file.url;
        link.download = file.filename;
        link.click();
      }
    });

    trigger.addEventListener("click", () => {
      const state = options.getState?.();
      if (state && (!state.signedIn || state.busy)) return;
      const today = options.localDate?.() || isoDate(new Date());
      const weekday = parseDate(today).getUTCDay();
      batch.value = weekday >= 5 || weekday === 0 ? "weekend" : "weekdays";
      start.value = normalizedStart(today, batch.value);
      dialog.showModal();
      render();
      close.focus();
    });

    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      renderVersion++;
      clearUrls();
      trigger.focus();
    });
  };
})();
