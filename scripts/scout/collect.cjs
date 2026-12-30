"use strict";
// The reader runs in a separate process without a publishing or inbox key.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const {createHash} = require("node:crypto");
const {addCalendars}=require("./public-events.cjs");
const {addReview,reconcile}=require("./review.cjs");
const {enrich}=require("./supplement.cjs");
const site="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site";
const profile="https://www.instagram.com/grapevinerockslive/";

function centralDay(date=new Date()){
  const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
  const p=Object.fromEntries(parts.map(i=>[i.type,i.value]));
  return [p.year,p.month,p.day].join("-");
}

// Optional human transcription is tied to the exact image bytes and post.
// A replaced image, any other post, or a failed fetch must use the normal path.
function proofread(result, directory, proof, catalog) {
  if(!proof || !/^[a-zA-Z0-9_-]{5,20}$/.test(proof.code) || !Array.isArray(proof.rows)) return false;
  const belongs=url=>url?.includes("instagram.com/p/"+proof.code+"/");
  const check=result.checks.find(c=>belongs(c.url));
  if (!check || !fs.readdirSync(directory).some(file=>{
    if (!file.includes(proof.code)||!/\.(jpg|png|jpeg|webp)$/i.test(file))return false;
    const sha=createHash("sha256").update(fs.readFileSync(path.join(directory,file))).digest("hex");
    return sha===proof.sha256;
  })) return false;
  result.items=result.items.filter(s=>!belongs(s.sourceURL));
  for(const s of proof.rows) result.items.push({...s,venueName:catalog.venues.find(v=>v.id===s.venueId)?.name||"",
    title:s.artist,evidence:"grl-exact-poster",sourceLabel:"GRL Instagram",sourceURL:check.url,notes:""});
  check.status="ok";
  check.message="Matched the original image to a checked transcription of "+proof.rows.length+" listings.";
  return true;
}

function combine(reports, catalog, today) {
  const items=[], checks=[];
  for(const result of reports) {
    for(const check of result.checks){
      const name = check.name.startsWith("instagram-guide-")?"GRL guide on Instagram":
        check.name==="instagram-public-profile"?"GRL Instagram":
        check.name==="instagram-caption-fallback"?"Instagram captions":check.name;
      checks.push({...check,name});
    }
    for(const item of result.items) {
      if (item.date && item.date<today) continue;
      if (!item.sourceURL?.startsWith("https://")) {
        checks.push({name:item.venueName||"Source link",url:"",status:"review",message:"A listing lacked a secure source link. Check the calendar."});
        continue;
      }
      // Program labels on karaoke and trivia nights can be the whole title.
      if (!item.artist && item.venueId && item.title && /\b(karaoke|music trivia|music bingo|DJ night)\b/i.test(item.title))
        item.artist=item.title;
      items.push(item);
    }
  }
  for(const venue of catalog.venues) {
    if(!require("./venues/index.cjs").SOURCE_REGISTRY.some(s=>s.id===venue.id)) checks.push({
      name:venue.name,url:venue.url,status:"review",message:"New venue. Check the calendar until a feed is connected."
    });
  }
  return {items,checks};
}

async function run(out){
  if(!out) throw Error("Supply an output path outside the repository.");
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"grl-import-"));
  try{
    const readAt=Date.now(), today=centralDay();
    const res=await fetch(site+"/public/catalog.json",{redirect:"error",signal:AbortSignal.timeout(18000)});
    if(!res.ok)throw Error("Catalog unavailable");
    const catalog=await res.json();
    if(!catalog.venues?.length || !catalog.shows)throw Error("Missing catalog data");
    const options={catalog,today,cacheDir:path.join(dir,"instagram")};
    fs.mkdirSync(options.cacheDir,{recursive:true});
    const [social,networks,venues]=await Promise.allSettled([
      require("./instagram/index.cjs").collect(options),
      process.env.GRL_SEPARATE_FEED ? {} : require("./social.cjs").networks(),
      require("./venues/index.cjs").collect({...options,cacheDir:path.join(dir,"venues")}).then(r=>enrich(r,today,catalog.shows))
    ]);
    const feed=social.value||{items:[],checks:[{name:"GRL Instagram",status:"error",url:profile,message:"Instagram did not return listings. Open the latest guide."}]};
    const places=venues.value||{items:[],checks:catalog.venues.map(v=>({name:v.name,url:v.url,status:"error",message:"Calendar check failed. Check the venue directly."}))};
    if(process.env.GRL_POSTER_PROOF) proofread(feed,options.cacheDir,JSON.parse(process.env.GRL_POSTER_PROOF),catalog);
    await addCalendars(places,today,dir,catalog.shows);
    await require("./coverage.cjs").extend(places,catalog,today);
    const data=combine([places,feed],catalog,today);
    data.readAt=readAt;
    data.publicCodes=feed.publicCodes||[];
    if(!process.env.GRL_SEPARATE_FEED)data.dispatch=require("./social.cjs").format(feed.posts||[],networks.value||{},feed.connected);
    if(places.napoliRead)data.napoliRead=places.napoliRead;
    if(places.napoliNeedsPosts)data.napoliNeedsPosts=true;
    addReview(data,catalog,today,process.env.GRL_REVIEW_NOTES);
    data.items=reconcile(data.items);
    const guide=require("./instagram/guide-check.cjs").compareGuide(catalog,today);
    require("./instagram/guide-check.cjs").venueCoverage(data,catalog,today,guide);
    if(guide) data.checks.push({
      name:"Published guide comparison",url:catalog.edition.guideURL,
      status:guide.differences.length?"review":"ok",
      message:guide.differences.length
        ? "Calendar differs from the printed guide. Check for subsequent changes: "+guide.differences.slice(0,6).join(", ")
        : guide.listings+" listings and "+guide.exceptions+" notices checked against the guide."+
          (guide.corrections.length?" Confirmed time corrections: "+guide.corrections.join(", "):"")
    });
    fs.writeFileSync(out,JSON.stringify(data),{mode:0o600});
    console.log("Checks completed: %d. Findings: %d. Source alerts: %d.",data.checks.length,data.items.length,data.checks.filter(c=>c.status!=="ok").length);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
}
module.exports={centralDay,proofread,combine};
if(require.main===module)run(process.argv[2]).catch(()=>{console.error("Collection failed. No inbox changes sent.");process.exitCode=1;});
