// Offline integrity check for photos and links used by the public show panels.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

global.window = {};
require("../listing-photos.js");
require("../show-media.js");

const { artists, programs, aliases } = window.GRLShowMedia;
const imageDir = "assets/photos/shows/";
const published = new Set();
const normalize = value => value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
function publicLink(value) {
  const url = new URL(value);
  assert.equal(url.protocol, "https:", value);
  assert.ok(!url.username && !url.password, value);
}

for (const [name, target] of Object.entries(aliases)) {
  assert.equal(name, normalize(name));
  assert.ok(Object.hasOwn(artists, target) && !Object.hasOwn(artists, name), name);
}
for (const [key, entry] of [...Object.entries(artists), ...Object.entries(programs)]) {
  assert.equal(key, normalize(key));
  if (entry.archive) assert.ok(window.GRLPhotos.artists[entry.archive], key);
  for (const [label, url] of Object.entries(entry.links || {})) {
    assert.ok(label.trim(), key);
    publicLink(url);
  }
  const photo = entry.photo;
  if (!photo) continue;
  assert.ok(photo.credit.trim() && photo.alt.trim(), key);
  assert.ok(photo.width > 0 && photo.height > 0, key);
  publicLink(photo.source);
  assert.ok(photo.src.startsWith(imageDir) && !photo.src.includes(".."), key);
  const bytes = fs.readFileSync(path.join(__dirname, "..", photo.src));
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP", photo.src);
  published.add(path.basename(photo.src));
}
for (const file of fs.readdirSync(path.join(__dirname, "..", imageDir))) {
  if (file.endsWith(".webp")) assert.ok(published.has(file), "Unused photo " + file);
}
console.log("Verified", published.size, "show images and local artist and program references.");
