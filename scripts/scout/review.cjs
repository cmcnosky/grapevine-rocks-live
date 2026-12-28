"use strict";
// Preserve corroboration gathered from posters, social posts and local calendars.
// Context from a prior read is always marked for review and expires with its date.
function addReview(report,catalog,today,notes){
  if(!notes)return;
  const {checked,entries}=JSON.parse(notes);
  if(!/^\d{4}-\d\d-\d\d$/.test(checked)||checked>today||!Array.isArray(entries)) throw Error('Invalid source notes');
  for(const row of entries){
    const v=catalog.venues.find(v=>v.id===row.venueId);
    if(!v||!/^\d{4}-\d\d-\d\d$/.test(row.date)||row.date<today||!row.title||!row.sources?.length)continue;
    // Current, complete, direct evidence supersedes old research notes.
    if(report.items.some(x=>x.venueId===v.id&&x.date===row.date&&x.time&&x.time===row.time&&!x.notes))continue;
    const note="Source checked "+checked+". "+row.note;
    const match=report.items.find(x=>x.venueId===v.id && x.date===row.date && x.artist?.toLowerCase()===row.artist.toLowerCase() && (!x.time||x.time===row.time));
    if(match && !match.time && row.time){
      match.time=row.time;match.notes=note;
    }
    for(const [label,url] of row.sources){
      if(!/^https:\/\//.test(url))continue;
      report.items.push({venueId:v.id,venueName:v.name,title:row.title,artist:row.artist,
        date:row.date,time:row.time,endTime:row.endTime||"",sourceLabel:label,sourceURL:url,notes:note});
    }
  }
}
module.exports={addReview};

// When a calendar shows both an unnamed party and its named act in the same
// slot, only combine them if a second source explicitly ties the two together.
function reconcile(items){
  const key=t=>t.toLowerCase().replace(/[^a-z0-9]/g,'');
  return items.filter(item=>{
    if(item.artist || !item.time || !item.venueId || !item.date || item.action || /cancel|postpon/i.test(item.title+" "+item.notes))return true;
    const source=items.find(other=>other.artist && other.date===item.date && other.venueId===item.venueId && other.time===item.time && key(other.title)===key(item.title));
    if(!source)return true;
    const act=items.find(other=>other.artist===source.artist && other.date===item.date && other.venueId===item.venueId && other.time===item.time && other.sourceURL===item.sourceURL);
    if(!act)return true;
    act.title=item.title;
    act.notes=source.notes;
    return false;
  });
}
module.exports.reconcile=reconcile;
