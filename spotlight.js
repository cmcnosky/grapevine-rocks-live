// One photograph per Grapevine calendar day. Use the civil date, so daylight
// saving, the visitor's time zone and a jump to tomorrow's lineup do not move it.
(() => {
  "use strict";
  const rotation = [
    "The Alternatives", "Aautumn", "Willie Lain", "Jordan Whitmore",
    "The Halftones", "Sylvester Jones Jr.", "Zoe Cimino Band", "Silent Rumor"
  ];
  window.GRLSpotlight = function (date) {
    const day = (Date.parse(date + "T00:00:00Z") - Date.UTC(2027, 0, 2)) / 86400000;
    const artist = rotation[(day % rotation.length + rotation.length) % rotation.length];
    const photo = window.GRLPhotos.artists[artist] || window.GRLShowMedia.artists[artist.toLowerCase()].photo;
    return {artist, src: photo.src, source: photo.source, alt: photo.alt, credit: photo.credit, width: photo.width, height: photo.height};
  };
})();
