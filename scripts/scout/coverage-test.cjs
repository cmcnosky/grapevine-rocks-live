"use strict";
const {strict:assert}=require("node:assert");
const {publicEmbed,merged,accountMedia}=require("./instagram/feed.cjs");
const {captionRows}=require("./instagram/index.cjs")._test;
const {detail,identify}=require("./regional.cjs");
const {bull,palaceRows,jamRows}=require("./coverage.cjs");
const {update}=require("./refresh.cjs");
const {audit}=require("./audit.cjs");
const today="2026-12-28",context={username:"grapevinerockslive",graphql_media:[{shortcode_media:{
  owner:{username:"grapevinerockslive"},shortcode:"abcdef1",is_video:false,edge_media_to_caption:{edges:[{node:{text:"Jan 8, 2027 | A Band at AJ’s on Main | 8 PM"}}]}
}}]};
const embed=()=>JSON.stringify({contextJSON:JSON.stringify({context})});
const posts=publicEmbed(embed());
assert.equal(posts.length,1);
assert.equal(merged([posts,posts]).length,1);
context.graphql_media[0].shortcode_media.owner.username="someoneelse";
assert.equal(publicEmbed(embed()).length,0);
assert.equal(publicEmbed("Login").length,0);
const base={shows:[],venues:[{id:"ajs-on-main",name:"AJ’s on Main"},{id:"palace-theatre",name:"Palace Theatre"}],edition:{startDate:today,endDate:today}};
const direct=captionRows(posts[0],base,today);
assert.equal(direct[0].time,"20:00");
assert.equal(captionRows({...posts[0],caption:{text:"Cancelled: "+posts[0].caption.text}},base,today).length,0);
const saved=update(base,{items:direct},today);
assert.equal(saved.shows.length,1);
assert.equal(update(saved,{items:direct},today),null);
assert.equal(update(base,{items:[{...direct[0],evidence:""}]},today),null);
const e={name:"A Band LIVE at AJs on Main",url:"https://happeningnext.com/event/a-band",startDate:"2027-01-08T20:00:00-06:00",eventStatus:"https://schema.org/EventScheduled",location:{name:"A.J.s on Main",address:{streetAddress:"651 S Main St",addressLocality:"Grapevine",addressRegion:"TX"}}};
assert.equal(detail(e,e,today).artist,"A Band");
assert.equal(detail(e,{...e,startDate:"2026-11-20T21:00:00-06:00"},today),undefined);
assert.equal(detail(e,{...e,eventStatus:"https://schema.org/EventCancelled"},today),undefined);
assert.equal(identify({location:{name:"Historic Grapevine near Napoli’s"}}),undefined);
assert.equal(detail(e,{...e,location:{...e.location,address:{...e.location.address,streetAddress:"999 Main"}}},today),undefined);
const show={"@type":"Event",startDate:"2027-01-30T15:00:00-0600",description:"January 30 at 3 &amp; 7:30 p.m."};
const script=x=>'<script type="application/ld+json">'+JSON.stringify(x)+'</script>';
const times=palaceRows({event_start:"2027-01-30 15:00:00",title:"Concert",listing_url:"https://tickets.grapevineticketline.com/event/concert"},script(show));
assert.deepEqual(times.map(x=>x.time),["15:00","19:30"]);
const two=update(base,{items:times},today);
assert.equal(two.shows.length,2);assert.equal(update(two,{items:times},today),null);
assert.equal(audit({items:times,checks:[]},two,today).residual.length,0);
assert.equal(audit({items:times,checks:[]},base,today).residual.length,2);
const weekly='<article class="bb-event">Blues at the Bull Every Sunday · 5–8 PM</article>';
assert.equal(bull(weekly,today).length,4);
assert(!bull(weekly+'<article class="bb-event" data-date="2027-01-03">Closed</article>',today).some(x=>x.date==="2027-01-03"));
const open=script({...show,name:"Monday Night Open Jam",eventStatus:"https://schema.org/EventScheduled",startDate:today+"T20:30:00-06:00",organizer:{name:"Airport Cities VFW Post 10454"}})+" Monday Night Open Jam Every Monday · 8:30pm Airport Cities VFW Post 10454, 221 N Main St Next: Mon, Dec 28, Mon, Jan 11 Add to calendar";
const recent=[{venueId:"airport-cities-vfw",date:"2026-12-14",time:"20:30",title:"Monday Night Open Jam",sources:[{url:"https://www.instagram.com/p/123456/"}]}];
assert.deepEqual(jamRows(open,recent,today).map(x=>x.date),[today,"2027-01-11"]);
assert.equal(jamRows(open,[],today).length,0);
accountMedia("mock-key",async(u,opts)=>{
  assert.equal(u.host,"graph.instagram.com");assert(!u.href.includes("mock-key"));assert.equal(opts.redirect,"error");
  return {ok:true,json:async()=>({data:[{username:"grapevinerockslive",permalink:"https://www.instagram.com/p/abcde/",caption:"Guide",media_type:"IMAGE"}]})};
}).then(r=>{assert.equal(r.length,1);console.log("Social source identity, structured posts, cross-year dates, multi-show tickets, venue matches and public reconciliation passed.")});

