"use strict";
// Secondary discovery: an index card is not a show. Match the dated detail
// page to the index, venue name, known address and Grapevine time zone.
const {SOURCE_REGISTRY,_internals:{decodeHtml,extractJsonLdEvents,parseEventDate}}=require("./venues/index.cjs");
const start="https://happeningnext.com/grapevine/";
const willEncore="https://stayhappening.com/e/strangle-love-live-at-willhoites-E2IT083J1YA";
const clean=s=>decodeHtml(s||"").replace(/\s+/g," ").trim();
const norm=s=>clean(s).toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]/g,"");
const rooms={
  "ajs-on-main":[/^ajsonmain$/, /^651s(?:outh)?main/],
  "cross-timbers":[/^crosstimberswinery(?:llc)?$/, /^805n(?:orth)?mainst(?:reet)?$/],
  napolis:[/^napolis(?:italian(?:kitchen(?:andmarket)?|restaurant|cafe))?(?:grapevine)?$/, /^309s(?:outh)?main/],
  "rock-and-brews":[/^rockandbrewsgrapevine$/, /^520w(?:est)?(?:state)?(?:hwy|highway)114/],
  "airport-cities-vfw":[/^airportcitiesvfw(?:post)?(?:10454)?$/, /^221n(?:orth)?main/],
  willhoites:[/^willhoites(?:restaurant)?$/, /^(?:432s(?:outh)?main|140w(?:est)?franklin)/],
  "third-rail":[/^thirdrail(?:bar(?:and)?events|atharvesthall)?$/, /^815s(?:outh)?main/],
  tolberts:[/^tolberts(?:restaurantandchiliparlor)?$/, /^423s(?:outh)?main/],
  "grape-vine-springs":[/^grapevinespringswinery$/, /^409s(?:outh)?main/],
  "glass-cactus":[/^glasscactus(?:nightclub)?$/, /^1501gaylordtrail/]
};
function identify(e){
  return Object.keys(rooms).find(id=>rooms[id][0].test(norm(e.location?.name)));
}
function detail(index,event,today){
  const id=identify(index),loc=event?.location?.address;
  if(!id||!event||identify(event)!==id||!loc||!rooms[id][1].test(norm(loc.streetAddress))||
    norm(loc.addressLocality)!=="grapevine"||!/^t(?:x|exas)$/.test(norm(loc.addressRegion))||
    (!/^https:\/\/happeningnext\.com\/event\/[\w-]+$/.test(index.url)&&index.url!==willEncore)||index.url!==event.url||
    index.startDate?.slice(0,10)!==event.startDate?.slice(0,10)||norm(index.name)!==norm(event.name)||
    !/\/EventScheduled$/.test(event.eventStatus)||!/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d-0[56]:00$/.test(event.startDate))return;
  const s=parseEventDate(event.startDate),end=parseEventDate(event.endDate);
  if(!s?.time||s.date<today||s.date+"T"+s.time!==event.startDate.slice(0,16)||
    end&&Date.parse(event.endDate)-Date.parse(event.startDate)>14*3600000)return;
  const title=clean(event.name);
  const booked=id==="willhoites"&&norm(event.organizer?.name)==="kenranproductions"&&/ at Willhoite[’']?s$/i.test(title);
  if(!booked&&!/\b(?:live|duo|band|tribute|concert|music|karaoke|blues|acoustic|dj|jam|texas flood)\b/i.test(title)||
    /cancel|postpon|rescheduled|giving machine|private event|\bnear\b|\btba\b/i.test(title+" "+event.description))return;
  const artist=title.replace(/\s*\|?\s+(?:live )?(?:at|in) (?:third rail|aj['’]?s on main|rock and brews|willhoite|tolbert|napoli|cross timbers winery).*$/i,"")
    .replace(/^GRAPEVINE \| LIVE YACHT ROCK \| VFW \| /,"").trim();
  if(!artist||artist.length>110)return;
  return {venueId:id,venueName:SOURCE_REGISTRY.find(v=>v.id===id).name,sourceURL:event.url,
    sourceLabel:event.url===willEncore?"StayHappening · Grapevine":"HappeningNext · Grapevine",date:s.date,time:s.time,endTime:end?.time||"",
    title:artist,artist,notes:"",evidence:"venue-address-date",...(booked?{booking:"KenRan Productions"}:{})};
}
async function regional(report,today,get){
  const lists=await Promise.all(["music","live-music","concerts","nightlife","this-weekend","performances"].map(async suffix=>{
    try{return extractJsonLdEvents(await get(start+suffix));}catch{return [];}
  }));
  const found=new Map();
  for(const e of lists.flat()){
    if(!identify(e)||!/^https:\/\/happeningnext\.com\/event\/[\w-]+$/.test(e.url)||!e.startDate||e.startDate<today||
       Date.parse(e.startDate)-Date.parse(today)>120*86400000)continue;
    found.set(e.url,e);
  }
  const unresolved=new Set(),rows=[];
  const priority=e=>Number(["napolis","cross-timbers"].includes(identify(e)));
  const ranked=[...found.values()].sort((a,b)=>priority(b)-priority(a));
  const candidates=ranked.filter((e,i)=>i<55||priority(e));
  for(let i=0;i<candidates.length;i+=4){
    await Promise.all(candidates.slice(i,i+4).map(async e=>{
      const id=identify(e);
      try{
        const event=extractJsonLdEvents(await get(e.url)).find(x=>x.url===e.url);
        let item=detail(e,event,today);
        // Some series link to the initial performance, months before the advertised date.
        if(!item&&id==="willhoites"&&/strangle love/i.test(e.name)&&e.startDate==="2027-01-29"){
          const single=extractJsonLdEvents(await get(willEncore)).find(x=>x.url===willEncore&&/Strangle Love/i.test(x.name));
          if(single)item=detail({...single,startDate:e.startDate},single,today);
        }
        if(item){rows.push(item);return;}
      }catch{}
      // A second index entry without a usable time is not a new gap when
      // the identical event is already covered by a dated source.
      if(report.items.some(x=>x.venueId===id&&x.date===e.startDate.slice(0,10)&&x.time&&
        !x.notes&&!x.action&&norm(e.name)===norm(x.title)))return;
      unresolved.add(id);
      report.items.push({title:clean(e.name),artist:"",date:e.startDate.slice(0,10),time:"",venueId:id,
        venueName:SOURCE_REGISTRY.find(v=>v.id===id).name,sourceURL:e.url,sourceLabel:"Grapevine regional calendar",notes:"Index and event detail could not be matched. Retry automatically."});
    }));
  }
  report.items.push(...rows.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)));
  for(const id of Object.keys(rooms)){
    const name=SOURCE_REGISTRY.find(v=>v.id===id).name,check=report.checks.find(c=>c.name===name);
    const extra=rows.filter(x=>x.venueId===id);
    if(!check)continue;
    if(extra.length){
      const previous=check.status==="ok"||!["ajs-on-main","rock-and-brews","airport-cities-vfw","napolis","cross-timbers"].includes(id)?check.message+" ":"";
      check.message=previous+extra.length+" additional regional listings matched by venue, address, date and time.";
      if(["ajs-on-main","rock-and-brews","airport-cities-vfw","napolis","cross-timbers"].includes(id)){
        check.status="ok";check.url=extra[0].sourceURL;
        check.message+=" Direct schedule limited. Using alternate listings.";
      }
    }
    if(unresolved.has(id)){
      check.status="review";
      check.message+=" A regional listing has conflicting or incomplete details.";
    }
    if(id==="napolis"&&!extra.length&&check.status==="review")check.message="Restaurant page has no dated listings. No venue match in "+lists.filter(a=>a.length).length+" regional calendars. Nearby stages excluded.";
  }
  report.checks.push({name:"Grapevine regional music calendars",url:start+"music",
    status:lists[0].length&&lists[1].length&&found.size<=55?"ok":"error",
    message:found.size+" candidate links. "+rows.length+" matched events. "+unresolved.size+" venues with unmatched listings."});
}
module.exports={regional,detail,identify};
