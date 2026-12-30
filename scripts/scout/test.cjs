"use strict";
const assert=require("node:assert/strict");
const crypto=require("node:crypto"),os=require("node:os"),path=require("node:path"),fs=require("node:fs");
const {centralDay,proofread}=require("./collect.cjs");
const {readBands,readChill}=require("./supplement.cjs");
require("./venues/test.cjs");
require("./instagram/test.cjs");
require("./venue-posts-test.cjs");
assert.equal(centralDay(new Date("2027-01-01T05:59Z")),"2026-12-31");
assert.equal(centralDay(new Date("2027-01-01T06:01Z")),"2027-01-01");
assert.equal(centralDay(new Date("2027-06-02T04:59Z")),"2027-06-01");
const poster="DECEMBER\nLIVE BANDS\n1: FIRST 21: SECOND\n2: THIRD 31: LAST";
const parsed=readBands(poster,"https://example.org/Dec-2026.jpg","2026-12-14");
assert.deepEqual(parsed.map(e=>[e.artist,e.date,e.time]),[["SECOND","2026-12-21",""],["LAST","2026-12-31",""]]);
assert.deepEqual(readBands(poster,"https://example.org/Oct-2026.jpg","2026-12-14"),[]);
const grid={heading:"December 2026",days:Array.from({length:35},(_,i)=>({day:String(new Date(Date.UTC(2026,11,i-1)).getUTCDate()),events:[]}))};
grid.days[33].events=[{title:"DJ Night",text:"12:15 AM · DJ Night"},{title:"Karaoke",text:"12 PM · Karaoke"}];
assert.deepEqual(readChill(grid,"2026-12-14").map(r=>[r.date,r.time]),[["2027-01-01","00:15"],["2027-01-01","12:00"]]);
grid.days[33].day="2";assert.throws(()=>readChill(grid,"2026-12-14"));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"scout-test-"));
try {
 const url="https://www.instagram.com/p/abc123/", file=path.join(dir,"instagram-abc123.jpg");
 const result={checks:[{url}],items:[{sourceURL:url,title:"Raw"}]};
 const proof={code:"abc123",sha256:crypto.createHash("sha256").update("photo").digest("hex"),rows:[{artist:"Checked"}]};
 fs.writeFileSync(file,"different");
 assert.equal(proofread(result,dir,proof,{venues:[]}),false);assert.equal(result.items[0].title,"Raw");
 fs.writeFileSync(file,"photo");
 assert.equal(proofread(result,dir,proof,{venues:[]}),true);assert.equal(result.items[0].title,"Checked");
} finally {fs.rmSync(dir,{recursive:true,force:true});}
console.log("Poster, rollover, and proof checks passed.");
const {readEvents}=require("./public-events.cjs");
const {reconcile,addReview}=require("./review.cjs");
const {SOURCE_REGISTRY}=require("./venues/index.cjs");
const calendar=[
  "BEGIN:VCALENDAR","VERSION:2.0","X-WR-CALNAME:Public Events","X-WR-TIMEZONE:America/Chicago",
  "BEGIN:VEVENT","UID:concert","DTSTART:20261229T010000Z","DTEND:20261229T030000Z",
  "RRULE:FREQ=WEEKLY;COUNT=3","EXDATE:20270105T010000Z","SUMMARY:Live Music: Fixture","END:VEVENT",
  "BEGIN:VEVENT","UID:concert","RECURRENCE-ID:20270112T010000Z","DTSTART:20270112T010000Z",
  "DTEND:20270112T030000Z","STATUS:CANCELLED","SUMMARY:Live Music: Fixture","END:VEVENT",
  "BEGIN:VEVENT","UID:food","DTSTART:20261230T010000Z","SUMMARY:Food Truck","END:VEVENT","END:VCALENDAR"
].join("\r\n");
const gigs=readEvents(calendar,"2026-12-28");
assert.deepEqual(gigs.map(x=>[x.date,x.time,x.endTime,x.artist]),[["2026-12-28","19:00","21:00","Fixture"],["2027-01-11","19:00","21:00","Fixture"]]);
assert.match(gigs[1].notes,/Canceled/);
assert.equal(readEvents(calendar.replace("Public Events","Food Trucks"),"2026-12-28"),null);
assert.equal(SOURCE_REGISTRY.find(x=>x.id==="tolberts").include({name:"Closed for New Year's Day"}),false);
const slot={date:"2026-12-31",time:"21:00",venueId:"hall",title:"Party",sourceURL:"https://hall.test"};
const named={...slot,artist:"A Band",title:"A Band"};
assert.equal(reconcile([slot,named]).length,2);
const proofRow={...slot,artist:"A Band",sourceURL:"https://events.test",notes:"Check the poster"};
assert.equal(reconcile([slot,{...named},proofRow]).length,2);
assert.equal(reconcile([{...slot,action:"cancel"},{...named},proofRow]).length,3);
const report={items:[]};
const notes=JSON.stringify({checked:"2026-12-28",entries:[{...named,sources:[["Calendar",slot.sourceURL]],note:"Confirm time."}]});
addReview(report,{venues:[{id:"hall",name:"Hall"}]},"2027-01-01",notes);
assert.equal(report.items.length,0);
console.log("Calendar time, exceptions, cancellations, closures and source reconciliation passed.");
const thirdRail=SOURCE_REGISTRY.find(x=>x.id==="third-rail");
assert(thirdRail.include({name:"J’s Dueling Pianos"}));
assert(!thirdRail.include({name:"Comedy Night"}));
const {roomCard}=require("./supplement.cjs");
const room="Concerts & Music\nExample Trio | Live in the Living Room\nJan 22, 2027 - Jan 22, 2027";
const link="https://www.hotelvin.com/events/grapevine/trio";
assert.equal(roomCard(room,link,"2026-12-28").date,"2027-01-22");
assert.equal(roomCard(room,link,"2026-12-28").time,"");
assert.equal(roomCard(room,link,"2027-01-23"),undefined);
assert.equal(roomCard(room,"https://example.org/events/grapevine/trio","2026-12-28"),undefined);
const {update}=require("./refresh.cjs");
const act={venueId:"tolberts",artist:"Example",title:"Example",date:"2027-01-01",time:"20:00",sourceURL:"https://tolbertsrestaurant.com/calendar/"};
const base={venues:[{id:"tolberts"}],shows:[],edition:{startDate:"2026-12-20",endDate:"2026-12-26"}};
const stage=(items,c=base)=>update(c,{items},"2026-12-28");
const saved=stage([act,act]);
assert.equal(saved.shows.length,1);
assert.equal(stage([act],saved),null);
for(const change of [{notes:"Unconfirmed"},{sourceURL:"https://example.org"},{title:"Closed"},{time:""},{date:"2026-12-27"}])
  assert.equal(stage([{...act,...change}]),null);
