// Each show belongs to the Monday–Sunday edition of its Grapevine calendar date.
// Compute in civil days. Local device time and DST must never change its inks.
(() => {
  "use strict";
  const editions = [
    ["#ffc346","#35d7de","#ff654d","#ff9d48","#f8df9b"],
    ["#ffb44b","#53e0bd","#ff6467","#ff9453","#ffe497"],
    ["#ffcd56","#5dcbff","#ff7161","#ff9e38","#ffdcac"],
    ["#ffbd36","#60e3d4","#ff627c","#ff9750","#ffe6b5"]
  ];
  const rooms = {
    tolberts:0, "ajs-on-main":2, willhoites:1, chill:1,
    "hop-and-sting":3, "third-rail":2, "chez-fabien":1, piaf:2
  };
  function theme(date, venueId = "") {
    const week = Math.floor((Date.parse(date + "T00:00:00Z") - Date.UTC(2026,11,28)) / 604800000) || 0;
    const edition = (week % editions.length + editions.length) % editions.length;
    const inks = editions[edition];
    let slot = Object.hasOwn(rooms, venueId) ? rooms[venueId] : 0;
    if (!Object.hasOwn(rooms, venueId)) {
      for (const letter of venueId) slot = (slot * 31 + letter.charCodeAt(0)) % inks.length;
    }
    // Shift the ink pair between days so a single venue's calendar still varies.
    const day = new Date(date+"T12:00:00Z").getUTCDay();
    slot = (slot + (day + 5) % 7) % inks.length;
    const frame = [2,0,1,1,3][slot];
    return {edition, slot, title:inks[slot], frame:inks[frame], gold:inks[0], blue:inks[1], red:inks[2]};
  }
  function style(date, venueId) {
    const t = theme(date,venueId);
    return "--bill-title:"+t.title+";--bill-frame:"+t.frame+";--bill-gold:"+t.gold+";--bill-blue:"+t.blue+";--bill-red:"+t.red;
  }
  // One ink per weekly edition keeps the interactive listings easy to scan.
  const accent = date => ["#ffb26c","#66e0c2","#87d3ff","#ff86a5"][theme(date).edition];
  window.GRLPoster = Object.freeze({ theme, style, accent });
})();
