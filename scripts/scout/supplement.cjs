"use strict";
const {execFileSync} = require("node:child_process");
const willURL = "https://www.willhoites.com/entertainment-calendar/";
const chillURL = "https://chilldfw.com/google-business";
const iso = d => d.toISOString().slice(0,10);
const monthNames = "January February March April May June July August September October November December".split(" ");

function readBands(text, url, today) {
  const heading = text.toUpperCase();
  const month = monthNames.findIndex(m=>heading.includes(m.toUpperCase()));
  const slug = new URL(url).pathname.split("/").pop().toLowerCase();
  const year = Number(slug.match(/20\d{2}/)?.[0]);
  if (!year || month<0 || !slug.includes(monthNames[month].slice(0,3).toLowerCase()) ||
      !/LIVE\s+BANDS/.test(heading)) return [];
  const all=[];
  for (const line of text.split(/\r?\n/)) {
    for(const m of line.matchAll(/(?:^|\s)(\d{1,2})\s*:\s*(.*?)(?=\s+\d{1,2}\s*:|$)/g)) {
      const artist=m[2].split("*")[0].replace(/[~©]+$/,"").trim();
      const date = new Date(Date.UTC(year,month,+m[1]));
      if (date.getUTCMonth()!==month || iso(date)<today || !/[a-z]{2}/i.test(artist)) continue;
      all.push({date:iso(date),title:artist,artist,venueId:"willhoites",venueName:"Willhoite’s Restaurant",
        time:"",endTime:"",sourceLabel:"Willhoite’s monthly poster",sourceURL:url,
        notes:"Read from the band poster. Confirm the spelling and start time."});
    }
  }
  return all;
}

function posterCandidates(page,today,shows){
  const allowed=/^https:\/\/www\.willhoites\.com\/wp-content\/uploads\/(?:\d+\/)*[\w.-]+\.(jpg|png|webp)$/i;
  const matches=[...page.matchAll(/<img\b[^>]*?\s(?:data-)?src=['"]([^'"]+)['"]/ig)].map(m=>m[1]).filter(x=>allowed.test(x));
  // Re-read the actual venue poster when a cached index only links to an
  // earlier month. Never take artist names or times from the old listing.
  for(const event of shows){
    if(event.venueId!=="willhoites"||event.date<today)continue;
    for(const s of event.sources||[])if(allowed.test(s.url))matches.push(s.url);
  }
  const month=url=>{
    const name=url.split("/").pop().toLowerCase();
    const index=monthNames.findIndex(m=>name.includes(m.slice(0,3).toLowerCase()));
    const year=name.match(/20\d\d/)?.[0];
    return year&&index>=0?year+"-"+String(index+1).padStart(2,"0"):"";
  };
  return [...new Set(matches)].filter(url=>/willhoite|calendar|lineup/i.test(url.split("/").pop())&&month(url)>=today.slice(0,7))
    .sort((a,b)=>month(a).localeCompare(month(b))).slice(0,4);
}
async function poster(today,shows=[]) {
  const fetchPage=async url=>{
    for(let n=0;n<2;n++){
      try{
        const res=await fetch(url,{signal:AbortSignal.timeout(15000),redirect:"error"});
        if(res.ok)return res;
        if(res.status<500)break;
      }catch{}
      if(n===0)await new Promise(r=>setTimeout(r,800));
    }
    throw Error("Unavailable");
  };
  const page=await fetchPage(willURL).then(r=>r.text()).catch(()=>"");
  const rows=[];
  for(const url of posterCandidates(page,today,shows)){
    try{
      const image=await fetchPage(url);
      if(!image.headers.get("content-type")?.startsWith("image/") || Number(image.headers.get("content-length"))>10000000)continue;
      const input=Buffer.from(await image.arrayBuffer());
      if(input.length>10000000)continue;
      for(const mode of ["6","4","3"]){
        const text=execFileSync("tesseract",["stdin","stdout","--psm",mode],{input,encoding:"utf8",timeout:20000,stdio:["pipe","pipe","ignore"]});
        const pageRows=readBands(text,url,today);
        if(pageRows.length){rows.push(...pageRows);break}
      }
    }catch{ /* A failed image must not discard the other months. */ }
  }
  if(!rows.length) throw Error("Check the monthly poster for missing acts.");
  return rows;
}

