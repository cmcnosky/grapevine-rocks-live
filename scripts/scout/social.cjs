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
// The creator embed includes pinned posts. Only include public items from the
// matching creator that have their own rendered permalink. No media is copied.
function creatorPosts(html){
 const account="grapevinerockslive";
 const raw=html.match(/<script\b[^>]*\bid="__FRONTITY_CONNECT_STATE__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
 if(!raw)return [];
 const items=JSON.parse(raw)?.source?.data?.["/embed/@"+account]?.videoList;
 if(!Array.isArray(items))return [];
 const posts=[];
 for(const v of items){
   if(v?.privateItem!==false||v.authorUniqueId!==account||!/^\d{18,20}$/.test(v.id))continue;
   const url=profiles.TikTok+"/video/"+v.id;
   if(!html.includes('href="'+url+'?')&&!html.includes('href="'+url+'"'))continue;
   const hint=Number(BigInt(v.id)>>32n);
   posts.push(post(url,v.desc,hint>=1451606400&&hint<=Date.now()/1000?hint:0));
 }
 return posts;
}
async function creator(read=fetch,pause=()=>new Promise(resolve=>setTimeout(resolve,3000))){
 for(let attempt=0;attempt<2;attempt++){
   if(attempt)await pause();
   try{
     const response=await read("https://www.tiktok.com/embed/@grapevinerockslive",{redirect:"error",signal:AbortSignal.timeout(14000)});
     if(response.status>=400&&response.status<500)return [];
     if(!response.ok)continue;
     const videos=creatorPosts(await response.text());
     if(videos.length)return videos;
   }catch{}
 }
 return [];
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
     let label=platform==="TikTok"?a.querySelector("img")?.alt:platform==="Facebook"?parent?.querySelector('[data-ad-preview=message],[data-ad-comet-preview=message]')?.textContent:"";
     if(platform==="Threads"&&a.querySelector("time")){
       let card=a;
       for(let i=0;i<9&&card;i++,card=card.parentElement){
         if(card.querySelectorAll("time").length!==1)break;
         const spans=[...card.querySelectorAll('span[dir=auto]')];
         if(spans[0]?.textContent!=="grapevinerockslive"||!spans[1]?.contains(a))continue;
         const caption=spans[2]?.textContent?.trim();
         if(caption&&caption.length>=10){label=caption;break}
       }
     }
     if(label==="play-button")label="";
     return {url:u.origin+u.pathname,label,time:Date.parse(a.querySelector("time")?.dateTime||"")/1000}
   }),platform);
   const valid={Facebook:/^https:\/\/www\.facebook\.com\/GrapevineRocksLive\/(posts|videos)\/[\w-]{5,180}\/?$/,TikTok:/^https:\/\/www\.tiktok\.com\/@grapevinerockslive\/(video|photo)\/\d{10,24}$/,Threads:/^https:\/\/www\.threads\.com\/@grapevinerockslive\/post\/[\w-]{5,24}\/?$/};
   return entries.filter(x=>valid[platform].test(x.url)).map(x=>post(x.url.replace(/\/$/,""),x.label,x.time));
 }finally{await page.close().catch(()=>{})}
}
async function networks(){
 const result={};
 const ytRead=youtube().then(r=>result.YouTube=r).catch(()=>{});
 const creatorRead=creator().catch(()=>[]);
 try{
  const b=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||"chrome",headless:true,args:["--disable-quic"],env:{HOME:os.homedir(),PATH:process.env.PATH,TMPDIR:os.tmpdir()}});
  try{await Promise.allSettled(Object.keys(profiles).map(async name=>{result[name]=await timeline(b,name)}))}finally{await b.close()}
 }catch{}
 await ytRead;
 const videos=await creatorRead;
 if(videos.length)result.TikTok=videos.concat(result.TikTok||[]);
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
   for(const item of feed||[])if(!map.has(item.url))map.set(item.url,item);
 }
 // Retain the latest window used by the publishing service. An undated post
 // gets its first seen time there, and subsequent reads keep that timestamp.
 const now=Date.now()/1000;
 return {posts:[...map.values()].sort((a,b)=>(b.published||now)-(a.published||now)).slice(0,500),channels}
}
async function publish(data,key,send=deliver){
 if(!data?.channels?.length)return;
 // Each receipt accepts up to 80 posts. Commit channel state only after the
 // last batch, so unfinished reads never count as a complete refresh.
 for(let i=0;i<Math.max(1,data.posts.length);i+=80){
   const batch={posts:data.posts.slice(i,i+80),channels:i+80<data.posts.length?[]:data.channels};
   for(let attempt=1;;attempt++){
     try{await send(batch,key);break}
     catch(e){if(attempt===3)throw e;await new Promise(r=>setTimeout(r,1500*attempt))}
   }
 }
}
async function deliver(data,key){
 if(!data?.channels)return;
 const res=await fetch("https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/imports/social",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(data),redirect:"error",signal:AbortSignal.timeout(18000)});
 if(!res.ok||(await res.json()).received!==data.posts.length)throw Error("No social feed receipt");
 console.log("Social feed updated · "+data.posts.length+" post links checked. "+data.channels.map(c=>c.platform+" "+c.state).join(", "));
}
module.exports={networks,format,post,publish,creatorPosts,creator};
if(require.main===module)networks().then(r=>console.log(Object.keys(r).map(p=>[p,r[p].length,r[p][0]?.url])));
