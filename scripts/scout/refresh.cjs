"use strict";
// Only publish dated, timed first-party events. The private inbox and the
// public guide are separate. Never copy notes, contacts or submissions.
const fs=require("node:fs");
const site="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site";
const hosts={
  tolberts:"tolbertsrestaurant.com",willhoites:"willhoites.com",chill:"chilldfw.com",
  "hotel-vin-lobby":"hotelvin.com","third-rail":"harvesthall.com","chez-fabien":"chezfabienbistro.com",
  "randjs-bar-and-grill":"randjsbargrill.com","hop-and-sting":"hopandsting.myshopify.com",
  piaf:"piafkitchen.com","rock-and-brews":"rockandbrews.com","glass-cactus":"glasscactus.gaylordtexan.com",
  "ajs-on-main":"ajsonmaintx.com",napolis:"napolisgrapevine.com","grape-vine-springs":"grapevinespringswinery.com",
  "palace-theatre":"grapevinetexasusa.com"
};
const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const clean=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
function update(catalog,report,today){
  const rows=[],slots=new Map();
  const validText=s=>typeof s==="string"&&s.trim()&&s.length<=140&&!/[<>\x00-\x1f]|https?:/i.test(s);
  for(const x of report.items){
    const {date,time,venueId,artist,title,sourceURL,endTime=""}=x;
    if(!hosts[venueId]||!catalog.venues.some(v=>v.id===venueId)||!clock.test(time)||endTime&&!clock.test(endTime))continue;
    if(!/^20\d\d-\d\d-\d\d$/.test(date)||date<today||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||Date.parse(date)-Date.parse(today)>120*86400000)continue;
    const id="grl-"+venueId+"-"+date+"-"+time.replace(":","");
    const conflict=report.items.some(y=>y!==x&&y.date===date&&y.venueId===venueId&&
      ((y.time===time&&y.artist&&clean(y.artist)!==clean(artist))||
       (y.time===time&&y.endTime&&endTime&&y.endTime!==endTime)||
       (clean(y.artist)===clean(artist)&&/cancel|postpon|reschedul/i.test(y.title+" "+y.notes))));
    if(conflict||!validText(artist)||!validText(title)||x.action||/cancel|closed|postpon|reschedul|private (party|event)|\btba\b|no live music/i.test(title+" "+artist+" "+(x.notes||"")))continue;
    if(x.notes&&!(venueId==="hop-and-sting"&&x.notes==="Repeating calendar entry. Confirm any exceptions."))continue;
    let url;try{url=new URL(sourceURL)}catch{continue}
    if(url.protocol!=="https:"||url.username||url.password||url.port||url.hostname.replace(/^www\./,"")!==hosts[venueId])continue;
    if(catalog.shows.some(s=>s.id===id||s.date===date&&s.venueId===venueId&&
      (s.time===time||clean(s.artist)===clean(artist)||clean(s.title)===clean(title))))continue;
    if(slots.has(id))continue;
    const genres=/karaoke/i.test(title)?"Karaoke":/bingo/i.test(title)?"Music bingo":/trivia/i.test(title)?"Music trivia":/\bdj\b/i.test(artist)?"DJ":"Live music";
    slots.set(id,true);
    rows.push({id,venueId,date,title,artist,time,endTime,genres,cover:"Not listed",summary:"",
      sources:[{label:"Official calendar",url:url.href}],sourceStatus:"Venue calendar",verifiedAt:today});
  }
  if(!rows.length)return null;
  rows.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const edition={...catalog.edition};
  if(rows.at(-1).date>edition.endDate){
    edition.endDate=rows.at(-1).date;
    if(edition.startDate<today)edition.startDate=today;
    const fmt=d=>new Date(d+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
    edition.label=fmt(edition.startDate)+" – "+fmt(edition.endDate);
    edition.sourceCheckedDate=today;
  }
  return {...catalog,edition,shows:[...catalog.shows,...rows]};
}
module.exports={update};
async function run(){
  const report=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
  const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago"}).format(new Date());
  let token;
  async function api(path,method="GET",body){
    const headers={"Content-Type":"application/json"};
    if(token)headers.Authorization="Bearer "+token;
    const res=await fetch(site+path,{method,body:body&&JSON.stringify(body),headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(18000)});
    if(!res.ok)throw Error("Catalog request failed: "+res.status);
    return res.json();
  }
  const current=await api("/public/catalog.json");
  const next=update(current,report,today);
  if(!next){console.log("Public calendar is current for matching first-party listings.");return}
  if(!process.env.GRL_PUBLISH_ACCOUNT)throw Error("Publication credentials needed");
  token=(await api("/owner/login","POST",JSON.parse(process.env.GRL_PUBLISH_ACCOUNT))).token;
  try{
    const owner=await api("/owner/catalog");
    if(owner.revision!==current.revision||JSON.stringify(owner.catalog)!==JSON.stringify(current))throw Error("Newer revision. Retry on next check.");
    const saved=await api("/owner/catalog","PUT",{revision:owner.revision,catalog:next});
    if(saved.revision!==current.revision+1)throw Error("Check publication");
    console.log("Published "+(next.shows.length-current.shows.length)+" new venue listings at revision "+saved.revision);
  }finally{await api("/owner/logout","POST")}
}
if(require.main===module)run().catch(()=>{console.error("Public calendar refresh failed. Retry on next run.");process.exitCode=1});
