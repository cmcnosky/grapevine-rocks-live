"use strict";
const assert=require("node:assert/strict");
const {announcement,wineryURL,posts}=require("./venue-posts.cjs");
const {recover,metadata}=require("./instagram/recover.cjs");
const {SOURCE_REGISTRY}=require("./venues/index.cjs");
const {update}=require("./refresh.cjs");
const {detail}=require("./regional.cjs");
const {captionRows}=require("./instagram/index.cjs")._test;
const {compareGuide,venueCoverage}=require("./instagram/guide-check.cjs");
const ref=require("./instagram/guide-reference.json");
const venue=SOURCE_REGISTRY.find(v=>v.id==="cross-timbers");
const catalog={edition:{startDate:"2026-12-28",endDate:"2027-01-03"},venues:SOURCE_REGISTRY,shows:[]};
const date="2026-12-29",d="2027-01-02";
const parse=caption=>announcement(venue,wineryURL,{caption,date},date);
const item=parse("Live music with Local Duo | Jan 2 | 1:30 PM – 4:30 PM");
assert.deepEqual([item.date,item.time,item.endTime,item.artist],[d,"13:30","16:30","Local Duo"]);
for(const x of ["Live music with Local Duo | Jan 2 | 1:30 – 4:30 PM","Main Band will be playing on Feb 30 at 6 PM",
 "Private Band live on Jan 2 at 4 PM","Acoustic Duo live tomorrow at 9 PM","Main Band live on Jan 2 at 14 PM",
 "CANCELLED Main Band live on Jan 2 at 2 PM","Wine tasting | Jan 2 | 3 PM"])assert(!parse(x),x);
assert.equal(posts("<title>Wrong place</title>facebook.com/151903308168638",date).length,0);
const loc={name:"Cross Timbers Winery",address:{streetAddress:"805 North Main Street",addressLocality:"Grapevine",addressRegion:"TX"}};
const event={name:"Live music by Local Duo",location:loc,url:"https://happeningnext.com/event/local-2027",startDate:d+"T13:30:00-06:00",eventStatus:"https://schema.org/EventScheduled"};
assert(venue.include(event));assert(detail(event,event,date));
const other={...event,location:{...loc,address:{...loc.address,streetAddress:"805 South Main Street"}}};
assert(!venue.include(other));assert(!detail(event,other,date));
const publish=items=>update(catalog,{items},date);
assert(publish([item]));assert(!publish([{...item,venueId:"napolis"}]));
assert(!publish([{...item,sourceURL:wineryURL+"?wrong"}]));
assert(!publish([{...item,posted:"2026-10-01"}]));
assert(!publish([{...item,sourceURL:venue.url,evidence:""}]));
assert.equal(update(publish([item]),{items:[item]},date),null);
const url="https://www.instagram.com/p/Verified12/";
const captionRowsFound=captionRows({sourceURL:url,caption:{text:"Jan 2, 2027 | Local Duo at Cross Timbers | 1:30 PM – 4:30 PM"}},catalog,date);
assert.equal(captionRowsFound.length,1);assert(publish(captionRowsFound));
const proof={...catalog,edition:{guideURL:ref.url,guideThrough:ref.through,posterHash:ref.hashes[0],notices:[]},shows:[]};
for(const [date,rows] of Object.entries(ref.days))for(const [venueId,time,endTime,...w] of rows){
  if(time.includes(":"))proof.shows.push({venueId,date,time,endTime,title:w.join(" ")});
  else proof.edition.notices.push({venueId,date,title:time});
}
// The printed guide has since been corrected at other venues.
for(const fix of ref.corrections){
  const event=proof.shows.find(e=>e.date===fix.date&&e.venueId===fix.venueId&&e.time===fix.printed);
  Object.assign(event,{time:fix.time,endTime:fix.endTime,sources:[{url:fix.source}]});
}
const status=confirmed=>{
  const v={name:venue.name,status:"review",message:"No venue dates."};
  venueCoverage({items:[],checks:[v,{url:ref.url,status:"ok",posterVerified:confirmed}]},proof,date,compareGuide(proof,date));
  return v.status;
};
assert.equal(status(false),"review");assert.equal(status(true),"ok");
proof.shows.find(x=>x.venueId===venue.id).time="14:00";assert.equal(status(true),"review");
const html='<link rel="canonical" href="'+url+'"><meta property="og:description" content="3 likes, 1 comment - grapevinerockslive on December 29, 2026: &quot;Music at the winery&quot;. ">';
assert.equal(metadata(html,url).caption.text,"Music at the winery");
assert(metadata(html.replace("grapevinerockslive","otherband"),url).foreign);
assert(!metadata(html,url+"other/"));
(async()=>{
 const source={platform:"Instagram",url,published:Date.parse(date)/1000},now=Date.parse(d);
 const read=async u=>u.endsWith("dispatch.json")?JSON.stringify({posts:[source,source,{...source,url:"https://other.test/p/Verified12/"}]}):u===url?html:"";
 const recovered=await recover([],read,()=>{},now);
 assert.equal(recovered.length,1);assert.equal((await recover(recovered,read,()=>{},now)).length,0);
 assert.equal((await recover([],read,()=>{},now+15*86400000)).length,0);
 console.log("Winery, regional, venue post, changed flyer, public recovery and attribution tests passed.");
})().catch(e=>{console.error(e);process.exitCode=1});
