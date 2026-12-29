"use strict";
const {SOURCE_REGISTRY,_internals:{jsonLdToItem,extractJsonLdEvents}}=require("./venues/index.cjs");
const {identify}=require("./regional.cjs");
const vin="https://www.hotelvin.com/sitemap.xml";
const sources=new Map(SOURCE_REGISTRY.map(s=>[s.id,s]));
const napId="venue-c31b084c6004ea0b7536";
function vinIndex(xml){
  return [...new Set([...xml.matchAll(/<loc>(https:\/\/www\.hotelvin\.com\/events\/grapevine\/[\w-]*live-in-the-living-room[\w-]*\/?)<\/loc>/gi)].map(x=>x[1]))];
}
async function hotel(report,today,read){
  const venue=sources.get("hotel-vin-lobby");
  const check=report.checks.find(c=>c.name===venue.name);
  if(!check)return;
  const urls=vinIndex(await read(vin));
  if(!urls.length)return;
  const known=url=>report.items.some(x=>x.venueId===venue.id&&x.sourceURL===url&&x.time);
  let misses=0;
  for(let i=0;i<Math.min(urls.length,40);i+=3){
    await Promise.all(urls.slice(i,i+3).map(async url=>{
      if(known(url))return;
      const html=await read(url).catch(()=>"");
      const rows=extractJsonLdEvents(html).filter(e=>/\|\s*Live in the Living Room$/i.test(e.name))
        .map(e=>jsonLdToItem({...e,url},venue,url)).filter(x=>x?.time);
      if(rows.length!==1){misses++;return;}
      if(rows[0].date<today)return;
      report.items=report.items.filter(x=>x.sourceURL!==url||x.time);
      report.items.push(rows[0]);
    }));
  }
  const count=urls.filter(known).length;
  if(count){
    check.status=misses||urls.length>40||report.items.some(x=>x.venueId===venue.id&&!x.time)?"review":"ok";
    check.message=count+" dated performances verified from Hotel Vin’s event pages. "+misses+" unread pages.";
  }
}
function localMatch(x){
  const v=x?.venue,address=v?.address;
  if(address?.city!=="Grapevine"||address?.region!=="TX"||address?.postalCode!=="76051")return;
  const id=identify({location:{name:v.name}});
  if(!id)return;
  if(id==="napolis"&&(v.id!==napId||!/^309 S(?:outh)?\.? Main St/i.test(address.street)))return;
  if(id==="cross-timbers"&&!/^805 N(?:orth)?\.? Main St(?:reet)?\.?$/i.test(address.street))return;
  const house=sources.get(id);
  if(!house||!/^https:\/\/suumer\.com\/e\/[a-z\d_-]+$/i.test(x.links?.suumer)||!/^https:\/\//.test(x.links?.source))return;
  return id;
}
async function town(report,today,get){
  const to=new Date(Date.parse(today+"T12:00Z")+60*86400000).toISOString().slice(0,10);
  const feed=new URL("https://suumer.com/api/v1/events");
  feed.search=new URLSearchParams({town:"Grapevine, TX",from:today,to,category:"music",limit:50,radius:4});
  const check={name:"Grapevine music cross-check",url:feed.href,status:"error",message:"Secondary music feed unavailable."};
  report.checks.push(check);
  let count=0,nap=0;
  for(let page=0;page<6;page++){
    const result=JSON.parse(await get(feed.href));
    if(!Array.isArray(result.events))return;
    for(const x of result.events){
      const venueId=localMatch(x);if(!venueId||!x.title||!x.start?.date||x.start.date<today)continue;
      const venue=sources.get(venueId);
      count++;
      if(venueId==="napolis")nap++;
      const timed=x.start.timeZone==="America/Chicago"&&x.start.precision==="exact"&&!x.start.allDay;
      const reading={venueId,venueName:venue.name,artist:x.title,title:x.title,date:x.start.date,time:timed?x.start.time:"",
        endTime:timed?x.end?.time||"":"",sourceURL:x.links.suumer,sourceLabel:"Suumer",supportURL:x.links.source,
        notes:"Secondary calendar: "+x.status+". Cross-check original listing."};
      // Do not mistake another site repeating a listing for two independent sources.
      // Only promote a direct, dated matching event on the venue’s own domain.
      if(timed&&x.status==="scheduled"&&new URL(x.links.source).origin===new URL(venue.url).origin){
        const page=await get(x.links.source).catch(()=>"");
        const rows=extractJsonLdEvents(page).map(e=>jsonLdToItem({...e,url:x.links.source},venue,x.links.source))
          .filter(e=>e&&e.date===reading.date&&e.time===reading.time&&e.title.toLowerCase()===x.title.toLowerCase());
        if(rows.length===1&&!report.items.some(y=>y.venueId===venueId&&y.date===reading.date&&y.time===reading.time))
          report.items.push(rows[0]);
      }
      report.items.push(reading,{...reading,sourceURL:x.links.source,sourceLabel:"Original event"});
    }
    if(!result.nextCursor){
      check.status="ok";check.message=count+" matches to monitored venues in the next 60 days.";
      const entry=report.checks.find(c=>c.name===sources.get("napolis").name);
      if(entry&&entry.status!=="ok")entry.message+=" Suumer returned "+nap+" music listings at the restaurant.";
      return;
    }
    feed.searchParams.set("cursor",result.nextCursor);
  }
  check.status="review";check.message="Secondary listings exceeded the scan limit.";
}
module.exports={hotel,town,vinIndex,localMatch};
