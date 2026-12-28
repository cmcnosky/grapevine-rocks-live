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

async function poster(today) {
  const fetchPage=async url=>{
    const res=await fetch(url,{signal:AbortSignal.timeout(17000),redirect:"error"});
    if(!res.ok)throw Error("Unavailable");
    return res;
  };
  const page=await (await fetchPage(willURL)).text();
  const links = new Set([...page.matchAll(/<img\b[^>]+?\ssrc=['"](https:\/\/www\.willhoites\.com\/wp-content\/uploads\/[^'"]+\.(?:jpg|png|webp))['"]/ig)].map(m=>m[1]));
  const rows=[];
  for(const url of [...links].filter(x=>/willhoite|calendar|lineup/i.test(x.split("/").pop())).slice(0,3)){
    const image=await fetchPage(url);
    if(!image.headers.get("content-type")?.startsWith("image/") || Number(image.headers.get("content-length"))>10000000) continue;
    const input=Buffer.from(await image.arrayBuffer());
    if(input.length>10000000) continue;
    const text=execFileSync("tesseract",["stdin","stdout","--psm","6"],{input,encoding:"utf8",timeout:20000,stdio:["pipe","pipe","ignore"]});
    rows.push(...readBands(text,url,today));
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
async function enrich(report,today) {
  const [bands,calendar]=await Promise.allSettled([poster(today),chill(today)]);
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
module.exports={enrich,readBands,readChill};
