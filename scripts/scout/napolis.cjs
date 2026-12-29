"use strict";
const ICAL=require("ical.js");
const {SOURCE_REGISTRY,_internals:{decodeHtml}}=require("./venues/index.cjs");
const venue=SOURCE_REGISTRY.find(v=>v.id==="napolis");
const place="https://suumer.com/places/venue-c31b084c6004ea0b7536";
const posts="https://www.restaurants10.com/US/Grapevine/117200317567/Napoli%27s-Italian-Kitchen-%26-Market";
const local=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago",dateStyle:"short",timeStyle:"short",hourCycle:"h23"});
const text=s=>decodeHtml(String(s||"").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
const nearby=/giving machine|light the world|next to|in front of|near\b|outside\b|across (?:the street )?from|town square|gazebo|peace plaza/i;
const music=/\b(?:live music|live at|concert|duo|band|trio|acoustic|karaoke|guitarist|singer|perform(?:ing|ance)|jazz|music|dj|choir|open mic|yacht rock)\b/i;
function identity(html) {
  const info=[...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .map(m=>{try{return JSON.parse(m[1])}catch{return null}}).find(x=>x?.["@type"]==="Place"&&[place,place.replace("suumer.com","suumer.dev")].includes(x.url));
  return !!(info&&info.name==="Napolis Italian Kitchen & Market"&&info.sameAs==="https://www.napolisgrapevine.com/"&&
    info.address?.addressLocality==="Grapevine"&&info.address?.addressRegion==="TX"&&info.address?.postalCode==="76051"&&
    /309 S(?:outh)?\.? Main St(?:reet)?, Grapevine, TX 76051/i.test(text(html)));
}
function calendar(ics,html,today){
  if(!identity(html)||!/^BEGIN:VCALENDAR\b/.test(ics)||!ics.trim().endsWith("END:VCALENDAR"))throw Error("Wrong calendar");
  const cal=new ICAL.Component(ICAL.parse(ics));
  if(cal.getFirstPropertyValue("x-wr-calname")!=="Napolis Italian Kitchen & Market")throw Error("Wrong venue");
  const rows=[],events=cal.getAllSubcomponents("vevent");
  for(const e of events){
    const field=k=>e.getFirstPropertyValue(k);
    const title=text(field("summary")),description=text(field("description")),loc=text(field("location"));
    if(nearby.test([title,description,loc].join(" ")))continue;
    const s=field("dtstart"),end=field("dtend");
    if(!s||s.isDate||s.zone!==ICAL.Timezone.utcTimezone||!/^309 S(?:outh)?\.? Main St(?:reet)?\.?(?: #100)?, Grapevine, TX,? 76051$/i.test(loc))throw Error("Incomplete venue or time");
    const [date,time]=local.format(s.toJSDate()).split(" ");
    if(date<today)continue;
    const link=String(field("url")||"").match(/^https:\/\/suumer\.com\/events\?[^#]*#outing-([a-z0-9_-]+)$/i);
    const exact=link&&link[1].endsWith("-"+date)&&field("status")==="CONFIRMED"&&!field("rrule")&&
       music.test(title)&&!/\bcancel|postpon|closed|private|reschedul|tba\b/i.test(title+" "+description);
    const endTime=end&&!end.isDate&&end.zone===ICAL.Timezone.utcTimezone&&end.toJSDate()>s.toJSDate()&&end.toJSDate()-s.toJSDate()<12*3600000?local.format(end.toJSDate()).split(" ")[1]:"";
    rows.push({venueId:venue.id,venueName:venue.name,date,time,endTime,title,artist:exact?title:"",
      sourceURL:exact?"https://suumer.com/e/"+link[1]:place,sourceLabel:"Suumer · Napoli’s calendar",
      notes:exact?"":"Calendar listing without a confirmed musical act or exact event link.",evidence:exact?"napolis-calendar":""});
  }
  if(!events.length&&!/Nothing is listed right now/i.test(html))throw Error("No empty calendar confirmation");
  return rows;
}
function social(html,today){
  if(!html.includes("117200317567")||!/Napoli['’]s Italian Kitchen & Market/i.test(text(html))||!/309 S Main Street #100/.test(html))return null;
  const updates=[];
  for(const m of html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)){
    const d=m[1].match(/<h5[^>]*>\s*(\d\d)\/(\d\d)\/(20\d\d)\s*<\/h5>/);
    if(!d)continue;
    const date=d[3]+"-"+d[1]+"-"+d[2],caption=text(m[1].split("</h5>").at(-1));
    if(date<=today&&Date.parse(today)-Date.parse(date)<60*86400000)updates.push({date,caption});
  }
  return updates.length?updates:null;
}
async function napolis(report,today,get){
  const check=report.checks.find(x=>x.name===venue.name);
  if(!check)return;
  const [ics,html,feed]=await Promise.all([place+"/calendar.ics",place,posts].map(async url=>{
    try{return await get(url)}catch{return get(url).catch(()=>"")}
  }));
  const updates=social(feed,today);
  if(updates)report.napoliRead={count:updates.length,latest:updates[0].date};
  const recent=updates?.filter(x=>music.test(x.caption)&&!nearby.test(x.caption))||[];
  const note=updates?" "+updates.length+" public restaurant updates checked, latest "+updates[0].date+".":" Restaurant post mirror unavailable or stale.";
  const direct=check.status==="ok",previous=check.message;
  let rows;
  try{rows=calendar(ics,html,today);}
  catch{
    check.message=(direct?previous:"No verified direct calendar.")+" Could not validate Napoli’s alternate feed."+note;
    if(!direct)check.status="review";
    return;
  }
  const pending=report.items.filter(x=>x.venueId===venue.id&&(!x.time||x.notes)&&!rows.some(y=>y.date===x.date&&y.time===x.time&&y.evidence));
  for(const row of rows){
    if(!report.items.some(x=>x.venueId===venue.id&&x.date===row.date&&x.time===row.time&&!x.notes))report.items.push(row);
  }
  // A post date is never the show date. Keep new music mentions visible if
  // the dated calendar has no counterpart, including schedule changes.
  if(recent.length){
    report.items.push({venueId:venue.id,venueName:venue.name,title:"Restaurant music announcement",sourceURL:posts,
      sourceLabel:"Napoli’s public posts",notes:"Check for a new date or change. "+recent[0].caption.slice(0,240)});
  }
  if(!direct)check.url=place;
  check.status=pending.length||recent.length||rows.some(x=>!x.evidence)?"review":"ok";
  check.message=(direct?"Direct or regional dates also found. ":"Restaurant widget unavailable. ")+
    "Suumer venue calendar and address verified. "+rows.length+" upcoming entries."+note+
    (recent.length?" Music announcement detected.":"");
  console.log("Napoli’s: "+check.message);
}
module.exports={napolis,calendar,social,identity,place};
