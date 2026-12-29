(() => {
  "use strict";

  const PARTNERS = ["tolberts", "ajs-on-main", "willhoites"];
  const PARTNER_RANK = new Map(PARTNERS.map((id, index) => [id, index]));
  const CHILL_VENUE_ID = "chill";
  const COLORS = Object.freeze({
    ink: "#171318",
    paper: "#fff5e6",
    white: "#ffffff",
    pink: "#ff2f82",
    orange: "#ff8a2d",
    purple: "#4c246e",
    lavender: "#eadcf4",
  });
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
    if(show.venueId==="palace-theatre"||/tickets? required|ticketed event|advance tickets only/i.test(text))tags.push("Tickets required");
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

  const truncate = (context, text, maxWidth) => {
    let value = String(text || "");
    if (context.measureText(value).width <= maxWidth) return value;
    while (value.length > 2 && context.measureText(value + "…").width > maxWidth) value = value.slice(0, -1);
    return value.trimEnd() + "…";
  };

  const displayFamily = '"Barlow Condensed", Impact, sans-serif';
  const sans = '"DM Sans", Arial, sans-serif';
  // Canvas needs the same spacing as display.css during measurement and drawing.
  const setType = (context, size, weight = 700, family = displayFamily) => {
    context.font = `${weight} ${size}px ${family}`;
    context.letterSpacing = family === displayFamily ? size * .032 + "px" : "0px";
  };

  const drawFittedText = (context, text, x, y, {
    maxWidth,
    maxSize,
    minSize,
    weight,
    family,
  }) => {
    const value = String(text || "");
    let size = maxSize;
    setType(context, size, weight, family);
    while (size > minSize && context.measureText(value).width > maxWidth) {
      size--;
      setType(context, size, weight, family);
    }
    context.fillText(truncate(context, value, maxWidth), x, y);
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
    image.src = new URL("../assets/grl-pick-neon.svg#bright", window.location.href).href;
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

  const drawSlide = (canvas, page, pageNumber, totalPages, catalog, batch, logo, room) => {
    canvas.width = BASE_WIDTH * EXPORT_SCALE;
    canvas.height = BASE_HEIGHT * EXPORT_SCALE;
    const context = canvas.getContext("2d");
    context.scale(EXPORT_SCALE, EXPORT_SCALE);
    context.textBaseline = "alphabetic";
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    context.fillStyle = COLORS.ink;
    context.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    context.fillStyle = COLORS.pink;
    context.fillRect(0, 0, 24, BASE_HEIGHT);
    context.fillStyle = COLORS.orange;
    context.fillRect(BASE_WIDTH - 18, 0, 18, BASE_HEIGHT);

    for (const [x, y, color] of [[72, 62, COLORS.orange], [1000, 72, COLORS.pink], [1010, 1260, COLORS.orange]]) {
      context.fillStyle = color;
      star(context, x, y, 20, 8);
      context.fill();
    }

    if (logo) {
      context.save();
      roundedRect(context, 58, 42, 118, 118, 16);
      context.clip();
      coverImage(context, logo, 58, 42, 118, 118);
      context.restore();
      context.lineWidth = 6;
      for (const [offset, color] of [[10, COLORS.pink], [5, COLORS.orange], [0, COLORS.paper]]) {
        context.strokeStyle = color;
        roundedRect(context, 58 - offset, 42 - offset, 118 + 2 * offset, 118 + 2 * offset, 16 + offset);
        context.stroke();
      }
    } else {
      context.fillStyle = COLORS.pink;
      setType(context, 88);
      context.fillText("GRL", 58, 128);
    }

    context.fillStyle = COLORS.paper;
    setType(context, 45);
    context.fillText("GRAPEVINE ROCKS LIVE", 195, 87);
    context.fillStyle = COLORS.orange;
    setType(context, 21, 800, sans);
    context.fillText("YOUR ULTIMATE GUIDE FOR LIVE MUSIC IN GRAPEVINE, TEXAS", 198, 126);

    context.lineWidth = 3;
    context.strokeStyle = COLORS.pink;
    context.fillStyle = COLORS.paper;
    setType(context, 81);
    const guideTitle = batch === "weekend" ? "WEEKEND LIVE MUSIC GUIDE" : "WEEKDAY LIVE MUSIC GUIDE";
    context.strokeText(guideTitle, 56, 248, 968);
    context.fillText(guideTitle, 56, 248, 968);
    context.fillStyle = COLORS.orange;
    context.fillRect(58, 257, 520, 5);
    context.fillStyle = COLORS.paper;
    setType(context, 52);
    context.fillText(longDate(page.date).toUpperCase(), 58, 315);
    if (page.parts > 1) {
      context.fillStyle = COLORS.orange;
      setType(context, 31, 900, sans);
      context.textAlign = "right";
      context.fillText("PART " + page.part + " OF " + page.parts, 1020, 311);
      context.textAlign = "left";
    }

    const venues = venueMap(catalog);
    const rowTop = 340;
    const rowHeight = room ? (page.shows.length === 3 ? 160 : 203) : Math.floor(846/page.shows.length);
    page.shows.forEach((show, index) => {
      const venue = venues.get(show.venueId);
      const partner = partnerVenue(show.venueId);
      const y = rowTop + index * rowHeight;
      context.fillStyle = index % 2 ? COLORS.white : COLORS.paper;
      roundedRect(context, 54, y, 972, rowHeight - 7, 12);
      context.fill();
      if (partner) {
        context.save();
        roundedRect(context, 54, y, 972, rowHeight - 7, 12);
        context.clip();
        context.fillStyle = PARTNER_RANK.get(show.venueId) % 2 ? COLORS.orange : COLORS.pink;
        context.fillRect(54, y, 12, rowHeight - 7);
        context.restore();
      }

      const mid = y + (rowHeight - 7) / 2;
      const size = Math.min(1.7, rowHeight / 100);
      context.fillStyle = COLORS.ink;
      if (partner) {
        context.fillStyle = PARTNER_RANK.get(show.venueId) % 2 ? COLORS.orange : COLORS.pink;
        roundedRect(context, 74, mid - (show.endTime ? 48 : 37)*size, 106, 27, 8);
        context.fill();
        context.fillStyle = COLORS.ink;
        star(context, 87, mid - (show.endTime ? 35 : 24)*size, 9, 4);
        context.fill();
        setType(context, 15, 900, sans);
        context.fillText("PARTNER", 101, mid - (show.endTime ? 35 : 24)*size + 5);
      }
      drawFittedText(context, show.isNotice?"Notice":displayTime(show.time), 75, mid + (partner ? (show.endTime ? 9 : 21) : (show.endTime ? 0 : 11))*size, {
        maxWidth:212, maxSize:Math.floor(34*size), minSize:24, weight:900, family:sans,
      });
      if (show.endTime) drawFittedText(context, "to " + displayTime(show.endTime), 75, mid + (partner ? 33 : 28)*size, {
        maxWidth:212, maxSize:Math.floor(22*size), minSize:20, weight:800, family:sans,
      });
      const billing = showName(show).split(" | ")[0]
        .replace(/^The Texas Tenors: Deep in the Heart of Christmas$/i, "The Texas Tenors")
        .replace(/^Monday Night Open Jam hosted by /i, "Open Jam with ")
        .replace(/^(?:Tuesday|Thursday) Night Karaoke with /i, "Karaoke with ");
      drawFittedText(context, billing.toUpperCase(), 310, mid + size*2, {
        maxWidth:690, maxSize:Math.floor(44*size), minSize:24, family:displayFamily,
      });
      const price = /^(?:free|no cover|\$\d+(?:\.\d{2})?)$/i.test(show.cover) ? " · " + show.cover : "";
      drawFittedText(context, (venue?.name || "Venue TBA") + restrictions(show) + price, 310, mid + size*32, {
        maxWidth:690, maxSize:Math.floor(25*size), minSize:19, weight:800, family:sans,
      });
    });
    if (room) {
      const y = rowTop + page.shows.length * rowHeight + 7;
      const height = 1182 - y;
      context.save();
      roundedRect(context,54,y,972,height,10);
      context.clip();
      // Keep the venue photo in its original color. Darken only the credit strip.
      coverImage(context,room.image,54,y,972,height);
      context.fillStyle = "#100b15e8";
      context.fillRect(54,y+height-58,972,58);
      context.fillStyle = COLORS.white;
      const venueName = venues.get(room.venueId)?.name;
      const label = room.credit && (room.credit === venueName || room.credit.endsWith(": " + venueName) || room.credit.replaceAll("'", "’").endsWith(venueName?.replaceAll("'", "’"))) ? room.credit : [venueName,room.credit].filter(Boolean).join("  •  ");
      drawFittedText(context,label,78,y+height-20,{maxWidth:920,maxSize:24,minSize:18,weight:850,family:sans});
      context.restore();
    }

    const footerTop = 1198;
    context.fillStyle = COLORS.purple;
    roundedRect(context, 54, footerTop, 972, 95, 14);
    context.fill();
    context.fillStyle = COLORS.white;
    setType(context, 38);
    context.fillText("LIKE, SHARE, FOLLOW & ROCK ON!", 82, footerTop + 45);
    context.fillStyle = COLORS.orange;
    setType(context, 19, 800, sans);
    context.fillText("@GRAPEVINEROCKSLIVE", 82, footerTop + 74);
    context.textAlign = "right";
    context.fillStyle = COLORS.paper;
    context.fillText(`${pageNumber} OF ${totalPages}`, 997, footerTop + 70);
    context.textAlign = "left";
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
      loadLogo,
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

      logoPromise ||= loadLogo();
      const logo = await logoPromise;
      if (version !== renderVersion || !dialog.open) return;
      await document.fonts?.ready;
      const featuredRooms = new Set();
      for (let index = 0; index < pages.length; index++) {
        if (version !== renderVersion || !dialog.open) return;
        const page = pages[index];
        const figure = element("figure", "grl-guide-slide");
        const canvas = element("canvas");
        const previewLabel = `${batch.value === "weekend" ? "Weekend" : "Weekday"} live guide for ${longDate(page.date)}`;
        drawSlide(canvas, page, index + 1, pages.length, activeCatalog, batch.value, logo, await loadRoom(page, featuredRooms));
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
