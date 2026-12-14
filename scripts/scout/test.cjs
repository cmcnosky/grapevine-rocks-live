"use strict";
const assert=require("node:assert/strict");
const crypto=require("node:crypto"),os=require("node:os"),path=require("node:path"),fs=require("node:fs");
const {centralDay,proofread}=require("./collect.cjs");
const {readBands,readChill}=require("./supplement.cjs");
require("./venues/test.cjs");
require("./instagram/test.cjs");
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
