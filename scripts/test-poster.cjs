#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const context = vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(__dirname, "../poster.js"),"utf8"), context);
const {theme, style, accent} = context.window.GRLPoster;

// Edition boundaries are Grapevine civil dates, including DST and the New Year.
for (const [monday, sunday, next] of [
  ["2026-12-28","2027-01-03","2027-01-04"],
  ["2027-03-08","2027-03-14","2027-03-15"],
  ["2027-11-01","2027-11-07","2027-11-08"]
]) {
  assert.equal(accent(monday), accent(sunday));
  assert.notEqual(accent(sunday), accent(next));
  assert.equal(theme(monday).edition, theme(sunday).edition);
  assert.notEqual(theme(sunday).edition, theme(next).edition);
  assert.notEqual(theme(monday,"willhoites").title,theme(next,"willhoites").title);
}
function lightness(hex) {
  return hex.slice(1).match(/../g).reduce((sum,v,i) => {
    const s=parseInt(v,16)/255;
    return sum+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4);
  },.05);
}
const colors = new Set();
for (let i = 0; i < 28; i++) {
  const date = new Date(Date.UTC(2026,11,28+i)).toISOString().slice(0,10);
  for (const surface of ["#101012", "#222225", "#1b1b1e"]) {
    assert.ok(lightness(accent(date))/lightness(surface)>=4.5);
  }
  for (const id of ["tolberts","ajs-on-main","willhoites","unknown-venue","chill"]) {
    const {title, frame} = theme(date,id);
    colors.add(title);
    assert.ok(style(date,id).includes("--bill-title:"+title));
    assert.ok(style(date,id).includes("--bill-frame:"+frame));
    assert.ok(lightness(title)/lightness("#221919")>=4.5);
    assert.ok(lightness(frame)/lightness("#221919")>=3);
  }
}
assert.equal(colors.size,20);
assert.ok(lightness("#fff9e9")/lightness("#ba211f")>4.5);
assert.equal(style("2026-12-28","tolberts"),style("2027-01-25","tolberts"));
console.log("PASS Four weekly print palettes, 20 ink colors, date boundaries, contrast and flyer matching.");
