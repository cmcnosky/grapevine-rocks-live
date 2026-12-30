"use strict";
const fs=require("node:fs");
const {accounts,post,merge,platform}=require("../../crew-feed.js");
const {publicEmbed}=require("./instagram/feed.cjs");
const main="grapevinerockslive";
const ig="https://www.instagram.com/";
const wire="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/public/dispatch.json";
const collabs={...accounts,gary:"shotsfromgary"};
// A person's other work, family and private updates do not belong on GRL.
function profileRows(key,html){
  const handle=key==="grl"?main:accounts[key];
  const items=publicEmbed(html,handle);
  const rows=[];
  for(const p of items){
    const text=p.caption.text;
    if(key!=="grl"&&!/(?:\bgrapevine\s*rocks\s*live\b|\b(?:party\s*like\s*kelly|late\s*night\s*lauren|melissa\s*on\s*main)\b)/i.test(text))continue;
    const row=post(p.sourceURL,p.timestamp,text,key==="grl"?[]:[key]);
    if(row)rows.push(row);
  }
  return {count:items.length,rows};
}
function original(url,published,html){
  if(platform(url)!=="Instagram"||!html.includes(url)||!/<span class="UsernameText">grapevinerockslive<\/span>/i.test(html))return;
  const authors=[...html.matchAll(/<a class="CollabAvatar" href="https:\/\/www\.instagram\.com\/([a-z0-9._]+)\//gi)].map(m=>m[1]);
  const people=Object.keys(collabs).filter(k=>authors.includes(collabs[k]));
  const caption=html.match(/<div class="Caption"[^>]*>([\s\S]*?)<\/div>/)?.[1]||"";
  const text=caption.replace(/<[^>]+>/g," ").replace(/^\s*grapevinerockslive\s*/i,"").replace(/&#0?64;/g,"@").replace(/&amp;/g,"&").replace(/&#0?39;/g,"'").replace(/&quot;/g,'"');
  return post(url,published,text,people);
}
async function get(url){
  const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(10500)});
  if(!r.ok)throw Error("Source unavailable");
  return r.text();
}
async function collect(read=get,saved=[],log=console.log){
  const rows=[],known=new Set(saved.map(p=>p.url));
  let available=0;
  const sources=async()=>{
    for(const key of ["grl",...Object.keys(accounts)]){
      const account=key==="grl"?main:accounts[key];
      try{
        const {rows:found,count}=profileRows(key,await read(ig+account+"/embed/"));
        if(!count)throw Error();
        rows.push(...found);available++;
        log(key+": "+found.length+" relevant public posts");
      }catch{log(key+": no standalone posts returned, retaining GRL credits")}
    }
  };
  const dispatch=async()=>{
    try{
      const {posts}=JSON.parse(await read(wire));
      if(!Array.isArray(posts)||!posts.length)throw Error();
      available++;
      const pending=[];
      for(const p of posts.slice(0,500)){
        if(!p||!platform(p.url))continue;
        const row=post(p.url,p.published,p.label);
        if(row)rows.push(row);
        if(platform(p.url)==="Instagram")pending.push(p);
      }
      // Public headlines are shortened. Check the full caption and collaboration
      // credits of new GRL originals, including ordinary photos and carousels.
      // Always revisit the newest six for edited credits. Rotate the older
      // captions to avoid a few inaccessible posts blocking all later retries.
      pending.sort((a,b)=>b.published-a.published);
      const older=pending.slice(6).filter(p=>!known.has(p.url));
      const offset=(Math.floor(Date.now()/900000)*12)%(older.length||1);
      const list=pending.slice(0,6).concat(older.slice(offset).concat(older.slice(0,offset)).slice(0,12));
      async function worker(){
        while(list.length){
          const {url,published}=list.shift();
          try{const item=original(url,published,await read(url+"embed/captioned/"));if(item)rows.push(item)}catch{}
        }
      }
      await Promise.all([worker(),worker()]);
      log("GRL feed: "+posts.length+" links checked");
    }catch{log("::warning::GRL dispatch unavailable. Keeping earlier credits.")}
  };
  await Promise.all([sources(),dispatch()]);
  if(!available)throw Error("No public sources accessible");
  return merge([],rows);
}
if(require.main===module)(async()=>{
  const saved=fs.existsSync(process.argv[3]||"")?JSON.parse(fs.readFileSync(process.argv[3])):[];
  const result=await collect(get,saved);
  fs.writeFileSync(process.argv[2],JSON.stringify(result),{mode:0o600,flag:"wx"});
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={profileRows,original,collect};
