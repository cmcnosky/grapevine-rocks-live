"use strict";
// Publish timed listings from matched calendars, ticket pages and account posts. The private inbox and the
// public guide are separate. Never copy notes, contacts or submissions.
const fs=require("node:fs");
const site="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site";
function update(catalog,report,today){
const hosts={
  tolberts:"tolbertsrestaurant.com",willhoites:"willhoites.com",chill:"chilldfw.com",
  "hotel-vin-lobby":"hotelvin.com","third-rail":"harvesthall.com","chez-fabien":"chezfabienbistro.com",
  "randjs-bar-and-grill":"randjsbargrill.com","hop-and-sting":"hopandsting.myshopify.com",
  piaf:"piafkitchen.com","rock-and-brews":"rockandbrews.com","glass-cactus":"glasscactus.gaylordtexan.com",
  "ajs-on-main":"ajsonmaintx.com",napolis:"napolisgrapevine.com","cross-timbers":"crosstimberswinery.com","grape-vine-springs":"grapevinespringswinery.com",
  "palace-theatre":"grapevinetexasusa.com","bohemian-bull":"bohemianbull.com",
  "grapevine-elks":"elks.org","airport-cities-vfw":"vfw10454.net"
};
const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const clean=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const rows=[],slots=new Map();
  const validText=s=>typeof s==="string"&&s.trim()&&s.length<=140&&!/[<>\x00-\x1f]|https?:/i.test(s);
  const changes=new Map();
  const verified=(x)=>{
    if(!Object.hasOwn(hosts,x.venueId)||typeof x.sourceURL!=="string"||x.sourceURL.length>600)return false;
    try{
      const u=new URL(x.sourceURL);
      if(u.protocol!=="https:"||u.username||u.password||u.port)return false;
      const domain=u.hostname.replace(/^www\./,"");
      if(x.evidence==="venue-address-date"&&domain==="happeningnext.com"&&
         ["ajs-on-main","napolis","cross-timbers","rock-and-brews","airport-cities-vfw","willhoites","third-rail","tolberts","grape-vine-springs","glass-cactus"].includes(x.venueId))
        return /^\/event\/[\w-]+$/.test(u.pathname);
      if(x.venueId==="willhoites"&&x.evidence==="venue-address-date"&&u.href==="https://stayhappening.com/e/strangle-love-live-at-willhoites-E2IT083J1YA")return true;
      if(x.venueId==="napolis"&&x.evidence==="napolis-calendar"&&domain==="suumer.com"&&u.hostname===domain)
        return !u.search&&!u.hash&&/^\/e\/[a-z0-9_-]+$/.test(u.pathname)&&u.pathname.endsWith("-"+x.date);
      if(x.evidence==="venue-post"){
        const feed=x.venueId==="cross-timbers"?"https://www.evepla.com/US/Grapevine/151903308168638/Cross-Timbers-Winery":
          x.venueId==="napolis"?"https://www.restaurants10.com/US/Grapevine/117200317567/Napoli%27s-Italian-Kitchen-%26-Market":"";
        return u.href===feed && /^20\d\d-\d\d-\d\d$/.test(x.posted)&&x.posted<=today&&
          Date.parse(today)-Date.parse(x.posted)<=31*86400000&&Date.parse(x.date)-Date.parse(x.posted)<=60*86400000;
      }
      if(domain==="instagram.com")return ["grl-explicit","grl-exact-poster"].includes(x.evidence)&&/^\/(p|reel)\/[\w-]{5,20}\/$/.test(u.pathname);
      if(x.venueId==="airport-cities-vfw"&&domain==="learnwithsonora.com")
        return u.pathname==="/jams/fort-worth-tx/open-jams"&&x.title==="Monday Night Open Jam"&&x.time==="20:30"&&new Date(x.date+"T12:00Z").getUTCDay()===1;
      if(x.venueId==="palace-theatre"&&domain==="tickets.grapevineticketline.com")return /^\/(event|tickets)\/[\w-]+$/.test(u.pathname);
      if(x.venueId==="glass-cactus"&&domain==="grapevinetexasusa.com")return /^\/event\/[^/]*glass-cactus[^/]*\/\d+\/$/.test(u.pathname);
      if(x.venueId==="cross-timbers")return domain===hosts[x.venueId]&&x.evidence==="winery-address";
      return domain===hosts[x.venueId];
    }catch{return false}
  };
  // A rescheduled event keeps its original link and calendar UID. Ambiguous
  // repeats, edited entries and reports without an exact source stay untouched.
  for(const x of report.items){
    if(x.evidence==="venue-post"||!verified(x)||!validText(x.artist)||!validText(x.title)||!clock.test(x.time)||x.date<today)continue;
    const officialCancel=/^Canceled on the (venue )?calendar\./i.test(x.notes||"");
    if(!officialCancel&&x.notes&&x.notes!=="Repeating calendar entry. Confirm any exceptions.")continue;
    if(!officialCancel&&/cancel|postpon|reschedul|private event|closed/i.test(x.title))continue;
    if(x.endTime&&!clock.test(x.endTime))continue;
    const matches=catalog.shows.filter(s=>s.date===x.date&&s.venueId===x.venueId&&
      clean(s.artist)===clean(x.artist)&&clean(s.title)===clean(x.title));
    if(matches.length!==1)continue;
    const s=matches[0];
    if((x.venueId==="palace-theatre"&&s.time!==x.time)||!s.id.startsWith("grl-")||!["Venue calendar","Published schedule"].includes(s.sourceStatus)||
       s.status&&s.status!=="scheduled"||!s.sources?.some(a=>a.url===x.sourceURL))continue;
    const alternatives=report.items.filter(y=>y!==x&&y.date===x.date&&y.venueId===x.venueId&&
      (clean(y.artist)===clean(x.artist)||y.time===x.time));
    if(alternatives.some(y=>y.time!==x.time||clean(y.artist)!==clean(x.artist)||
       (y.endTime&&x.endTime&&y.endTime!==x.endTime)||officialCancel!==/^Canceled on the (venue )?calendar\./i.test(y.notes||"")))continue;
    if(officialCancel){
      if(x.time===s.time)changes.set(s.id,{...s,status:"cancelled",verifiedAt:today});
    }else if(s.time!==x.time||x.endTime&&x.endTime!==s.endTime){
      if(!catalog.shows.some(a=>a.id!==s.id&&a.date===s.date&&a.venueId===s.venueId&&a.time===x.time))
        changes.set(s.id,{...s,time:x.time,endTime:x.endTime||"",verifiedAt:today});
    }
  }
  for(const x of report.items){
    if(!verified(x))continue;
    const {date,time,venueId,artist,title,sourceURL,endTime=""}=x;
    if(catalog.edition?.notices?.some(n=>n.date===date&&n.venueId===venueId&&["No live music","Closed"].includes(n.title)))continue;
    if(!hosts[venueId]||!catalog.venues.some(v=>v.id===venueId)||!clock.test(time)||endTime&&!clock.test(endTime))continue;
    if(!/^20\d\d-\d\d-\d\d$/.test(date)||date<today||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||Date.parse(date)-Date.parse(today)>120*86400000)continue;
    const id="grl-"+venueId+"-"+date+"-"+time.replace(":","");
    const conflict=report.items.some(y=>y!==x&&y.date===date&&y.venueId===venueId&&
      ((y.time===time&&y.artist&&clean(y.artist)!==clean(artist))||
       (y.time===time&&y.endTime&&endTime&&y.endTime!==endTime)||
       (clean(y.artist)===clean(artist)&&/cancel|postpon|reschedul/i.test(y.title+" "+y.notes))));
    if(conflict||!validText(artist)||!validText(title)||x.action||/cancel|closed|postpon|reschedul|private (party|event)|\btba\b|no live music/i.test(title+" "+artist+" "+(x.notes||"")))continue;
    if(x.notes&&!(venueId==="hop-and-sting"&&x.notes==="Repeating calendar entry. Confirm any exceptions."))continue;
    const url=new URL(sourceURL);
    const isSocial=url.hostname==="www.instagram.com"||x.evidence==="venue-post",isRegional=url.hostname==="suumer.com"||url.hostname==="happeningnext.com"||url.hostname==="stayhappening.com"||url.hostname==="www.learnwithsonora.com";
    const boxOffice=url.hostname==="tickets.grapevineticketline.com";
    const sourceLabel=x.evidence==="venue-post"?(venueId==="napolis"?"Napoli’s · restaurant announcement":"Cross Timbers · winery announcement"):isSocial?"Grapevine Rocks Live":boxOffice?"Palace Theatre box office":isRegional?
      (url.hostname==="suumer.com"?"Suumer · Napoli’s calendar":url.hostname==="happeningnext.com"?"HappeningNext · Grapevine":url.hostname==="stayhappening.com"?"StayHappening · Grapevine":"Sonora open jam calendar"):url.hostname==="www.grapevinetexasusa.com"?"Visit Grapevine":"Official calendar";
    const sources=[{label:sourceLabel,url:url.href}];
    if(x.venueId==="grapevine-elks"&&/^https:\/\/www\.elks\.org\/lodges\/(?:home|lodgefacilities)\.cfm\?LodgeNumber=2483$/.test(x.supportURL))sources.push({label:"Lodge hours",url:x.supportURL});
    if(x.venueId==="grapevine-elks"&&x.supportURL==="https://www.eventbrite.com/e/grapevine-elks-new-years-eve-party-tickets-2006848725561")sources.push({label:"Performance schedule",url:x.supportURL});
    if(x.venueId==="willhoites"&&/^https:\/\/(?:www\.instagram\.com\/(?:p|reel)\/[\w-]+\/|happeningnext\.com\/event\/[\w-]+)$/.test(x.supportURL))sources.push({label:"Performance time",url:x.supportURL});
    if(catalog.shows.some(s=>s.id===id||s.date===date&&s.venueId===venueId&&
      (s.time===time||!boxOffice&&(clean(s.artist)===clean(artist)||clean(s.title)===clean(title)))))continue;
    if(slots.has(id))continue;
    const genres=/karaoke/i.test(title)?"Karaoke":/bingo/i.test(title)?"Music bingo":/trivia/i.test(title)?"Music trivia":/\bdj\b/i.test(artist)?"DJ":"Live music";
    slots.set(id,true);
    rows.push({id,venueId,date,title,artist,time,endTime,genres,cover:"Not listed",summary:venueId==="grapevine-elks"?"Check with the lodge for guest access and reservations.":venueId==="airport-cities-vfw"?"Check with the post for guest access and schedule changes.":"",
      sources,sourceStatus:isRegional||isSocial?"Published schedule":"Venue calendar",verifiedAt:today});
  }
  if(!rows.length&&!changes.size)return null;
  rows.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const edition={...catalog.edition};
  if(rows.length&&rows.at(-1).date>edition.endDate){
    edition.endDate=rows.at(-1).date;
    if(edition.startDate<today)edition.startDate=today;
    const fmt=d=>new Date(d+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
    edition.label=fmt(edition.startDate)+" – "+fmt(edition.endDate);
    edition.sourceCheckedDate=today;
  }
  return {...catalog,edition,shows:[...catalog.shows.map(x=>changes.get(x.id)||x),...rows]};
}
module.exports={update};
async function run(){
  const key=process.env.GRL_SCHEDULE_KEY?.trim();
  if(!/^[a-f0-9]{64}$/.test(key))throw Error("Schedule credential missing");
  const {items,dispatch}=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
  let socialError=false;
  if(dispatch)try{await require("./social.cjs").publish(dispatch,key)}catch{socialError=true;console.error("Social feed update failed. The calendar will still run.");}
  if(!Array.isArray(items)||!items.length)throw Error("No readings");
  for(let n=0;n<3;n++){
    const res=await fetch(site+"/imports/schedule",{method:"POST",redirect:"error",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},
      body:JSON.stringify({items}),signal:AbortSignal.timeout(20000)}).catch(()=>null);
    if(res?.ok){
      const {added,updated,revision}=await res.json();
      if(![added,updated,revision].every(Number.isSafeInteger))throw Error("No receipt");
      const msg="Public guide revision "+revision+" · "+added+" added · "+updated+" updated.";
      console.log(msg);if(socialError)process.exitCode=1;
      if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,"\n"+msg+"\n");
      return;
    }
    if(res&&res.status<500&&![409,429].includes(res.status))break;
    if(n<2)await new Promise(resolve=>setTimeout(resolve,2200*(n+1)));
  }
  throw Error("No public receipt");
}
if(require.main===module)run().catch(()=>{console.error("No confirmed schedule receipt. Check service and publisher access.");process.exitCode=1;});
