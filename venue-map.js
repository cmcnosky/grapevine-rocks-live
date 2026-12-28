/* The Grapevine street atlas. Only the map route requests the local map data. */
(() => {
  "use strict";
  const esc = (s) =>
    String(s ?? "").replace(
      /[<>&"']/g,
      (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const normal = (s) =>
    s
      .normalize("NFKD")
      .replace(/[\u0300-\u036f'’]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const short = {
    tolberts: "Tolbert’s",
    "palace-theatre": "Palace Theatre",
    "randjs-bar-and-grill": "R&J’s",
    willhoites: "Willhoite’s",
    "ajs-on-main": "AJ’s on Main",
    "grape-vine-springs": "Grape Vine Springs",
    napolis: "Napoli’s",
    "chez-fabien": "Chez Fabien",
    "airport-cities-vfw": "VFW 10454",
    piaf: "PIAF",
    chill: "Chill",
    "hotel-vin-lobby": "Hotel Vin",
    "third-rail": "Third Rail",
    "hop-and-sting": "Hop & Sting",
    "glass-cactus": "Glass Cactus",
    "rock-and-brews": "Rock & Brews",
    "bohemian-bull": "Bohemian Bull",
    "grapevine-elks": "Elks Lodge",
  };
  const westSide = new Set([
    "palace-theatre",
    "chill",
    "willhoites",
    "chez-fabien",
    "airport-cities-vfw",
    "third-rail",
    "glass-cactus",
    "grapevine-elks",
  ]);
  const downtown = (v) =>
    v.pin && Math.abs(v.pin.lng + 97.0784) < 0.0041 && v.pin.lat > 32.93 && v.pin.lat < 32.944;
  const label = (v) => short[v.id] || v.name;
  const icon = (name) => {
    const paths = {
      search: '<circle cx="10" cy="10" r="6.8"/><path d="m15.1 15.1 6 6"/>',
      arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
      directions: '<path d="m12 2 10 10-10 10L2 12z"/><path d="M9 15v-4h6m-2-2 2 2-2 2"/>',
      plus: '<path d="M4 12h16M12 4v16"/>',
      minus: '<path d="M4 12h16"/>',
      center:
        '<circle cx="12" cy="12" r="7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1.5"/>',
      list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',
      cross: '<path d="m6 6 12 12M6 18 18 6"/>',
      pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
    };
    return `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
  };
  const photo = (v, small = false) =>
    v.photo?.src
      ? `<img ${small ? 'loading="lazy"' : ""} src="${esc((small && v.photo.thumb) || v.photo.src)}" alt="${small ? "" : esc(v.photo.alt || v.name)}">`
      : "";
  const profile = (v) => "#venue/" + encodeURIComponent(v.id);
  const showLink = (s) => "#show/" + encodeURIComponent(s.id);
  const pointOf = (v) => [v.pin.lat, v.pin.lng];
  const directions = (v) =>
    `<a class="am-dir" href="${esc(v.directions)}" target="_blank" rel="noopener noreferrer">${icon("directions")} Directions</a>`;
  const partner = '<span class="grl-partner-badge">GRL Partner</span>';
  const briefAddress = (v) => v.address.split(/, Grapevine/i)[0];
  let catalog = [],
    previous = null,
    activeId = "tolberts",
    resources,
    directId = "";

  function schedule(v) {
    const next = v.nextShow();
    if (!next) return '<p class="am-none">No upcoming shows listed.</p>';
    return `<div class="am-next"><span>On the schedule</span><a href="${showLink(next)}">${esc(next.title)} ${icon("arrow")}</a>
      <p>${next.timeHTML}</p></div>`;
  }

  // Replace only the show that changed. Keep the selected pin, zoom, and search.
  function refreshSchedule() {
    const selected = document.getElementById("grl-map-selection");
    const v = selected && catalog.find(item => item.id === selected.dataset.venueId);
    const current = selected?.querySelector(".am-next,.am-none");
    if (!v || !current || current.contains(document.activeElement)) return;
    const t = document.createElement("template");
    t.innerHTML = schedule(v);
    const fresh = t.content.firstElementChild;
    if (!current.isEqualNode(fresh)) current.replaceWith(fresh);
  }

  function details(v) {
    if (!v)
      return '<div class="am-info am-empty"><h2>No matching venues</h2><p>Try a different name or street.</p><button type="button" data-reset>Show all venues</button></div>';
    return `<div class="am-photo">${photo(v)}</div>
      <div class="am-info">
        <div class="am-heading">
          ${v.partner ? partner : ""}
          <h2><a href="${profile(v)}">${esc(v.name)}</a></h2>
        </div>
        <p class="am-address">${esc(v.address)}</p>
        <div class="am-links">${directions(v)}<a class="am-profile" href="${profile(v)}">Venue guide ${icon("arrow")}</a></div>
        ${schedule(v)}
      </div>`;
  }

  function view(venues, requested) {
    catalog = venues;
    directId = venues.find((v) => v.id === requested)?.id || "";
    if (directId) activeId = directId;
    const selected = venues.find((v) => v.id === activeId) || venues[0];
    return `<section class="atlas" aria-labelledby="grl-map-title">
      <div class="am-title">
        <h1 id="grl-map-title">Venue map<span aria-hidden="true">★</span></h1>
        <div class="am-search">${icon("search")}
          <input id="grl-map-search" type="search" aria-label="Find a venue by name or street" autocomplete="off" placeholder="Find a venue or street">
          <button type="button" data-reset hidden aria-label="Clear search">${icon("cross")}</button></div>
        <div class="am-areas" role="group" aria-label="Map area">
          <button type="button" data-area="main" aria-pressed="true">Main Street</button>
          <button type="button" data-area="city" aria-pressed="false">All Grapevine</button>
        </div>
        <button type="button" class="am-jump" aria-label="Venue list">${icon("list")} <span>Venue list</span></button>
      </div>
      <div class="am-layout">
        <div class="am-stage grl-map-plot" role="group" aria-label="Grapevine street map">
          <div class="am-surface" role="region" aria-label="Street map. Use the arrow keys to pan. Use plus or minus to zoom." tabindex="0"></div>
          <canvas class="am-streets" aria-hidden="true"></canvas>
          <div class="am-marks">${venues
            .filter((v) => v.pin)
            .map(
              (
                v,
              ) => `<button type="button" class="grl-map-marker am-tag" hidden data-map-venue="${esc(v.id)}" aria-pressed="false" aria-label="Show ${esc(v.name.includes(label(v)) ? v.name : label(v) + " · " + v.name)}">
            <span>${v.partner ? '<b aria-hidden="true">★</b>' : ""}${esc(label(v))}</span></button>`,
            )
            .join("")}
            <button type="button" class="am-tag am-group" hidden data-area="main"></button>
          </div>
          <div class="am-zoom" role="group" aria-label="Map controls">
            <button type="button" title="Zoom in" aria-label="Zoom in" data-zoom="1">${icon("plus")}</button>
            <button type="button" title="Zoom out" aria-label="Zoom out" data-zoom="-1">${icon("minus")}</button>
            <button type="button" title="Center selected venue" aria-label="Center selected venue" data-center>${icon("center")}</button>
          </div>
          <div class="am-scale"></div>
          <p class="am-feedback" role="status">Loading streets…</p>
          <div class="am-credit"><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div>
        </div>
        <aside class="am-selected" id="grl-map-selection" aria-live="polite" aria-label="Selected venue" data-venue-id="${esc(selected?.id)}">${details(selected)}</aside>
      </div>
      <section class="am-index" aria-labelledby="am-index-title">
        <div class="am-index-title"><h2 tabindex="-1" id="am-index-title">Venues <span id="grl-map-count" role="status">${venues.length}</span></h2>
          <a href="#guide">Live music guide ${icon("arrow")}</a></div>
        <div id="grl-map-list">${venues
          .map(
            (v) => `<button type="button" class="am-row" data-map-venue="${esc(v.id)}" aria-pressed="false">
          ${photo(v, true)}<span><strong>${esc(v.name)}</strong><small>${esc(briefAddress(v))}</small></span>${icon("pin")}
        </button>`,
          )
          .join("")}</div>
        <p class="am-no-results" hidden>No matches. <button type="button" data-reset>Clear search</button></p>
      </section>
    </section>`;
  }

  function load() {
    if (resources) return resources;
    const lib = window.L
      ? Promise.resolve()
      : new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "assets/maps/leaflet-1.9.4.js";
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
    resources = Promise.all([
      lib,
      fetch("assets/maps/grapevine.json?v=1").then((r) => {
        if (!r.ok) throw new Error("Streets unavailable");
        return r.json();
      }),
    ])
      .then(([, tiles]) =>
        tiles.map(([x, y, shapes, streets]) => ({
          x: x * 4096,
          y: y * 4096,
          paths: Object.fromEntries(Object.entries(shapes).map(([key, d]) => [key, new Path2D(d)])),
          streets,
        })),
      )
      .catch((err) => {
        resources = null;
        throw err;
      });
    return resources;
  }

  // A vector atlas sampled at zoom 14, with coordinates in 4096ths of each tile.
  // Redraw lettering in screen pixels so venue and street names stay legible at every zoom.
  function drawStreets(ctx, tiles, screen) {
    const { w, h, z, ratio, left, top, factor } = screen;
    const u = Math.max(0.48, Math.min(2.7, 2 ** ((z - 16) * 0.78)));
    const labels = [];
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = "#241933";
    ctx.fillRect(0, 0, w, h);
    for (const tile of tiles) {
      const x = tile.x * factor - left,
        y = tile.y * factor - top,
        length = 4096 * factor;
      if (x > w || y > h || x + length < 0 || y + length < 0) continue;
      const { paths } = tile;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(factor, factor);
      ctx.beginPath();
      ctx.rect(-0.5 / factor, -0.5 / factor, 4096 + 1 / factor, 4096 + 1 / factor);
      ctx.clip();
      ctx.lineJoin = ctx.lineCap = "round";
      function area(key, ink) {
        if (!paths[key]) return;
        ctx.fillStyle = ink;
        ctx.fill(paths[key], "evenodd");
      }
      function line(key, color, width) {
        if (!paths[key]) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = width / factor;
        ctx.stroke(paths[key]);
      }
      area("grass", "#213838");
      area("wood", "#215054");
      area("green", "#264941");
      line("creek", "#345987", 2.2 * u);
      area("lake", "#214a76");
      line("lake", "#4b8bb2", 1);
      if (z > 14.5) area("block", z > 15.2 ? "#48355a" : "#382948");
      if (z > 15) line("alley", "#554464", 1.65 * u);
      line("street", "#191324", 5.7 * u);
      line("street", "#69557d", 4.1 * u);
      line("avenue", "#21172a", 7.5 * u);
      line("avenue", "#9275aa", 5.5 * u);
      line("major", "#1f162e", 10 * u);
      line("major", "#ab88c9", 7.5 * u);
      line("freeway", "#251632", 12 * u);
      line("freeway", "#bc8fd7", 9 * u);
      line("main", "#281637", 14 * u);
      line("main", "#ff923e", 10 * u);
      line("rail", "#140f1d", 4.8 * u);
      ctx.lineCap = "butt";
      ctx.setLineDash([(5 * u) / factor, (4 * u) / factor]);
      line("rail", "#cbb7d4", 2.3 * u);
      ctx.restore();
      for (const [rank, name, coords] of tile.streets) {
        if (z < [0, 0, 14.65, 14.1, 15.25][rank]) continue;
        labels.push({ rank, name, coords, x, y });
      }
    }
    return labels.sort((a, b) => a.rank - b.rank);
  }
  const inside = (x, y, w, h, p = 0) => x >= p && x <= w - p && y >= p && y <= h - p;
  const intersects = (a, b, gap = 0) =>
    a.l < b.r + gap && a.r > b.l - gap && a.t < b.b + gap && a.b > b.t - gap;
  const box = (x, y, w, h) => ({ l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 });
  const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
  function streetText(ctx, labels, screen, taken) {
    const { w, h, z, factor } = screen;
    const used = new Map();
    const pinsAtStart = taken.length;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    for (const { name, coords, rank, x, y } of labels) {
      const main = rank === 0;
      if (w > 690 && rank === 4 && z < 16.35 && taken.length > pinsAtStart + 17) continue;
      const size = main ? 14 : rank < 2 ? 13 : z > 16.6 ? 13 : w < 540 ? 11 : 12;
      const text = main ? name.toUpperCase() : name;
      ctx.font = (rank < 2 ? "900 " : "700 ") + size + 'px "DM Sans", sans-serif';
      const width = ctx.measureText(text).width;
      let best = null;
      for (let i = 0; i < coords.length - 2; i += 2) {
        const ax = coords[i] * factor + x,
          ay = coords[i + 1] * factor + y;
        const bx = coords[i + 2] * factor + x,
          by = coords[i + 3] * factor + y;
        const len = Math.hypot(bx - ax, by - ay);
        if (len < width * 0.52) continue;
        let angle = Math.atan2(by - ay, bx - ax);
        if (angle > Math.PI / 2) angle -= Math.PI;
        if (angle < -Math.PI / 2) angle += Math.PI;
        if (Math.abs(angle) > 1.45) angle = -Math.PI / 2;
        const cw = Math.abs(Math.cos(angle)),
          sn = Math.abs(Math.sin(angle));
        const bw = width * cw + size * sn,
          bh = width * sn + size * cw;
        const mid = clamp(((w / 2 - ax) * (bx - ax) + (h / 2 - ay) * (by - ay)) / (len * len), 0, 1);
        for (const p of [0.5, mid, 0.28, 0.72, 0.12, 0.88, 0.03, 0.97]) {
          const lx = ax + (bx - ax) * p,
            ly = ay + (by - ay) * p;
          const r = box(lx, ly, bw, bh);
          if (r.l < 8 || r.t < 8 || r.r > w - 8 || r.b > h - 8 || taken.some((b) => intersects(r, b, 5)))
            continue;
          if (
            used.has(name) &&
            used.get(name).some(([u, v]) => Math.hypot(lx - u, ly - v) < (main ? 390 : 520))
          )
            continue;
          const score = Math.min(len, width * 2) - 0.35 * Math.hypot(lx - w * 0.5, ly - h * 0.47);
          if (!best || score > best.score) best = { lx, ly, angle, r, score };
        }
      }
      if (!best) continue;
      const { lx, ly, angle, r } = best;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle);
      ctx.lineWidth = main ? 5 : 3.6;
      ctx.strokeStyle = "#241933";
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = main ? "#ffb370" : rank < 2 ? "#fff1fd" : "#e7dbee";
      ctx.fillText(text, 0, 0);
      ctx.restore();
      if (!used.has(name)) used.set(name, []);
      used.get(name).push([lx, ly]);
      taken.push(r);
    }
  }

  function drawPins(ctx, pins, screen, taken) {
    const { w, h } = screen;
    const thin = w < 500;
    const activeInGroup = downtown(catalog.find((item) => item.id === activeId) || {});
    const pinBoxes = pins.map((p) => box(p.x, p.y, 13, 13));
    const layouts = [];
    // Reserve both sides of the station for the venues that share its block.
    const stationOrder = { "third-rail": 1, "hotel-vin-lobby": 2, "hop-and-sting": 3 };
    pins.sort((a, b) => (stationOrder[a.v.id] || 0) - (stationOrder[b.v.id] || 0));
    for (const pin of pins) {
      const { x, y, node, v } = pin,
        width = pin.width,
        height = pin.height;
      const side = westSide.has(v.id) ? -1 : 1;
      let best = null;
      for (const direction of [side, -side]) {
        for (const extra of thin ? [0, 20, 42, 66, 96, 126] : [0, 32, 65, 100, 150]) {
          const cx = clamp(
            x + direction * (width / 2 + (thin ? 13 : 25) + extra),
            width / 2 + 6,
            w - width / 2 - 6,
          );
          for (let step = 0; step <= 34; step++) {
            const dy = step % 2 ? -(step + 1) * 3.5 : step * 3.5;
            const cy = clamp(y + dy, height / 2 + 5, h - height / 2 - (thin ? 15 : 21));
            if (best && Math.abs(y - cy) + Math.abs(x - cx) * 0.65 >= best.score) continue;
            const rect = box(cx, cy, width, height);
            const score =
              Math.abs(y - cy) +
              Math.abs(x - cx) * 0.65 +
              (direction === side ? 0 : thin ? 155 : 45) +
              (thin && stationOrder[v.id] && Math.abs(x - cx) > width / 2 + 64 ? 125 : 0) +
              (cx * direction <= x * direction ? 25 : 0) +
              taken.reduce((n, b) => n + (intersects(rect, b, thin ? 3 : 5) ? 10000 : 0), 0) +
              pinBoxes.reduce((n, b) => n + (intersects(rect, b, 1) ? 450 : 0), 0);
            if (!best || score < best.score) best = { cx, cy, rect, score };
            if (score < 100 && step === 0) break;
          }
        }
      }
      const { cx, cy, rect } = best;
      taken.push(rect);
      layouts.push({ ...pin, cx, cy, rect });
      node.style.transform = `translate3d(${Math.round(rect.l)}px,${Math.round(rect.t)}px,0)`;
      node.hidden = false;
    }
    ctx.lineJoin = ctx.lineCap = "round";
    for (const { x, y, cx, cy, rect, v, group } of layouts) {
      const toX = clamp(x, rect.l + 5, rect.r - 5);
      const active = group ? activeInGroup : v.id === activeId;
      ctx.beginPath();
      ctx.moveTo(x, y);
      if (Math.abs(toX - x) > 20) ctx.lineTo(x + (toX - x) * 0.65, cy);
      ctx.lineTo(toX, cy);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#140d21";
      ctx.stroke();
      ctx.lineWidth = active ? 2.7 : 1.7;
      ctx.strokeStyle = active ? "#ff438e" : "#fff2e4";
      ctx.stroke();
    }
    for (const { x, y, v, group } of layouts) {
      const active = group ? activeInGroup : v.id === activeId;
      const radius = active ? 6.5 : 4.4;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = active ? "#ff277f" : v.partner ? "#ff9736" : "#fff9ee";
      ctx.strokeStyle = "#1a1023";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fill();
      if (active) {
        ctx.strokeStyle = "white";
        ctx.lineWidth = 1.7;
        ctx.stroke();
      }
    }
    taken.push(...pinBoxes);
  }

  function bind() {
    previous?.();
    const root = document.querySelector(".atlas");
    if (!root) return;
    const q = (s) => root.querySelector(s),
      all = (s) => Array.from(root.querySelectorAll(s));
    const frame = q(".am-stage"),
      status = q(".am-feedback"),
      canvas = q(".am-streets"),
      ctx = canvas.getContext("2d");
    const selected = q(".am-selected"),
      input = q("#grl-map-search"),
      count = q("#grl-map-count");
    const markers = new Map(all(".am-tag[data-map-venue]").map((el) => [el.dataset.mapVenue, el]));
    const group = q(".am-group"),
      areas = all(".am-areas button"),
      surface = q(".am-surface");
    const rows = all(".am-row"),
      venues = catalog,
      byID = new Map(venues.map((v) => [v.id, v]));
    let matches = venues,
      mode = activeId && !downtown(byID.get(activeId) || {}) ? "city" : "main";
    let tapPoints = [],
      map,
      tiles,
      resize,
      scheduled,
      stopped = false,
      fitted = true,
      moving = false,
      minZoom = 13;
    let active = byID.get(activeId) || venues[0];
    const dimensions = new Map();
    const redraw = () => {
      if (scheduled || stopped || !map) return;
      scheduled = requestAnimationFrame(paint);
    };
    function message(text) {
      status.textContent = text;
      status.hidden = !text;
    }
    function measure() {
      const list = all(".am-tag");
      const prior = list.map((node) => node.hidden);
      list.forEach((node) => (node.hidden = false));
      for (const node of list) dimensions.set(node, [node.offsetWidth, node.offsetHeight]);
      list.forEach((node, i) => (node.hidden = prior[i]));
    }
    function paint() {
      scheduled = 0;
      if (!frame.isConnected || stopped || !map) return;
      const w = frame.clientWidth,
        h = frame.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
      const z = map.getZoom(),
        tileSize = 256 * 2 ** (z - 14),
        factor = tileSize / 4096;
      const origin = map.project(map.getCenter(), z);
      const left = origin.x - w / 2 - 3773 * tileSize,
        top = origin.y - h / 2 - 6602 * tileSize;
      const screen = { w, h, z, ratio, left, top, factor };
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      const labels = drawStreets(ctx, tiles, screen);
      const takingSpace = [
        { l: w - 53, t: 0, r: w, b: 151 },
        { l: 0, t: h - 35, r: 90, b: h },
        { l: w - 271, t: h - 19, r: w, b: h },
      ];
      const pins = [];
      const downtownMatches = matches.filter(downtown);
      const compact =
        downtownMatches.length > 3 && (tileSize * 0.0098) / 0.01844 < Math.min(296, (h - 92) * 0.84);
      const addPin = (v, node, point, isGroup = false) => {
        const { x, y } = map.latLngToContainerPoint(point);
        if (!inside(x, y, w, h, 1)) return;
        const [width, height] = dimensions.get(node);
        pins.push({ v, node, x, y, width, height, group: isGroup });
      };
      if (compact) addPin({ id: "center" }, group, [32.937, -97.07838], true);
      for (const venue of matches) {
        if (!venue.pin || (compact && downtown(venue))) continue;
        addPin(venue, markers.get(venue.id), pointOf(venue));
      }
      tapPoints = pins;
      const showing = new Set(pins.map((p) => p.node));
      for (const node of [...markers.values(), group]) if (!showing.has(node)) node.hidden = true;
      const scaleFeet =
        map.distance(map.containerPointToLatLng([0, 0]), map.containerPointToLatLng([70, 0])) / 0.3048;
      const feet =
        [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2640, 5280].filter((n) => n <= scaleFeet).at(-1) ||
        10;
      const scale = q(".am-scale");
      scale.textContent = feet === 2640 ? "½ mi" : feet === 5280 ? "1 mi" : feet + " ft";
      scale.style.width = Math.round((70 * feet) / scaleFeet) + "px";
      q('[data-zoom="1"]').disabled = z >= map.getMaxZoom() - 0.001;
      q('[data-zoom="-1"]').disabled = z <= minZoom + 0.001;
      drawPins(ctx, pins, screen, takingSpace);
      const lake = map.latLngToContainerPoint([32.96165, -97.0644]);
      if (inside(lake.x, lake.y, w, h, 17)) {
        const lx = clamp(lake.x, 69, w - 72),
          ly = lake.y;
        const boxForLake = box(lx, ly, 118, 18);
        if (!takingSpace.some((b) => intersects(boxForLake, b, 2))) {
          ctx.fillStyle = "#caecff";
          ctx.font = 'italic 700 13px "DM Sans",sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("Grapevine Lake", lx, ly);
          takingSpace.push(boxForLake);
        }
      }
      streetText(ctx, labels, screen, takingSpace);
      if (!matches.length) message("No matches. Try another name or street.");
      else if (!pins.length)
        message(
          matches.some((v) => v.pin)
            ? "Use the target button to return to a venue."
            : "See the venue address for directions.",
        );
      else if (!status.hidden) message("");
      frame.dataset.ready = "yes";
    }
    function setMode(name) {
      mode = name;
      areas.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.area === name)));
    }
    function setView(point, zoom) {
      if (!map) return;
      moving = true;
      map.setView(point, clamp(zoom, minZoom, 19), { animate: false });
      moving = false;
      redraw();
    }
    function fit() {
      if (!map) return;
      const h = frame.clientHeight,
        w = frame.clientWidth;
      const zForSpan = (degrees, pixels) => 14 + Math.log2((pixels * 0.01844) / (degrees * 256));
      minZoom = Math.max(12.55, Math.ceil(Math.log2((Math.max(w / 0.095, h / 0.08) * 360) / 256) * 10) / 10);
      map.setMinZoom(minZoom);
      fitted = true;
      const mainMode = mode === "main";
      const center = mainMode ? [w < 550 ? 32.93685 : 32.93718, -97.07832] : [32.94232, -97.07535];
      const zoom = mainMode
        ? zForSpan(0.00976, h - (w < 550 ? 106 : 96))
        : Math.min(zForSpan(0.0351, h - 98), zForSpan(0.0193, w - 94));
      setView(center, zoom);
    }
    function focusVenue(v) {
      if (!v?.pin) return;
      fitted = false;
      setMode(downtown(v) ? "main" : "city");
      setView(pointOf(v), Math.max(downtown(v) ? 17.1 : 15.55, map?.getZoom() || 0));
    }
    // Keep the selected pin shareable without adding a history step for every tap.
    function rememberPin(v) {
      const hash = v ? "#map/" + encodeURIComponent(v.id) : "#map";
      if (location.hash !== hash) history.replaceState(history.state, "", hash);
    }
    function select(v, center = false) {
      active = v;
      activeId = v?.id || "";
      selected.dataset.venueId = activeId;
      selected.innerHTML = details(v);
      q("[data-center]").disabled = !v?.pin;
      for (const node of [...markers.values(), ...rows]) {
        const on = node.dataset.mapVenue === activeId;
        node.classList.toggle("is-active", on);
        node.setAttribute("aria-pressed", String(on));
      }
      if (center) focusVenue(v);
      redraw();
    }
    function updateMatches() {
      const words = normal(input.value).split(/\s+/).filter(Boolean);
      matches = venues.filter((v) => {
        const text = normal(v.name + " " + v.address + " " + label(v));
        return words.every((word) => text.includes(word));
      });
      const ids = new Set(matches.map((v) => v.id));
      for (const row of rows) row.hidden = !ids.has(row.dataset.mapVenue);
      count.textContent = String(matches.length);
      count.setAttribute("aria-label", matches.length + (matches.length === 1 ? " venue" : " venues"));
      q(".am-no-results").hidden = !!matches.length;
      q(".am-search [data-reset]").hidden = !input.value;
      const n = matches.filter(downtown).length;
      group.innerHTML = `<span><b>${n}</b>Main Street ${icon("plus")}</span>`;
      group.setAttribute("aria-label", `Zoom to ${n} downtown venues`);
      measure();
    }
    function filter() {
      updateMatches();
      const v = matches.includes(active) ? active : matches[0];
      select(v);
      rememberPin(v);
      if (matches.length === 1) focusVenue(v);
      else if (matches.length) {
        setMode(input.value && matches.some((v) => !downtown(v)) ? "city" : "main");
        fit();
      }
      redraw();
    }
    function resetArea(area) {
      input.value = "";
      updateMatches();
      setMode(area);
      if (area === "main" && !downtown(active || {})) select(venues.find(downtown));
      else if (!active) select(venues[0]);
      rememberPin(active);
      fit();
    }
    input.addEventListener("input", filter);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && matches.length) {
        select(matches[0], true);
        rememberPin(matches[0]);
        input.blur();
      }
      if (e.key === "Escape" && input.value) {
        e.preventDefault();
        resetArea("main");
      }
    });
    root.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.mapVenue) {
        const fromIndex = btn.classList.contains("am-row");
        const v = byID.get(btn.dataset.mapVenue);
        if (fromIndex && input.value) {
          input.value = "";
          updateMatches();
        }
        select(v, fromIndex);
        rememberPin(v);
        if (fromIndex) {
          frame.scrollIntoView({ block: "start" });
          if (map) surface.focus({ preventScroll: true });
        } else if (window.innerWidth <= 940 && selected.getBoundingClientRect().bottom > innerHeight) {
          selected.scrollIntoView({ block: "nearest" });
        }
      } else if (btn.dataset.area) resetArea(btn.dataset.area);
      else if (btn.hasAttribute("data-reset")) {
        resetArea("main");
        input.focus({ preventScroll: true });
      } else if (btn.hasAttribute("data-center")) focusVenue(active);
      else if (btn.dataset.zoom && map) {
        fitted = false;
        const delta = Number(btn.dataset.zoom);
        setView(map.getCenter(), map.getZoom() + delta * 0.8);
      } else if (btn.classList.contains("am-jump")) {
        const heading = q("#am-index-title");
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: "start" });
      }
    });
    function clean() {
      if (stopped) return;
      stopped = true;
      observer.disconnect();
      resize?.disconnect();
      if (previous === clean) previous = null;
      cancelAnimationFrame(scheduled);
      if (map) {
        map.off();
        map.remove();
        map = null;
      }
    }
    const observer = new MutationObserver(() => {
      if (!root.isConnected) clean();
    });
    observer.observe(root.parentElement, { childList: true });
    previous = clean;
    updateMatches();
    select(active);
    setMode(mode);
    load()
      .then((data) => {
        if (stopped || !root.isConnected) return;
        tiles = data;
        map = window.L.map(surface, {
          attributionControl: false,
          zoomControl: false,
          scrollWheelZoom: false,
          minZoom: 12,
          maxZoom: 19,
          zoomSnap: 0,
          zoomDelta: 0.7,
          keyboardPanDelta: 75,
          zoomAnimation: false,
          fadeAnimation: false,
          trackResize: false,
          boxZoom: false,
          maxBounds: [
            [32.905, -97.132],
            [32.984, -97.035],
          ],
          maxBoundsViscosity: 1,
        });
        const nearest = (p) =>
          tapPoints
            .map((t) => ({ t, d: Math.hypot(t.x - p.x, t.y - p.y) }))
            .filter((t) => t.d < 17)
            .sort((a, b) => a.d - b.d)[0]?.t;
        map.on("click", (e) => nearest(e.containerPoint)?.node.click());
        map.on("mousemove", (e) => (surface.style.cursor = nearest(e.containerPoint) ? "pointer" : ""));
        map.on("move zoom", redraw);
        map.on("dragstart zoomstart", () => {
          if (!moving) fitted = false;
        });
        map.on("moveend", () => {
          if (!moving && !fitted)
            setMode(map.getZoom() < 15 || !downtown({ pin: map.getCenter() }) ? "city" : "main");
          redraw();
        });
        fit();
        if (input.value) filter();
        else if (directId && !downtown(active)) focusVenue(active);
        resize = new ResizeObserver(() => {
          if (stopped) return;
          map.invalidateSize({ animate: false, pan: false });
          measure();
          if (fitted) fit();
          redraw();
        });
        resize.observe(frame);
        document.fonts.ready.then(() => {
          if (!stopped) {
            measure();
            redraw();
          }
        });
      })
      .catch(() => {
        if (stopped) return;
        frame.classList.add("am-unavailable");
        message("Streets unavailable. Choose a venue below for directions.");
      });
  }
  window.GRLCityMap = { view, bind, refreshSchedule };
})();
