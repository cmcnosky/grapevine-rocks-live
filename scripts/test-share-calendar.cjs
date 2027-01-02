"use strict";
// Offline. No production writes, owner account, subscriber list or live clock.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {tmpdir} = require("node:os");
const {lineup, launch, metadata, publish, render} = require("./share-calendar.cjs");
const homepage = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const today = Date.parse("2027-01-01T20:00:00Z");
const fixture = {
  schemaVersion:1, revision:99,
  edition:{startDate:"2027-01-01", endDate:"2027-01-12", label:"Test", sourceCheckedDate:"2027-01-01"},
  venues:["chill","other","willhoites","ajs-on-main","tolberts"].map(id => ({
    id, name:id, address:"Main Street", url:"https://example.org/", features:[], description:"Test"
  }))
};
function show(id, fields = {}) {
  return {id, venueId:"other", title:id, artist:id, time:"18:30", endTime:"21:00",
    date:"2027-01-01", genres:"Live", cover:"Free", sources:[{url:"https://example.org/",label:"Test"}], ...fields};
}
function card(shows, instant = today) {
  return lineup({...fixture, shows}, instant);
}
async function test() {
  const five = fixture.venues.map(({id}) => show(id,{venueId:id}));
  const sample = await card([...five, show("cancel",{status:"Canceled"}), show("changed",{status:"cancelled"}),
    show("unverified",{verifiedAt:"2027-01-02"}), show("draft",{draft:true}), show("pending",{approved:false}),
    show("hidden",{published:false}), show("ended",{time:"11:00",endTime:"14:00"})]);
  assert.deepEqual([...sample.rows].map(s=>s.venue), ["tolberts","ajs-on-main","willhoites","other","chill"]);
  assert.equal(sample.rows[0].time,"6:30 PM");
  const overnight = show("late",{time:"23:00",endTime:"01:15"});
  const future = show("next",{date:"2027-01-03", time:"12:00"});
  const shows = [overnight, future, show("later",{date:"2027-01-04"})];
  assert.equal((await card(shows,Date.parse("2027-01-02T05:59Z"))).date,"2027-01-01");
  const midnight = await card(shows, Date.parse("2027-01-02T06:00Z"));
  assert.equal(midnight.date,"2027-01-02");
  assert.equal(midnight.rows[0].time,"Until 1:15 AM");
  const next = await card(shows,Date.parse("2027-01-02T07:15Z"));
  assert.equal(next.date,"2027-01-03");
  assert.equal(next.spotlight.src,midnight.spotlight.src,"Looking ahead must not advance the daily photo");
  assert.notEqual(midnight.spotlight.src,sample.spotlight.src,"Change at Grapevine midnight");
  const days=[];
  for (let i=0;i<9;i++) days.push(await card([],today+i*86400000));
  assert.equal(new Set(days.slice(0,8).map(d=>d.spotlight.src)).size,8);
  assert.equal(days[0].spotlight.src,days[8].spotlight.src);
  for (const day of days) {
    const page = metadata(homepage,day);
    assert.ok(page.includes("Artist spotlight: " + day.spotlight.alt));
    assert.equal(metadata(page,day),page);
  }
  assert.notEqual(metadata(homepage,days[0]),metadata(homepage,days[1]),"Rotate even on an empty calendar");
  assert.equal((await card([],Date.parse("2027-07-02T04:59Z"))).spotlight.src,
    (await card([],Date.parse("2027-07-01T05:00Z"))).spotlight.src);
  assert.notEqual((await card([],Date.parse("2027-07-02T05:00Z"))).spotlight.src,
    (await card([],Date.parse("2027-07-02T04:59Z"))).spotlight.src);
  assert.equal(next.rows.length,1);
  assert.equal(next.rows[0].time,"12:00 PM");
  const summer = show("summer",{date:"2027-07-01",time:"23:00",endTime:"01:30"});
  assert.equal((await card([summer],Date.parse("2027-07-02T05:10Z"))).date,"2027-07-02");
  const empty = await card([]);
  assert.equal(empty.rows.length,0);
  assert.equal(empty.date,undefined);
  const crowded = await card(Array.from({length:14},(_,i)=>show("band-"+i,{title:"Band & Friends ".repeat(8),time:"11:55"})));
  assert.equal(crowded.rows.length,6);
  assert.equal(crowded.more,8);
  const html = metadata(homepage, sample);
  assert.equal(metadata(html,sample), html);
  assert.equal((html.match(/grl-live-calendar\.jpg\?v=2027-01-01-/g)||[]).length,3);
  assert.equal((html.match(/grl-live-calendar\.mp4\?v=2027-01-01-/g)||[]).length,2);
  assert.doesNotMatch(html,/cherry-bomb-poster/);
  assert.equal(html.split("</head>")[1],homepage.split("</head>")[1]);
  const text = await card([show("symbols",{title:'A & "B" <encore> $1'})]);
  assert.match(metadata(homepage,text),/A &amp; &quot;B&quot; &lt;encore&gt; \$1/);

  // Exercise the same generator twice in a throwaway tree. No clock-only
  // publication, no stale time after an edit and no draft replacing a good card.
  const dir = fs.mkdtempSync(path.join(tmpdir(),"grl-preview-"));
  try {
    fs.mkdirSync(path.join(dir,"assets"));
    const index = path.join(dir,"index.html"), jpg = path.join(dir,"assets/grl-live-calendar.jpg");
    fs.writeFileSync(index,homepage);
    const input = {...fixture,shows:five};
    assert.equal(await publish(input,today,dir),true);
    const firstImage = fs.readFileSync(jpg);
    const clip = path.join(dir,"assets/grl-live-calendar.mp4");
    const firstClip = fs.readFileSync(clip);
    assert.equal(await publish({...input,revision:100},today+60000,dir),false);
    input.shows[0].time = "19:15";
    assert.equal(await publish(input,today,dir),true);
    const edited = fs.readFileSync(index,"utf8");
    assert.match(edited,/7:15 PM/);
    assert.notDeepEqual(fs.readFileSync(jpg),firstImage);
    assert.notDeepEqual(fs.readFileSync(clip),firstClip);
    await assert.rejects(publish({...input,shows:null},today,dir));
    assert.equal(fs.readFileSync(index,"utf8"),edited);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
  const browser = await launch();
  try {
    // Sample the frames the video encoder uses, including the dim transition.
    const page = await browser.newPage({reducedMotion:"no-preference"});
    await page.goto(pathToFileURL(path.join(__dirname,"share-calendar.html")).href);
    const frames = await page.evaluate(async () => {
      await document.fonts.ready;
      const word = document.querySelector("header .ed-live");
      const pink = document.querySelector(".ed-name b");
      const logo = document.querySelector(".ed-pick");
      const pulses = document.getAnimations().filter(a => a.animationName === "grl-live");
      return [0,1000,2000,4000].map(time => {
        for (const pulse of pulses) { pulse.pause(); pulse.currentTime = time; }
        return {
          box:getComputedStyle(word,"::after").opacity, color:getComputedStyle(word).color,
          pink:getComputedStyle(pink).color, pick:getComputedStyle(logo).filter,
          light:getComputedStyle(word).textShadow, halo:getComputedStyle(pink).textShadow,
          filters:[getComputedStyle(word).filter, getComputedStyle(pink).filter],
          bounds:word.getBoundingClientRect().toJSON()
        };
      });
    });
    const [orange, dim, green, repeat] = frames;
    assert.deepEqual(orange,repeat);
    assert.deepEqual(orange.bounds,green.bounds);
    assert.equal(orange.pink,green.pink);
    assert.notEqual(orange.color,green.color);
    assert.equal(orange.box,"1");
    assert.equal(green.box,"0");
    for (const peak of [orange,green]) {
      assert.deepEqual(peak.filters,["none","none"]);
      for (const key of ["light","halo","pick"]) assert.notEqual(peak[key],dim[key]);
    }
    await page.emulateMedia({reducedMotion:"reduce"});
    assert.equal(await page.evaluate(() => document.getAnimations().length),0);
    await page.close();
    for(const model of [...days.slice(0,8),midnight,crowded,await card([show("one",{title:"A very long title ".repeat(20)}),show("two",{title:"B".repeat(220)})])]) {
      const jpeg = await render(browser,model);
      assert.equal(jpeg.readUInt16BE(),0xffd8);
    }
  } finally { await browser.close(); }
  console.log("Calendar share checks passed.");
}
test().catch(e=>{console.error(e.message);process.exitCode=1;});
