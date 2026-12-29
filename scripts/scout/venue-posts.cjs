"use strict";
const {SOURCE_REGISTRY,_internals:{decodeHtml}}=require("./venues/index.cjs");
const wineryURL="https://www.evepla.com/US/Grapevine/151903308168638/Cross-Timbers-Winery";
const winery=SOURCE_REGISTRY.find(v=>v.id==="cross-timbers");
const clean=s=>decodeHtml(s.replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
const day=86400000;
function valid(s){return /^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
function posts(html,today){
  if(!/Cross Timbers Winery, 805 N Main Street, Grapevine, TX/i.test(clean(html.match(/<title[^>]*>[^<]*<\/title>/i)?.[0]||""))||
     !html.includes("facebook.com/151903308168638"))return [];
  const rows=[];
  for(const [,body] of html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)){
    const d=body.match(/<h5[^>]*>\s*(\d\d)\/(\d\d)\/(20\d\d)\s*<\/h5>/);
    if(!d)continue;
    const date=d[3]+"-"+d[1]+"-"+d[2];
    if(valid(date)&&date<=today&&Date.parse(today)-Date.parse(date)<=31*day)rows.push({date,caption:clean(body.split("</h5>").at(-1))});
  }
  return rows.sort((a,b)=>b.date.localeCompare(a.date));
}
function clock(t){
  const m=t?.match(/^(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*([ap])\.?m\.?$/i);
  return m?String(Number(m[1])%12+(m[3].toLowerCase()==="p"?12:0)).padStart(2,"0")+":"+(m[2]||"00"):"";
}
const months="jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
function eventDate(s,posted){
  const m=s.match(/^([a-z]+|\d\d?)[ /-]+(\d\d?)(?:st|nd|rd|th)?(?:[, /-]+(20\d\d))?$/i);
  if(!m||!valid(posted)||!/^([0-9]{1,2}|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)$/i.test(m[1]))return "";
  const month=Number(m[1])||months.indexOf(m[1].toLowerCase().slice(0,3))+1;
  const year=Number(m[3])||Number(posted.slice(0,4))+(month===1&&posted.slice(5,7)==="12"?1:0);
  const date=year+"-"+String(month).padStart(2,"0")+"-"+m[2].padStart(2,"0");
  return valid(date)&&date>=posted&&Date.parse(date)-Date.parse(posted)<=60*day?date:"";
}
// A dated announcement from this address only. "Today", posting times,
// guesses about AM/PM and promotional text never supply missing fields.
function announcement(venue,url,post,today){
  const body=post.caption;
  if(post.date>today||Date.parse(today)-Date.parse(post.date)>31*day||
     /cancel|postpon|reschedul|closed|private|sold out|throwback|recap|off.site|near\b|across|outside|gazebo|giving machine|no (?:live )?music|tba\b/i.test(body))return;
  const m=body.match(/^(?:(?:live |patio )?music (?:with|by|featuring)\s+)?([\p{L}\d][\p{L}\d& .’',-]{1,65}?)\s+(?:will be playing|plays?|performs?|live|[|·–—-])\s+(?:on )?([a-z]{3,9}\.? \d\d?(?:st|nd|rd|th)?(?:,? 20\d\d)?|\d\d?\/\d\d?(?:\/20\d\d)?)\s*(?:from|at|[|·–—-])\s*(\d\d?(?::\d\d)?\s*[ap]\.?m\.?)(?:\s*(?:to|[-–—])\s*(\d\d?(?::\d\d)?\s*[ap]\.?m\.?))?[.!]*$/iu);
  if(!m||(!/music|band|live|duo|concert|perform|playing|acoustic|singer|jazz/i.test(body))||
    /\b(?:join|food|sale|special|dinner|wine|lunch|tickets|tonight|tomorrow|today|at|we|our)\b/i.test(m[1]))return;
  const date=eventDate(m[2].replace(".",""),post.date),time=clock(m[3]),endTime=clock(m[4]);
  if(!date||date<today||!time||m[4]&&!endTime||endTime&&endTime<=time)return;
  const artist=m[1].trim();
  return {venueId:venue.id,venueName:venue.name,artist,title:artist,time,endTime,date,posted:post.date,
    evidence:"venue-post",sourceURL:url,sourceLabel:venue.name+" · public announcement",notes:""};
}
function addAnnouncements(report,venue,url,posts,today){
  const pending=[];
  for(const p of posts){
    const row=announcement(venue,url,p,today);
    if(row){
      if(!report.items.some(x=>x.venueId===row.venueId&&x.date===row.date&&x.time===row.time&&x.artist===row.artist))report.items.push(row);
    }else if(Date.parse(today)-Date.parse(p.date)<=7*day&&/music|band\b|concert|playing|acoustic|karaoke|singer|jazz|open mic|\bdj\b|perform/i.test(p.caption))pending.push(p);
  }
  for(const p of pending)report.items.push({venueId:venue.id,venueName:venue.name,title:venue.name+" · music announcement",sourceURL:url,
    sourceLabel:venue.name+" · public posts",notes:"Posted "+p.date+". "+p.caption.slice(0,200)});
  return pending;
}
async function wineryPosts(report,today,get){
  const check=report.checks.find(c=>c.name===winery.name);
  if(!check)return;
  const updates=posts(await get(wineryURL).catch(()=>""),today);
  const pending=addAnnouncements(report,winery,wineryURL,updates,today);
  const direct=report.items.filter(x=>x.venueId===winery.id&&x.time&&!x.notes&&x.evidence);
  const summary=updates.length?"Latest winery update "+updates[0].date+".":"No recent winery posts accessible.";
  if(direct.length){
    check.url=direct[0].sourceURL;
    check.status=pending.length||report.items.some(x=>x.venueId===winery.id&&x.notes)?"review":"ok";
    check.message=direct.length+" dated winery listings verified. "+summary;
  }else{
    check.status="review";check.url=wineryURL;
    check.message="No dated winery calendar found. "+summary+" Also checking the regional calendars and GRL guide.";
  }
}
module.exports={wineryPosts,posts,announcement,addAnnouncements,wineryURL};
