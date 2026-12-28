"use strict";
const ICAL=require('ical.js');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const path=require('node:path');
const fs=require('node:fs/promises');
const hop="https://hopandsting.myshopify.com/pages/food-truck-schedule";
const elks="https://www.elks.org/SharedElksOrg/lodges/files/2483_GrapevineCalendars.pdf";
const plus=(day,days)=>new Date(Date.parse(day+"T12:00Z")+days*86400000).toISOString().slice(0,10);
const central=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago',dateStyle:'short',timeStyle:'short',hourCycle:'h23'});
const local=t=>t.zone===ICAL.Timezone.utcTimezone ? central.format(t.toJSDate()).split(' ') : t.toString().slice(0,16).split("T");
function readEvents(ics,today) {
  const cal=new ICAL.Component(ICAL.parse(ics));
  if (cal.getFirstPropertyValue('x-wr-calname')!=='Public Events' ||
      cal.getFirstPropertyValue('x-wr-timezone')!=='America/Chicago') return null;
  const through=plus(today,42),rows=[],events=cal.getAllSubcomponents('vevent');
  const exceptions=new Map();
  for (const ev of events) if(ev.hasProperty('recurrence-id')){
    const id=ev.getFirstPropertyValue('uid');if(!exceptions.has(id)) exceptions.set(id,[]);
    exceptions.get(id).push(ev);
  }
  for (const ev of events) {
    if(ev.hasProperty('recurrence-id')||!ev.hasProperty('dtstart'))continue;
    const title=ev.getFirstPropertyValue('summary')||'';
    if(!/\b(live music|band|dj|music bingo|open mic|karaoke|concert|bluegrass|jam session)\b/i.test(title))continue;
    const event=new ICAL.Event(ev,{exceptions:exceptions.get(ev.getFirstPropertyValue('uid'))||[]});
    if(event.startDate.isDate||!['UTC','America/Chicago','floating'].includes(event.startDate.zone.tzid))continue;
    const recurring=event.isRecurring(),it=recurring&&event.iterator();
    for(let i=0;i<(recurring?2000:1);i++){
      const stamp=recurring?it.next():event.startDate;
      if(!stamp||local(stamp)[0]>through)break;
      const {item,startDate,endDate}=recurring ? event.getOccurrenceDetails(stamp) : {item:event,startDate:event.startDate,endDate:event.endDate};
      const [date,time]=local(startDate);
      if(date<today||date>through||!time)continue;
      const name=item.summary||title;
      const canceled=item.component.getFirstPropertyValue('status')==='CANCELLED'||/cancel(?:led|ed)/i.test(name);
      const end=endDate&&local(endDate);
      rows.push({date,time,endTime:end&&end[1]!==time?end[1]:"",title:name,
        artist:/^music bingo$/i.test(name)?"Music Bingo":name.replace(/^Live Music\s*:\s*/i,""),
        notes:canceled?"Canceled on the calendar. Check for a schedule change.":recurring?"Repeating calendar entry. Confirm any exceptions.":"",
        venueId:"hop-and-sting",venueName:"Hop & Sting Brewing Co.",sourceURL:hop,sourceLabel:"Hop & Sting public events"});
    }
  }
  return rows;
}
async function get(url,limit){
  const r=await fetch(url,{signal:AbortSignal.timeout(18000),redirect:"error"});
  if(!r.ok||Number(r.headers.get('content-length'))>limit)throw Error("Source unavailable");
  const data=Buffer.from(await r.arrayBuffer());
  if(data.length>limit)throw Error("Large source");
  return data;
}
async function hopEvents(today){
  const html=(await get(hop,2000000)).toString();
  const ids=new Set();
  for(const m of html.matchAll(/<iframe[^>]*?\bsrc="(https:\/\/calendar\.google\.com\/calendar\/embed\?[^"]+)"/gi)){
    for(const src of new URL(m[1].replaceAll("&amp;","&")).searchParams.getAll("src")){
      const id=src.includes('@')?src:Buffer.from(src,'base64').toString();
      if(/^[a-z0-9.]{8,96}@group\.calendar\.google\.com$/i.test(id))ids.add(id);
    }
  }
  for(const id of [...ids].slice(0,4).reverse()){
    const data=await get('https://calendar.google.com/calendar/ical/'+encodeURIComponent(id)+'/public/basic.ics',5000000);
    const rows=readEvents(data.toString(),today);
    if(rows)return rows;
  }
  throw Error('No confirmed public calendar');
}
async function elksEvents(today,dir){
  const file=path.join(dir,'lodge.pdf');
  await fs.writeFile(file,await get(elks,4500000),{mode:0o600});
  const {stdout}=await promisify(execFile)(process.env.GRL_PYTHON||'python3',[path.join(__dirname,'lodge.py'),file,today],{timeout:12000,maxBuffer:120000});
  return JSON.parse(stdout).map(x=>({...x,time:"",endTime:"",venueId:"grapevine-elks",venueName:"Grapevine Elks Lodge #2483",
    sourceURL:elks,sourceLabel:"Lodge calendar",notes:"Confirm the start time and guest access with the lodge."}));
}
async function addCalendars(report,today,dir){
  await Promise.all([[hop,()=>hopEvents(today),/hopandsting/],[elks,()=>elksEvents(today,dir),/elks\.org/]].map(async ([url,read,pattern])=>{
    const check=report.checks.find(c=>pattern.test(c.url)); if(!check)return;
    check.url=url;
    try{
      const items=await read();
      report.items.push(...items);
      check.status=items.length&&!items.some(x=>!x.time)?"ok":"review";
      check.message=items.length?"Read "+items.length+" entries. "+(url===hop?"Check exceptions to recurring events.":"Check times and guest access."):"No current entries could be confirmed. Open the calendar.";
    }catch{check.status="error";check.message="Calendar could not be read. Check the original for changes."}
  }));
  return report;
}
module.exports={readEvents,addCalendars,hopEvents,elksEvents};
