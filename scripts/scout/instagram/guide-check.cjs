"use strict";
const reference = require("./guide-reference.json");
const {createHash} = require("node:crypto");
const clean = s => String(s || "").toLowerCase().replace(/[^a-z0-9+]/g,"");

// A flyer is a comparison source only. A later edit or cancellation in the
// calendar must never be undone because it differs from a printed poster.
function compareGuide(catalog,today) {
  const {guideURL,guideThrough,posterHash,notices=[]}=catalog.edition||{};
  if(today>reference.through||reference.url!==guideURL||reference.through!==guideThrough||
      !reference.hashes.includes(posterHash))return null;
  const differences=[],corrections=[];
  let listings=0,exceptions=0;
  for(const [date,rows] of Object.entries(reference.days)){
    if(date<today)continue;
    for(const [venueId,start,end,...words] of rows){
      const matches=x=>x.date===date&&x.venueId===venueId;
      const events=catalog.shows.filter(e=>matches(e)&&e.status!=="cancelled");
      if(!start.includes(":")){
        exceptions++;
        if(!notices.some(n=>matches(n)&&clean(n.title)===clean(start))||events.length)
          differences.push(date+" "+venueId+" notice");
      }else{
        listings++;
        // Preserve the printed times. Count an editorial correction only when the
        // named act, date, performance interval and evidence all still match.
        const fix=reference.corrections?.find(x=>matches(x)&&x.printed===start);
        // A newer, sourced set time can supersede a printed party or doors
        // time. Match a single act and preserve warnings for other changes.
        const resolved=events.filter(e=>["venue","performance","booking","tickets"].includes(e.timeBasis)&&
          e.sources?.some(s=>/^https:\/\//.test(s.url)&&s.url!==guideURL)&&words.length&&
          words.every(w=>clean([e.title,e.artist,e.cover,e.summary].join(" ")).includes(clean(w))));
        const slots=events.filter(e=>e.time===start||e.time===fix?.time||resolved.includes(e));
        const entry=slots[0];
        const copy=entry&&clean([entry.title,entry.cover,entry.summary].join(" "));
        const key=date+" "+venueId+" "+start;
        if(slots.length!==1||!words.every(w=>copy.includes(clean(w))))differences.push(key);
        else if(resolved.length===1&&(entry.time!==start||end&&entry.endTime!==end))corrections.push(key+" → "+entry.time+(entry.endTime?"–"+entry.endTime:""));
        else if(fix){
          if(entry.time===fix.time&&(entry.endTime||"")===fix.endTime&&entry.sources?.some(s=>s.url===fix.source))
            corrections.push(key+" → "+fix.time);
          else differences.push(key+" → "+fix.time);
        }else if(end&&entry.endTime!==end)differences.push(key);
      }
    }
  }
  return {differences,listings,exceptions,corrections};
}

// Instagram serves separate resolutions of the same artwork. Accept only
// exact reviewed bytes tied to this post. Unknown images still need OCR.
function knownPoster(edition,url,bytes){
  if(!edition?.posterHash||edition.guideURL!==url)return false;
  const hash=createHash("sha256").update(bytes).digest("hex");
  return hash===edition.posterHash || (reference.url===url&&reference.through===edition.guideThrough&&
    reference.hashes.includes(edition.posterHash)&&reference.hashes.includes(hash));
}

async function recheckGuide(edition,today,read){
  const url=edition?.guideURL;
  if(!edition?.posterHash||!(edition.guideThrough>=today)||!/^https:\/\/www\.instagram\.com\/p\/[\w-]{5,20}\/$/.test(url))return null;
  const result={name:"instagram-guide-"+url.split("/")[4],url,status:"review"};
  try {
    const bytes=await read(url);
    if(knownPoster(edition,url,bytes))return {...result,status:"ok",posterVerified:true,message:"Current GRL guide verified from its original post."};
    return {...result,message:"Current guide image differs from the saved copy. Check the original post."};
  }catch{
    return {...result,message:"Current guide not in the sample and the original image could not be checked."};
  }
}
// Record the secondary source and its actual date range. Do not manufacture
// a new show from the printed guide or override a later correction.
function venueCoverage(report,catalog,today,guide){
  for(const id of ["cross-timbers","napolis"]){
    const venue=catalog.venues.find(v=>v.id===id);
    const check=report.checks.find(c=>c.name===venue?.name);
    if(!check||report.items.some(x=>x.venueId===id&&(x.notes||x.action)))continue;
    const explicit=report.items.filter(x=>x.venueId===id&&x.time&&x.date>=today&&
      ["grl-explicit","grl-exact-poster"].includes(x.evidence));
    if(explicit.length&&check.status!=="ok"){
      check.message=explicit.length+" timed GRL listings found. "+check.message;
      check.url=explicit[0].sourceURL;
      continue;
    }
    if(!guide||guide.differences.length||!report.checks.some(c=>c.url===reference.url&&c.posterVerified&&c.status==="ok"))continue;
    const slots=Object.entries(reference.days).flatMap(([date,entries])=>date<today?[]:entries.filter(
      ([v,time])=>v===id&&time.includes(":")).map(([,time])=>date+" "+time));
    if(!slots.length||check.status==="ok")continue;
    const source=check.message;
    check.status="ok";
    check.url=reference.url;
    check.message="GRL flyer verified through "+reference.through+". "+slots.length+" matched: "+slots.join(", ")+". "+source;
  }
}
module.exports={compareGuide,knownPoster,recheckGuide,venueCoverage};
