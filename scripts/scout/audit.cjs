"use strict";
// Read back the published calendar rather than assuming an import receipt means
// every item was usable. Never print raw source text, private notes or contacts.
const {SOURCE_REGISTRY}=require("./venues/index.cjs");
const {update}=require("./refresh.cjs");
const {centralDay}=require("./collect.cjs");
const fs=require("node:fs");
const key=x=>[x.venueId,x.date,x.time].join("|");
const normalize=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
function audit(report,catalog,today){
  const upcoming=catalog.shows.filter(x=>x.date>=today&&x.status!=="cancelled");
  const stored=new Map(catalog.shows.map(e=>[key(e),e]));
  const decisions=[];
  const next=update(catalog,report,today,decisions);
  const act=x=>normalize((x.artist||"").replace(/^dj\s+/i,"").replace(/\s+jr\.?$/i,"")).replace(/band$/,"");
  const resolved=x=>!x.action&&!x.notes&&decisions.some(d=>d.kind!=="editor"&&d.venueId===x.venueId&&d.date===x.date&&
    d.other.includes(x.time+(x.endTime?"–"+x.endTime:""))&&upcoming.some(s=>s.id===d.id&&s.time===d.time&&
      (s.endTime||"")===d.endTime&&act(x)&&act(s)===act(x)));
  const endDifferences=new Set();
  const cancelledSlots=new Set();
  for(const x of report.items){
    if(!x.venueId||!x.time||x.date<today||resolved(x))continue;
    const match=stored.get(key(x));
    if(!match)continue;
    if(match.status==="cancelled"){
      if(!/cancel|postpon/i.test([x.notes,x.action,x.title].join(" ")))cancelledSlots.add(key(x));
      continue;
    }
    if(!x.endTime||x.endTime===match.endTime)continue;
    // Some calendars express midnight as the last minute of the night.
    if([x.endTime,match.endTime].sort().join("-")==="00:00-23:59")continue;
    endDifferences.add(key(x));
  }
  const byTime=new Set(),repeated=[];
  for(const e of upcoming){
    if(byTime.has(key(e)))repeated.push(key(e));
    byTime.add(key(e));
  }
  // The time slot stays the same after a cancellation. Verify the status
  // and end time too, so an unapplied correction cannot pass this check.
  const current=new Map(catalog.shows.map(s=>[s.id,s]));
  const residual=next?.shows.filter(s=>{
    const before=current.get(s.id);
    return !before||key(before)!==key(s)||before.status!==s.status||before.endTime!==s.endTime;
  })||[];
  const rows=SOURCE_REGISTRY.map(v=>{
    const check=report.checks.find(x=>x.name===v.name);
    const shows=upcoming.filter(x=>x.venueId===v.id);
    const unresolved=new Set(report.items.filter(x=>x.venueId===v.id&&x.date>=today&&
      !stored.has(key(x))&&!resolved(x)&&!shows.some(s=>s.date===x.date&&normalize(s.artist)===normalize(x.artist)&&!x.time))
      .map(x=>[x.date,x.time,normalize(x.artist||x.title)].join("|")));
    const endGaps=[...endDifferences].filter(k=>k.startsWith(v.id+"|")).length;
    return {name:v.name,endGaps,source:check?.status||"missing",published:shows.length,
      last:shows.map(x=>x.date).sort().pop()||"—",gaps:unresolved.size};
  });
  const flyer=require("./instagram/guide-check.cjs").compareGuide(catalog,today);
  return {rows,repeated,upcoming:upcoming.length,residual,endDifferences,flyer,cancelledSlots};
}
async function verify(file){
  const data=JSON.parse(fs.readFileSync(file,"utf8"));
  const today=centralDay();
  let a;
  for(let n=0;n<3;n++){
    try{
      const response=await fetch("https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/public/catalog.json",
        {redirect:"error",cache:"no-store",signal:AbortSignal.timeout(15000)});
      if(response.ok)a=audit(data,await response.json(),today);
      if(a&&!a.residual.length)break;
    }catch{}
    await new Promise(r=>setTimeout(r,2000));
  }
  if(!a||!a.upcoming)throw Error("No upcoming catalog");
  console.log("Public calendar read back: "+a.upcoming+" upcoming, "+a.repeated.length+" overlapping slots, "+a.residual.length+" pending schedule changes.");
  for(const event of a.residual){
    const venue=SOURCE_REGISTRY.find(v=>v.id===event.venueId)?.name||"Venue";
    console.error(venue+" on "+event.date+" at "+event.time+" — "+(event.status==="cancelled"?"cancellation missing":"listing missing or time differs")+".");
  }
  const summary=["","## Published calendar coverage","", "Venue | Scan | Upcoming | Last date | Unmatched readings | End times to check","---|---|---:|---|---:|---:"];
  for(const r of a.rows){
    summary.push([r.name,r.source,r.published,r.last,r.gaps,r.endGaps].join(" | "));
    if(r.gaps||r.source!=="ok")
      console.warn("::warning::"+r.name+" — "+r.source+", "+r.published+" upcoming, "+r.gaps+" unmatched readings.");
    else if(!r.published)console.log(r.name+" — calendar checked, no upcoming dates listed.");

  }
  // Flag source disagreements separately from delivery failures. A new
  // listing from a venue must never override a cancellation by the editor.
  for(const [slots,reason] of [[a.endDifferences,"End time missing or different"],[a.cancelledSlots,"Source still lists a cancelled show"]]){
    for(const slot of slots){
      const [id,date,time]=slot.split("|");
      const venue=SOURCE_REGISTRY.find(v=>v.id===id);
      if(venue&&/^\d{4}-\d\d-\d\d$/.test(date)&&/^\d\d:\d\d$/.test(time))
        console.warn("::warning::"+venue.name+" "+date+" "+time+" — "+reason+".");
    }
  }
  if(a.flyer){
    summary.push("",a.flyer.listings+" listings and "+a.flyer.exceptions+" notices checked against the printed GRL guide. Differences: "+a.flyer.differences.length+".");
    for(const d of a.flyer.corrections)summary.push("Confirmed time correction: "+d);
    for(const d of a.flyer.differences)console.warn("::warning::Check schedule change against GRL guide: "+d);
  }
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary.join("\n")+"\n");
  if(a.residual.length||a.repeated.length||a.rows.some(r=>r.source==="missing"))throw Error("Coverage does not reconcile");
}
module.exports={audit};
if(require.main===module)verify(process.argv[2]).catch(()=>{console.error("Calendar verification failed. Check scan and publication receipts.");process.exitCode=1;});