const {vinIndex,localMatch}=require("./alternates.cjs");
const vin="https://www.hotelvin.com/events/grapevine/a-live-in-the-living-room-123";
assert.deepEqual(vinIndex("<loc>"+vin+"</loc><loc>"+vin+"</loc><loc>"+vin.replace("hotelvin.com","example.com")+"</loc>"),[vin]);
const nap={venue:{id:"venue-c31b084c6004ea0b7536",name:"Napolis Italian Kitchen & Market",address:{city:"Grapevine",region:"TX",street:"309 S Main St",postalCode:"76051"}},links:{suumer:"https://suumer.com/e/test",source:"https://www.napolisgrapevine.com/events/"}};
assert.equal(localMatch(nap),"napolis");
assert.equal(localMatch({...nap,venue:{...nap.venue,name:"Historic Grapevine near Napoli's"}}),undefined);

// A successful import receipt cannot stand in for a calendar read-back.
{
  const {compareGuide,knownPoster,recheckGuide}=require("./instagram/guide-check.cjs");
  const ref=require("./instagram/guide-reference.json");
  const calendar={shows:[],edition:{guideURL:ref.url,notices:[],posterHash:ref.hashes[0],guideThrough:ref.through}};
  for(const [date,rows] of Object.entries(ref.days)){
    for(const [venueId,time,endTime,...names] of rows){
      if(time.includes(":"))calendar.shows.push({date,venueId,time,endTime,title:names.join(" ")});
      else calendar.edition.notices.push({date,venueId,title:time});
    }
  }
  assert.equal(compareGuide(calendar,today).differences.length,3);
  for(const fix of ref.corrections){
    const row=calendar.shows.find(e=>e.date===fix.date&&e.venueId===fix.venueId&&e.time===fix.printed);
    Object.assign(row,{time:fix.time,endTime:fix.endTime,sources:[{url:fix.source}]});
  }
  const checked=compareGuide(calendar,today);
  assert.deepEqual(checked.differences,[]);
  assert.deepEqual([checked.listings,checked.exceptions,checked.corrections.length],[42,7,3]);
  for(const changes of [{status:"cancelled"},{title:"Unrelated show"},{time:"21:00"},{endTime:"23:00"},{sources:[]}]){
    const copy=structuredClone(calendar);
    Object.assign(copy.shows.find(e=>e.venueId==="willhoites"&&e.date==="2026-12-30"),changes);
    assert.equal(compareGuide(copy,today).differences.length,1);
  }
  calendar.shows[0].endTime="";
  calendar.shows[1].time="23:00";
  calendar.shows[2].status="cancelled";
  calendar.shows[3].title="Wrong act";
  calendar.edition.notices.pop();
  assert.equal(compareGuide(calendar,today).differences.length,5);
  assert.equal(compareGuide(calendar,"2027-01-04"),null);
  assert.equal(knownPoster(calendar.edition,ref.url,Buffer.from("new photo")),false);
  assert.equal(compareGuide({...calendar,edition:{...calendar.edition,guideURL:"https://www.instagram.com/p/other1/"}},today),null);
  const post=Buffer.from("test fixture");
  const edition={guideURL:ref.url,guideThrough:ref.through,posterHash:require("node:crypto").createHash("sha256").update(post).digest("hex")};
  const source={...direct[0],endTime:"22:00"};
  const check=s=>audit({items:[source],checks:[]},{...base,shows:[{...source,id:"fixture",...s}]},today);
  assert.equal(check({}).endDifferences.size,0);
  assert.equal(check({endTime:""}).endDifferences.size,1);
  assert.equal(check({endTime:"21:00"}).endDifferences.size,1);
  assert.equal(check({status:"cancelled"}).cancelledSlots.size,1);
  source.endTime="23:59";
  assert.equal(check({endTime:"00:00"}).endDifferences.size,0);
  (async()=>{
    assert.equal((await recheckGuide(edition,today,async()=>post)).status,"ok");
    assert.equal((await recheckGuide(edition,today,async()=>Buffer.from("changed"))).status,"review");
    assert.equal((await recheckGuide(edition,today,async()=>{throw Error("unavailable")})).status,"review");
    assert.equal(await recheckGuide({...edition,guideURL:"https://example.com/p/other1/"},today,()=>assert.fail()),null);
    assert.equal(await recheckGuide(edition,"2027-01-04",()=>assert.fail()),null);
    console.log("Flyer comparison, direct post fallback and published time checks passed.");
  })().catch(error=>{console.error(error);process.exitCode=1});
}