function readChill(grid,today) {
  const match = /^([A-Za-z]+)\s+(20\d\d)$/.exec(grid.heading.trim());
  const month = monthNames.indexOf(match?.[1]);
  if (month<0 || grid.days.length<28) throw Error("Calendar unavailable.");
  const year=Number(match[2]);
  const start=grid.days.findIndex(c=>c.day==="1");
  if(start<0 || start>6 || start!==new Date(Date.UTC(year,month,1)).getUTCDay()) throw Error("Calendar grid changed.");
  const items=[];
  grid.days.forEach((cell,i)=>{
    const day=new Date(Date.UTC(year,month,i-start+1));
    if(day.getUTCDate()!==Number(cell.day)) throw Error("Ambiguous calendar cell.");
    if(iso(day)<today)return;
    for(const e of cell.events) {
      const clock=/^(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/i.exec(e.text);
      const time=clock && +clock[1]>0 && +clock[1]<=12 ?
        String(+clock[1]%12+(/pm/i.test(clock[3])?12:0)).padStart(2,"0")+":"+(clock[2]||"00"):"";
      const artist=/karaoke/i.test(e.title)?"Karaoke":/\bdj\b/i.test(e.title)?"DJ Night":"";
      if (!e.title) continue;
      items.push({date:iso(day),artist,title:e.title,time,endTime:"",venueId:"chill",venueName:"Chill Bar & Grill",
        sourceURL:chillURL,sourceLabel:"Chill’s event calendar",notes:artist?"":"Confirm that this event includes music."});
    }
  });
  return items;
}
async function chill(today) {
  const {chromium}=require("playwright-core");
  const b=await chromium.launch({channel:"chrome",headless:true});
  try{
    const p=await b.newPage({timezoneId:"America/Chicago",locale:"en-US",viewport:{width:1280,height:880}});
    await p.goto(chillURL,{waitUntil:"domcontentloaded",timeout:24000});
    await p.waitForSelector('[class~="grid-cols-7"] button [title]',{timeout:17000});
    const read=()=>p.evaluate(()=>{
      const cells=[...document.querySelectorAll('[class~="grid-cols-7"]')].find(x=>x.children.length>=28);
      return {heading:cells.parentElement.previousElementSibling.innerText,days:Array.from(cells.children, c=>({
        day:c.querySelector("span").textContent.trim(), events:Array.from(c.querySelectorAll("[title]"),x=>({title:x.title,text:x.textContent.trim()}))
      }))};
    });
    const grid=await read(), rows=readChill(grid,today);
    // A month grid also includes days from the adjacent months.
    const next=p.getByRole("button",{name:"Next month",exact:true});
    try{
      await next.click({timeout:3000});
      await p.waitForFunction(old=>[...document.querySelectorAll("h3")].some(e=>e.innerText!==old && /^[A-Za-z]+ 20[0-9]{2}$/.test(e.innerText)),grid.heading,{timeout:4000});
      await p.waitForTimeout(800);
      const second=await read();
      if(second.heading!==grid.heading)rows.push(...readChill(second,today));
    }catch{/* The current grid is still valid if navigation is unavailable. */}
    return [...new Map(rows.map(r=>[[r.date,r.time,r.title].join("|"),r])).values()];
  } finally {await b.close();}
}
// The initial Hotel Vin calendar has six structured results. The visible list
// fills in additional dates after load. Match each of those to its own page.
function roomCard(text,url,today) {
  if(!/^https:\/\/www\.hotelvin\.com\/events\/grapevine\/[a-z0-9-]+\/?$/i.test(url))return;
  const lines=text.split(/\n+/).map(s=>s.trim()).filter(Boolean);
  const title=lines.find(x=>/\|\s*Live in the Living Room$/i.test(x));
  const dateText=lines.find(x=>/^[a-z]{3} \d{1,2}, 20\d{2} [-–] /i.test(x));
  if(!title||!dateText)return;
  const dates=dateText.split(/ [-–] /).map(x=>Date.parse(x+" 12:00 UTC"));
  if(dates.length!==2||!Number.isFinite(dates[0])||dates[0]!==dates[1])return;
  const date=iso(new Date(dates[0]));
  if(date<today)return;
  return {venueId:"hotel-vin-lobby",venueName:"Hotel Vin Lobby Lounge",title,
    artist:title.split("|")[0].trim(),date,time:"",endTime:"",sourceURL:url,sourceLabel:"Hotel Vin event page",
    notes:"The calendar lists the artist and date. Check the event page for the time."};
}
async function roomShows(report,today) {
  const check=report.checks.find(c=>c.url==="https://www.hotelvin.com/events");
  if(!check)return;
  let b;
  try{
    const {_internals:{extractJsonLdEvents,jsonLdToItem},SOURCE_REGISTRY}=require("./venues/index.cjs");
    const venue=SOURCE_REGISTRY.find(v=>v.id==="hotel-vin-lobby");
    b=await require("playwright-core").chromium.launch({channel:"chrome",headless:true});
    const p=await b.newPage({timezoneId:"America/Chicago",locale:"en-US"});
    await p.goto(check.url,{waitUntil:"domcontentloaded",timeout:24000});
    const selector='a[href*="/events/grapevine/"]';
    await p.locator(selector).first().waitFor({state:"attached",timeout:12000});
    await p.locator("#pagination-event li").first().waitFor({state:"attached",timeout:6000}).catch(()=>{});
    const seen=new Set(report.items.map(x=>x.sourceURL));
    let missing=0;
    for(let i=0;i<3;i++){
      const links=await p.locator(selector).evaluateAll(nodes=>nodes.map(a=>[a.innerText,a.href]));
      const extras=[];
      for(const [text,url] of links){
        if(seen.has(url))continue;
        const row=roomCard(text,url,today);
        if(row){extras.push(row);seen.add(url);}
      }
      for(let j=0;j<extras.length;j+=3)await Promise.all(extras.slice(j,j+3).map(async row=>{
        try{
          const r=await fetch(row.sourceURL,{redirect:"error",signal:AbortSignal.timeout(14000)});
          if(r.ok){
            const matches=extractJsonLdEvents(await r.text()).filter(x=>x.name?.split("|")[0].trim().toLowerCase()===row.artist.toLowerCase())
              .map(e=>jsonLdToItem({...e,url:row.sourceURL},venue,row.sourceURL)).filter(x=>x?.date===row.date);
            if(matches.length===1){report.items.push(matches[0]);return;}
          }
        }catch{/* Keep the dated card for review without inferring a showtime. */}
        missing++;report.items.push(row);
      }));
      const next=p.locator("#pagination-event li:not(.active) a.next-arrow").first();
      if(!await next.isVisible())break;
      await next.click({timeout:4000});
      await p.waitForFunction(([s,old])=>document.querySelector(s)?.href && document.querySelector(s).href!==old,[selector,links[0]?.[1]],{timeout:6000});
    }
    const count=report.items.filter(x=>x.venueId===venue.id).length;
    if(count){
      check.status=missing?"review":"ok";
      check.message="Read "+count+" dated events from Hotel Vin."+(missing?" Confirm "+missing+" start times.":"");
    }
  }catch{
    check.status="review";
    check.message="Check Hotel Vin’s full calendar for more dates. The expanded list was unavailable.";
  }finally{if(b)await b.close();}
}

async function enrich(report,today,shows=[]) {
  const [bands,calendar]=await Promise.allSettled([poster(today,shows),chill(today),roomShows(report,today)]);
  const will=report.checks.find(c=>c.url===willURL);
  if (bands.value?.length){
    report.items.push(...bands.value);
    if(will) {will.status="review";will.message="Read "+bands.value.length+" upcoming acts from the poster. Check times and spelling against the original.";}
  } else if(will) {will.status="review";will.message="Open the monthly poster to check for additional bands. The poster could not be read.";}
  const check=report.checks.find(c=>c.url?.startsWith("https://chilldfw.com/"));
  if (calendar.value?.length){
    report.items.push(...calendar.value);
    if (check) Object.assign(check,{status:"ok",url:chillURL,message:"Read "+calendar.value.length+" dated entries from Chill’s calendar."});
  } else if(check) Object.assign(check,{url:chillURL,status:"review",message:"Check Chill’s calendar by hand. No dated entries could be read."});
  return report;
}
module.exports={enrich,poster,posterCandidates,readBands,readChill,roomCard,roomShows};
