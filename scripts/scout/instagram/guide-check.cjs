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
  const differences=[];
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
        const slots=events.filter(e=>e.time===start);
        const entry=slots[0];
        const copy=entry&&clean([entry.title,entry.cover,entry.summary].join(" "));
        if(slots.length!==1||(end&&entry.endTime!==end)||!words.every(w=>copy.includes(clean(w))))
          differences.push(date+" "+venueId+" "+start);
      }
    }
  }
  return {differences,listings,exceptions};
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
    if(knownPoster(edition,url,bytes))return {...result,status:"ok",message:"Current GRL guide verified from its original post."};
    return {...result,message:"Current guide image differs from the saved copy. Check the original post."};
  }catch{
    return {...result,message:"Current guide not in the sample and the original image could not be checked."};
  }
}
module.exports={compareGuide,knownPoster,recheckGuide};
