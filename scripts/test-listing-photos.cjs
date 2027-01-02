"use strict";
// Exercise the public arrows offline. No requests go to external photo hosts.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const {launch} = require("./share-calendar.cjs");
const root = path.resolve(__dirname, "..");
const venues = require("../owner-content.json").venues;
const day = "2027-01-02";
const catalog = {
  schemaVersion:1, revision:101, venues,
  edition:{startDate:day,endDate:day,label:"Sample",sourceCheckedDate:day},
  shows:venues.map(v => {
    const artist = ({"tolberts":"The Alternatives","willhoites":"Division 80","chill":"Aautumn",
      "third-rail":"Live Band Karaoke","bohemian-bull":"Division 80"})[v.id] || "Unmatched act";
    return {id:"check-"+v.id, venueId:v.id, artist, title:v.id==="chill"?"Karaoke":artist,
      date:day, time:"19:00", endTime:"22:30", genres:"Live", cover:"Free",
      sources:[{label:"Fixture",url:"https://example.org/"}]};
  })
};
function luminance(rgb) {
  const values=rgb.match(/\d+/g).slice(0,3).map(n=>n/255)
    .map(x=>x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
  return .2126*values[0]+.7152*values[1]+.0722*values[2];
}
async function audit(browser,width) {
  const p=await browser.newPage({viewport:{width,height:880},timezoneId:"Asia/Tokyo",reducedMotion:"reduce"});
  const errors=[], requests=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  await p.clock.setFixedTime(new Date(day+"T12:00:00-06:00"));
  await p.route("**/*",r=>{
    const u=new URL(r.request().url());
    if (u.pathname==="/public/catalog.json" || u.pathname==="/owner-content.json")
      return r.fulfill({json:catalog,headers:{"access-control-allow-origin":"*"}});
    if (u.pathname==="/performer-matches.js") {
      const photo={src:"assets/photos/artists/the-alternatives.webp",source:"https://example.org/",
        credit:"Fixture",alt:"Matched photo",width:800,height:600,grade:"band-texture"};
      const match={date:day,time:"19:00",artist:"unmatched act",venueId:"piaf",photo};
      const data={"check-piaf":match,
        "check-ajs-on-main":{...match,venueId:"ajs-on-main",artist:"replaced artist"},
        "check-chill":{...match,venueId:"chill",artist:"aautumn"}};
      return r.fulfill({contentType:"application/javascript",body:require("./scout/performer-photos.cjs").serialize(data)});
    }
    if (r.request().resourceType()==="image") requests.push(u.host);
    if (u.host!=="grl.test") return r.abort();
    const file=path.resolve(root,u.pathname==="/"?"index.html":u.pathname.slice(1));
    return file.startsWith(root+path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()
      ? r.fulfill({path:file}) : r.abort();
  });
  await p.goto("https://grl.test/");
  const home=p.locator(".home-guide");
  const row=id=>home.locator('[data-event-id="check-'+id+'"]');
  await row("willhoites").waitFor();
  assert.equal(await home.locator("article").count(),venues.length);
  assert.equal(requests.includes("www.gigsalad.com"),false,"Collapsed rows must not load photos");
  assert.equal(await p.locator(".ed-shot").getAttribute("data-artist"),"The Alternatives");
  await p.evaluate(()=>document.fonts.ready);
  // Only catalog partners get a pass. Logo and action share a single focus
  // target, independent of the adjacent show details toggle.
  const passes=await home.locator('.grl-partner-link').evaluateAll(links=>links.map(link=>{
    const article=link.closest('article');
    const badge=link.querySelector('.grl-partner-badge').getBoundingClientRect();
    const mark=link.querySelector('.venue-sign,.partner-text-name').getBoundingClientRect();
    return {id:article.dataset.venueId,hash:link.hash,links:link.parentElement.querySelectorAll('a').length,
      label:link.getAttribute('aria-label'),height:badge.height,inline:Math.abs(badge.y-mark.y)<12,
      right:badge.right,details:article.querySelector('.grl-details-toggle').getBoundingClientRect().left};
  }));
  assert.deepEqual(passes.map(x=>x.id).sort(),venues.filter(v=>v.partner===true).map(v=>v.id).sort());
  for(const pass of passes){
    assert.equal(pass.hash,'#venue/'+encodeURIComponent(pass.id));
    assert.equal(pass.links,1);
    assert.match(pass.label,/GRL partner.*Venue info/);
    assert.ok(pass.height>=44 && pass.inline && pass.right<=pass.details,pass.id+' pass at '+width);
  }
  const inks=await home.locator(".venue-sign").evaluateAll(signs=>signs.map(link=>({
    name:link.dataset.sign, background:getComputedStyle(link).backgroundColor,
    colors:[...link.children].map(el=>getComputedStyle(el).color)
  })));
  assert.equal(inks.length,venues.length);
  for(const sign of inks) {
    const bg=luminance(sign.background==="rgba(0, 0, 0, 0)"?"rgb(28,28,31)":sign.background);
    for(const color of sign.colors) assert.ok((luminance(color)+.05)/(bg+.05)>=4.5,sign.name+" "+color);
  }
  for(const [id,kind,match] of [
    ["piaf","performer",/the-alternatives/], ["ajs-on-main","venue",/ajs-on-main/],
    ["chill","performer",/aautumn/], ["tolberts","performer",/the-alternatives/],
    ["third-rail","venue",/third-rail/], ["bohemian-bull","venue",/bohemian-bull/],
    ["willhoites","venue",/willhoites/]
  ]) {
    const button=row(id).locator(".grl-details-toggle");
    await button.click();
    const shot=row(id).locator('.grl-detail-shot[data-kind="'+kind+'"]');
    await shot.waitFor();
    const img=shot.locator("img");
    await img.evaluate(i=>i.decode());
    const src=await img.getAttribute("src");
    assert.match(src,match);
    assert.equal(await shot.locator(".grl-full-photo").getAttribute("href"),src);
    assert.match(await img.evaluate(i=>getComputedStyle(i).filter),/photo-finish/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await shot.locator(".grl-full-photo").click();
    const zoom=p.locator("dialog.full-photograph img");
    assert.equal(await zoom.getAttribute("data-photo-grade"),await img.getAttribute("data-photo-grade"));
    await p.keyboard.press("Escape");
    await button.click();
  }
  assert.ok(requests.includes("www.gigsalad.com"),"Exercise failed external artist request");
  assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
  const browser=await launch();
  try { for (const width of [320,390,1366]) await audit(browser,width); }
  finally { await browser.close(); }
  console.log("Venue contrast, performer choice, failure recovery and zoom passed at three sizes.");
})().catch(error=>{console.error(error);process.exitCode=1});