assert.equal(stage([act,{...act,artist:"Conflict"}]),null);
console.log("Automatic publication, duplicate, source and conflict checks passed.");

// The publisher previously left already announced dates in place when a
// venue added an EXDATE later. A skipped date is not a new listing.
const hopBase={...base,venues:[{id:"hop-and-sting"}]};
const {audit}=require("./audit.cjs");
const beforeSkip=readEvents(calendar.replace("EXDATE:20270105T010000Z\r\n",""),"2026-12-28");
const initial=stage(beforeSkip,hopBase);
const skipped=initial.shows.find(x=>x.date==="2027-01-04");
assert(skipped);
const afterSkip=readEvents(calendar,"2026-12-28",initial.shows);
const changed=stage(afterSkip,initial);
assert.equal(changed.shows.find(x=>x.id===skipped.id).status,"cancelled");
assert.equal(changed.shows.find(x=>x.date==="2026-12-28").status,undefined);
assert.equal(stage(afterSkip,changed),null);
const checkSkip=c=>audit({items:afterSkip,checks:[]},c,"2026-12-28").residual.length;
assert.equal(checkSkip(initial),1);
assert.equal(checkSkip(changed),0);
for(const diff of [{id:"manual"},{time:"12:00"},{sources:[]},{title:"Unrelated show"},{status:"cancelled"}]){
  assert.deepEqual(readEvents(calendar,"2026-12-28",[{...skipped,...diff}]),gigs);
}
assert.deepEqual(readEvents(calendar.replace("EXDATE:20270105T010000Z","EXDATE:20270106T010000Z"),"2026-12-28",initial.shows),beforeSkip);
console.log("Recurring date exclusion, manual edit protection, cancellation read-back and replay passed.");

{
  const {posterCandidates}=require("./supplement.cjs");
  const base="https://www.willhoites.com/wp-content/uploads/";
  const dec=base+"2026/12/Willhoites-Dec-2026-posts.jpg";
  const jan=base+"2027/01/Willhoites-Jan-2027-posts.webp";
  const shows=[{date:"2026-12-30",venueId:"willhoites",sources:[{url:dec},{url:dec.replace("www.","other.")}]}];
  const page='<img src="'+base+'2026/10/Willhoites-Oct-2026-posts.jpg"><img data-src="'+jan+'">';
  assert.deepEqual(posterCandidates(page,"2026-12-29",shows),[dec,jan]);
  assert.deepEqual(posterCandidates(page,"2027-01-01",shows),[jan]);
}
require("./time-test.cjs");
