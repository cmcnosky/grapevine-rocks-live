"use strict";
const {chromium}=require("playwright-core"),os=require("node:os");
const yt="UCgSZBdknZBX3cTA2IKJLRig";
const profiles={
 Facebook:"https://www.facebook.com/GrapevineRocksLive/",
 Threads:"https://www.threads.com/@grapevinerockslive",
 TikTok:"https://www.tiktok.com/@grapevinerockslive"
};
function post(url,label,published){
 const words=String(label||"").replace(/\s+/g," ").trim().split(" ");
 const text=words.slice(0,20).join(" ");
 return {url,label:[...text].slice(0,180).join("").slice(0,220)+(words.length>20||text.length>180?"…":""),published:Number.isFinite(published)?Math.floor(published):0};
}
async function youtube(){
 const r=await fetch("https://www.youtube.com/feeds/videos.xml?channel_id="+yt,{signal:AbortSignal.timeout(13000)});
 if(!r.ok)throw Error();
 const xml=await r.text();
 if(!xml.includes("https://www.youtube.com/channel/"+yt)||!xml.includes("<feed "))throw Error();
 return xml.split("<entry>").slice(1).map(e=>{
   const id=e.match(/<yt:videoId>([\w-]{11})</)?.[1];
   if(!id||!e.includes("<yt:channelId>"+yt+"<"))return null;
   return post("https://www.youtube.com/watch?v="+id,e.match(/<title>([^<]+)</)?.[1]?.replaceAll("&amp;","&"),Date.parse(e.match(/<published>([^<]+)</)?.[1])/1000)
 }).filter(Boolean)
}
async function timeline(browser,platform){
 const page=await browser.newPage();
 try{
   page.setDefaultTimeout(11000);
   await page.goto(profiles[platform],{waitUntil:"commit",timeout:28000});
   const selector={Facebook:'a[href*="/GrapevineRocksLive/posts/"], a[href*="/GrapevineRocksLive/videos/"]',TikTok:'a[href*="/@grapevinerockslive/video/"], a[href*="/@grapevinerockslive/photo/"]',Threads:'a[href*="/@grapevinerockslive/post/"]'}[platform];
   await page.locator(selector).first().waitFor({state:"attached",timeout:13000});
   if(page.url().split("?")[0].replace(/\/$/,"")!==profiles[platform].replace(/\/$/,""))return [];
   const entries=await page.locator(selector).evaluateAll((list,platform)=>list.map(a=>{
     const u=new URL(a.href);
     const parent=a.closest('[role=article],article,[data-e2e="user-post-item"]');
     const label=platform==="TikTok"?a.querySelector("img")?.alt:platform==="Facebook"?parent?.querySelector('[data-ad-preview=message],[data-ad-comet-preview=message]')?.textContent:"";
     return {url:u.origin+u.pathname,label,time:Date.parse(a.querySelector("time")?.dateTime||"")/1000}
   }),platform);
   const valid={Facebook:/^https:\/\/www\.facebook\.com\/GrapevineRocksLive\/(posts|videos)\/[\w-]{5,180}\/?$/,TikTok:/^https:\/\/www\.tiktok\.com\/@grapevinerockslive\/(video|photo)\/\d{10,24}$/,Threads:/^https:\/\/www\.threads\.com\/@grapevinerockslive\/post\/[\w-]{5,24}\/?$/};
   return entries.filter(x=>valid[platform].test(x.url)).map(x=>post(x.url.replace(/\/$/,""),x.label,x.time));
 }finally{await page.close().catch(()=>{})}
}
async function networks(){
 const result={};
 const ytRead=youtube().then(r=>result.YouTube=r).catch(()=>{});
 try{
  const b=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||"chrome",headless:true,args:["--disable-quic"],env:{HOME:os.homedir(),PATH:process.env.PATH,TMPDIR:os.tmpdir()}});
  try{await Promise.allSettled(Object.keys(profiles).map(async name=>{result[name]=await timeline(b,name)}))}finally{await b.close()}
 }catch{}
 await ytRead;
 return result;
}
// The creation time encoded in a media ID is a sorting hint only.
// Never use it as a show date or show it as a posting time.
function mediaOrder(url){
 const code=url?.split("/").filter(Boolean).at(-1);
 if(!/^[\w-]{11}$/.test(code||""))return 0;
 const id=[...code].reduce((value,c)=>value*64n+BigInt("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".indexOf(c)),0n);
 const t=Math.floor((Number(id>>23n)+1314220021721)/1000);
 return t<=Date.now()/1000?t:0;
}
function format(nodes,other,connected){
 const map=new Map(),channels=[];
 for(const p of ["Instagram",...Object.keys(profiles),"YouTube"]){
   const feed=p==="Instagram"?nodes.filter(n=>n.sourceURL).map(n=>post(n.sourceURL,n.caption?.text,n.timestamp||mediaOrder(n.sourceURL))).filter(x=>/^https:\/\/www\.instagram\.com\/(reel|p|tv)\/[\w-]{5,24}\/$/.test(x.url)):other[p];
   channels.push({platform:p,state:feed&&(feed.length||p==="YouTube")?(p==="Instagram"&&connected?"connected":"public"):"unavailable"});
   for(const item of (feed||[]).slice(0,p==="Instagram"?36:11))if(!map.has(item.url))map.set(item.url,item);
 }
 return {posts:[...map.values()],channels}
}
async function publish(data,key){
 if(!data?.channels?.length)return;
 for(let i=0;i<3;i++){
   try{return await deliver(data,key)}catch(e){if(i===2)throw e;await new Promise(r=>setTimeout(r,1500*(i+1)))}
 }
}
async function deliver(data,key){
 if(!data?.channels?.length)return;
 const res=await fetch("https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/imports/social",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(data),redirect:"error",signal:AbortSignal.timeout(18000)});
 if(!res.ok||(await res.json()).received!==data.posts.length)throw Error("No social feed receipt");
 console.log("Social feed updated · "+data.posts.length+" post links checked. "+data.channels.map(c=>c.platform+" "+c.state).join(", "));
}
module.exports={networks,format,post,publish};
if(require.main===module)networks().then(r=>console.log(Object.keys(r).map(p=>[p,r[p].length,r[p][0]?.url])));
