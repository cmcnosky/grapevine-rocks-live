"use strict";
const {SOURCE_REGISTRY,_internals:{decodeHtml,extractJsonLdEvents,normalizeClock}}=require("./venues/index.cjs");
const {publicEmbed}=require("./instagram/feed.cjs");
const registry=new Map(SOURCE_REGISTRY.map(v=>[v.id,v]));
const iso=d=>d.toISOString().slice(0,10);
const plus=(d,n)=>iso(new Date(Date.parse(d+"T12:00Z")+n*86400000));
const day=d=>new Date(d+"T12:00Z").getUTCDay();
const text=s=>decodeHtml(s.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ")).replace(/&rsquo;/g,"’").replace(/\s+/g," ").trim();
const safe=s=>s&&!/cancel|postpon|closed|private party|tba\b|reschedul/i.test(s);
const palace="https://tickets.grapevineticketline.com/events/23367";
const jam="https://www.learnwithsonora.com/jams/fort-worth-tx/open-jams";
const willListing="https://happeningnext.com/event/tom-loris-at-willhoites-eid3a0edlwkgg";
const nye="https://www.eventbrite.com/e/grapevine-elks-new-years-eve-party-tickets-2006848725561";
const elksHome="https://www.elks.org/lodges/home.cfm?LodgeNumber=2483";
const elksBand="https://www.elks.org/lodges/lodgefacilities.cfm?LodgeNumber=2483";
const city="https://www.grapevinetexasusa.com/event/rss/";
async function read(url,depth=0){
  const r=await fetch(url,{redirect:"manual",signal:AbortSignal.timeout(16000),headers:{"user-agent":"GRLCalendarScout/1.0 (+https://cmcnosky.github.io/grapevine-rocks-live/)"}});
  if(depth<2&&r.status>=300&&r.status<400&&r.headers.get("location")){
    const next=new URL(r.headers.get("location"),url);
    const {place}=require("./napolis.cjs");
    const moved=(url===place||url===place+"/calendar.ics")&&next.href===url.replace("https://suumer.com/","https://suumer.dev/");
    if((moved||next.origin===new URL(url).origin)&&!next.username&&!next.password)return read(next.href,depth+1);
  }
  if(!r.ok||+r.headers.get("content-length")>4000000)throw Error("Source unavailable");
  const s=await r.text();
  if(!s||s.length>4000000||/Performing security verification|<title>Access Denied/i.test(s))throw Error("No source data");
  return s;
}
function row(id,date,time,title,url,extra={}){
  return {venueName:registry.get(id).name,venueId:id,date,time,endTime:"",artist:title,title,
    sourceLabel:registry.get(id).label,sourceURL:url||registry.get(id).url,notes:"",...extra};
}
function bull(html,today){
  const rows=[],id="bohemian-bull";
  const cards=[...html.matchAll(/<article\b[^>]*class="bb-event"[^>]*>[\s\S]*?<\/article>/gi)];
  if(!cards.length)throw Error("Event cards missing");
  for(const [card] of cards) {
    const date=card.match(/data-date="(20\d\d-\d\d-\d\d)"/)?.[1];
    const value=text(card);
    if(!safe(value))continue;
    if(/Blues at the Bull Every Sunday · 5[–-]8 PM/i.test(value)){
      for(let n=0;n<28;n++){
        const d=plus(today,n);
        if(day(d)===0&&!cards.some(([s])=>s.includes('data-date="'+d+'"')&&!safe(text(s))))
          rows.push(row(id,d,"17:00","Blues at the Bull",null,{endTime:"20:00",recurring:true}));
      }
    }
    if(!date||date<today||date>plus(today,120))continue;
    const name=text(card.match(/class="name">([^<]+)/)?.[1]||"");
    const t=value.match(/(?:Starts\s+)?(\d{1,2}(?::\d\d)?)(?:[–-](\d{1,2}(?::\d\d)?))?\s*(AM|PM)\b/i);
    if(!t||!/^Live Music at The Bull\s*[–-]/i.test(name))continue;
    const artist=name.replace(/^Live Music at The Bull\s*[–-]\s*/i,"").replace(/ Kicks in the New Year$/i,"");
    rows.push(row(id,date,normalizeClock(t[1]+t[3]),artist,null,{endTime:t[2]?normalizeClock(t[2]+t[3]):""}));
  }
  return rows;
}
function series(id,today,html){
  const rows=[];
  if(!/Karaoke every Tuesday at 8\s*pm/i.test(text(html)))return rows;
  for(let n=0;n<28;n++){
    const d=plus(today,n);
    if(day(d)===2)rows.push({...row(id,d,"20:00","Karaoke"),recurring:true});
  }
  return rows;
}
function palaceIndex(html,today){
  const out=[];
  for(const m of html.matchAll(/\{"event_id":"\d+","title".*?\}/g)){
    const x=JSON.parse(m[0]),d=x.event_start?.slice(0,10);
    if(!/^Palace Theatre(?: 20\d\d)?$/i.test(x.venue_name)||!d||d<today||d>plus(today,120))continue;
    if(!safe(x.title)||!/\b(?:music|sing[s]?|tribute|concert|guitar|band|orchestra|abba|walkin|gatlin|symphony|piano|jazz|choir)\b/i.test(text(x.title)))continue;
    if(!/^https:\/\/tickets\.grapevineticketline\.com\/(?:event|tickets)\/[\w-]+$/i.test(x.listing_url))continue;
    out.push(x);
  }
  return out;
}
function palaceRows(x,html){
  const date=x.event_start.slice(0,10),title=text(x.title);
  const detail=extractJsonLdEvents(html).find(y=>y.startDate?.slice(0,16)===x.event_start.slice(0,16).replace(" ","T"));
  if(!detail||!safe(title+" "+detail.eventStatus)||!safe(text(detail.description||"")))return [];
  const heading=new Date(date+"T12:00Z").toLocaleDateString("en-US",{timeZone:"UTC",month:"long",day:"numeric"});
  const clock=text(detail.description).split(heading+" at ")[1]?.match(/^(\d{1,2}(?::\d\d)?)(?:\s*&\s*(\d{1,2}(?::\d\d)?))?\s*(p|a)\.?m\.?/i);
  if(!clock)return [];
  const times=clock.slice(1,3).filter(Boolean).map(h=>normalizeClock(h+clock[3]+"m"));
  if(!times[0]||times[0]!==x.event_start.slice(11,16))return [];
  return times.map(time=>row("palace-theatre",date,time,title,x.listing_url,{sourceLabel:"Palace Theatre box office"}));
}
function jamRows(html,history,today){
  // The lodge page sometimes links to a long-expired PDF. Require a dated
  // occurrence, address, a recent GRL guide and a current series listing.
  const id="airport-cities-vfw";
  const e=extractJsonLdEvents(html).find(x=>x.name==="Monday Night Open Jam"&&x.organizer?.name==="Airport Cities VFW Post 10454");
  const date=e?.startDate?.slice(0,10);
  if(!date||date<today||date>plus(today,6)||day(date)!==1||e.startDate.slice(11,16)!=="20:30"||
    !/EventScheduled$/.test(e.eventStatus)||!/221 N Main St/i.test(text(html))||!safe(e.description)||
    !history.some(s=>s.venueId===id&&s.date>=plus(today,-42)&&s.date<date&&s.time==="20:30"&&/Monday Night Open Jam/i.test(s.title)&&
      s.sources?.some(a=>a.url.includes("instagram.com/p/"))))return [];
  const block=text(html).split("Monday Night Open Jam Every Monday")[1]?.split("Add to calendar")[0]||"";
  if(!/Airport Cities VFW Post 10454, 221 N Main St/.test(block)||!safe(block))return [];
  // Only literal dates on this jam's own card. Do not extrapolate from the weekday.
  const listed=new Set((block.split("Next: ")[1]||"").match(/Mon, [A-Z][a-z]{2} \d{1,2}/g)||[]);
  const out=[];
  for(let n=0;n<28;n+=7){
    const d=plus(date,n);
    const label=new Date(d+"T12:00Z").toLocaleDateString("en-US",{timeZone:"UTC",weekday:"short",month:"short",day:"numeric"});
    if(listed.has(label))out.push(row(id,d,"20:30",e.name,jam,{sourceLabel:"Sonora open jam calendar"}));
  }
  return out;
}
async function extend(report,catalog,today,get=read){
  const actual=id=>report.items.filter(x=>x.venueId===id);
  function record(id,posts,msg,url,partial=false){
    const check=report.checks.find(c=>c.name===registry.get(id).name);
    if(!check)throw Error("Missing source");
    for(const x of posts)if(!report.items.some(y=>y.venueId===id&&y.time===x.time&&x.date===y.date&&x.artist===y.artist&&x.title===y.title))report.items.push(x);
    Object.assign(check,{status:partial?"review":"ok",message:msg,url:url||registry.get(id).url});
  }
  const tasks={
    tolberts:async id=>{
      if(actual(id).length)return;
      const {jsonLdToItem}=require("./venues/index.cjs")._internals;
      const source=registry.get(id);
      for(const url of ["https://tolbertsrestaurant.com/","https://tolbertsrestaurant.com/calendar?date="+today.slice(0,7)]){
        const data=extractJsonLdEvents(await get(url).catch(()=>"")).filter(e=>source.include(e)).map(e=>jsonLdToItem(e,source,source.url)).filter(x=>x?.date>=today&&x.time);
        if(data.length){record(id,data,"Read "+data.length+" dated events on the official alternate listing.",url);break;}
      }
    },
    "bohemian-bull":async id=>{
      const a=bull(await get(registry.get(id).url),today);
      record(id,a,"Read "+a.length+" dated performances and weekly jams from the Grapevine location.",null,!a.length);
    },
    "grapevine-elks":async id=>{
      const [karaoke,friday]=await Promise.all([elksHome,elksBand].map(u=>get(u).then(text).catch(()=>"")));
      let missing=0;
      const rows=actual(id);
      if(!rows.length)throw Error("Missing calendar");
      for(const x of rows){
        if(day(x.date)===4&&/^Karaoke/i.test(x.title)&&/Thursday Night Karaoke.{0,90}starts at 7:00 pm/i.test(karaoke)){
          x.time="19:00";x.artist=x.title.replace(/^Karaoke w\/ /,"");x.supportURL=elksHome;
        }else if(day(x.date)===5&&x.program==="friday"&&/band will play from 7:30pm until 11pm/i.test(friday)){
          x.time="19:30";x.endTime="23:00";x.supportURL=elksBand;
        }else if(x.date==="2026-12-31"&&x.title==="2:Fourteen Band"&&
          /08:30 PM - 12:30 AM Live Music by 2:Fourteen/i.test(text(await get(nye).catch(()=>"")))){
          x.time="20:30";x.endTime="00:30";x.supportURL=nye;x.title="New Year’s Eve with 2:Fourteen";
        }else{missing++;continue;}
        x.notes="";x.sourceLabel="Grapevine Elks calendar";
      }
      record(id,[],(rows.length-missing)+" dated programs matched to the lodge’s weekly hours. "+missing+" exceptions without a verified time.",null,missing>0);
    },
    "palace-theatre":async id=>{
      const list=palaceIndex(await get(palace),today);
      if(!list.length)throw Error("No music listings");
      let missing=0;const shows=[];
      for(const x of list.slice(0,25)){
        const a=await get(x.listing_url).then(html=>palaceRows(x,html)).catch(()=>[]);
        if(!a.length)missing++;
        shows.push(...a);
      }
      record(id,shows,"Box office lists "+shows.length+" performance times. "+missing+" entries without matched times.",palace,missing>0||list.length>25);
    },
    "airport-cities-vfw":async id=>{
      const a=jamRows(await get(jam),catalog.shows,today);
      if(a.length)record(id,a,"Dated Monday jam matched a recent GRL listing. Post calendar is out of date. Weekend acts need another source.",jam,true);
    },
    "grape-vine-springs":async id=>{
      const url=registry.get(id).url;const obj=JSON.parse(await get(url+"?format=json"));
      if(obj.collection?.fullUrl==="/events"&&Array.isArray(obj.upcoming)&&!obj.upcoming.length&&!actual(id).length)
        record(id,[],"The winery’s calendar explicitly lists no upcoming events.",url);
    },
    willhoites:async id=>{
      const page=await get(registry.get(id).url);
      const a=series(id,today,page);
      const acts=actual(id).filter(x=>!x.time);
      const socials=await get("https://www.instagram.com/willhoitesgrapevine/embed/").then(s=>publicEmbed(s,"willhoitesgrapevine")).catch(()=>[]);
      for(const x of acts){
        const date=new Date(x.date+"T12:00Z").toLocaleDateString("en-US",{timeZone:"UTC",month:"long",day:"numeric"});
        const post=socials.find(p=>Math.abs(p.timestamp*1000-Date.parse(x.date))<31*86400000&&p.caption.text.includes(date)&&safe(p.caption.text)&&p.caption.text.toLowerCase().includes(x.artist.toLowerCase()+" live at "));
        const match=post?.caption.text.toLowerCase().split(x.artist.toLowerCase()+" live at ")[1]?.match(/^(\d{1,2}(?::\d\d)?\s*(?:am|pm))\b/);
        if(match){x.time=normalizeClock(match[1]);x.supportURL=post.sourceURL;x.notes="";}
        if(!x.time&&x.date==="2026-12-30"&&/^Tom Loris$/i.test(x.artist)&&/Tom Loris at Willhoite.s Schedule Wed, 30 Dec, 2026 at 08:00 pm/i.test(text(await get(willListing)))){
          x.time="20:00";x.artist=x.title="Tom Loris";x.supportURL=willListing;x.notes="";
        }
      }
      if(acts.length)record(id,a,"Matched "+acts.filter(x=>x.time).length+" of "+acts.length+" poster acts. Checked weekly karaoke.",null,acts.some(x=>!x.time));
      else report.items.push(...a);
    },
    "glass-cactus":async id=>{
      const xml=await get(city),rows=[];
      for(const section of xml.split("<item>").slice(1)){
        const title=text(section.match(/<title>([^<]+)/)?.[1]||"");
        const url=section.match(/<link>(https:\/\/www\.grapevinetexasusa\.com\/event\/[^<]+)<\/link>/)?.[1];
        if(!url||!/Glass Cactus/i.test(title)||!safe(title))continue;
        const details=await get(url);
        const m=details.match(/var startDate = "([A-Za-z]+, [A-Za-z]+ \d{1,2}, 20\d{2}) (\d+:\d\d [AP]M)"/);
        if(!m||!/(live music|concert|featuring|\bDJ\b)/i.test(section))continue;
        const date=iso(new Date(m[1]+" 12:00 UTC"));
        if(date>=today)rows.push(row(id,date,normalizeClock(m[2]),title,url,{artist:title.split(/featuring /i).pop(),sourceLabel:"Visit Grapevine events"}));
      }
      if(rows.length)record(id,rows,"Found "+rows.length+" dated performance(s) on the city calendar.",rows[0].sourceURL);
    }
  };
  await Promise.all(Object.entries(tasks).map(async([id,fn])=>{
    try{await fn(id);}catch{
      const c=report.checks.find(c=>c.name===registry.get(id).name);
      if(c){if(c.status==="ok")c.status="review";c.message="Supplemental calendar unavailable or changed. "+c.message;}
    }
  }));
  const {hotel,town}=require("./alternates.cjs");
  await Promise.all([require("./regional.cjs").regional(report,today,get),hotel(report,today,get).catch(()=>{})]);
  await town(report,today,get).catch(()=>{});
  await Promise.all([require("./napolis.cjs").napolis(report,today,get),require("./venue-posts.cjs").wineryPosts(report,today,get)]);
}
module.exports={extend,bull,series,palaceIndex,palaceRows,jamRows};
