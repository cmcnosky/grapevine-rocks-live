"use strict";
const fs=require("node:fs"),path=require("node:path");
const {classify,titleOf,selection,read,root,localDay,names}=require("./library.cjs");
const frames=require("./frames.cjs");
const api="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/public/";
const post=/^https:\/\/www\.instagram\.com\/reel\/([\w-]{5,20})\/?$/;
const cutoff=Date.parse("2026-12-22T06:00:00Z")/1000;
function candidates(rows,recent,editorial,known,now){
  const entries=new Map();
  // A delayed runner can catch links delivered by the independent backup.
  for(const item of [...recent,...rows]){
    const code=post.exec(item.url)?.[1];
    if(!code||known.has(code)||!(item.published>=Math.max(cutoff,now-45*86400))||item.published>now+300)continue;
    const previous=entries.get(code);
    entries.set(code,{code,caption:item.caption||previous?.caption||"",published:Math.floor(item.published)});
  }
  const pins={...editorial?.episodes};
  if(editorial?.bandUrl)pins["band-of-the-month"]={url:editorial.bandUrl,title:editorial.band};
  for(const [id,pin] of Object.entries(pins)){
    const code=post.exec(pin?.url)?.[1];
    if(code&&Object.hasOwn(names,id)&&!known.has(code)){
      const entry=entries.get(code)||{code,caption:"",published:now,added:true};
      entries.set(code,{...entry,id,title:pin.title});
    }
  }
  return [...entries.values()].sort((a,b)=>Number(!!b.id)-Number(!!a.id)||b.published-a.published);
}
async function generate(entry,browser,score){
  return frames.readReel(browser,entry.code,async(caption,load)=>{
    const text=entry.caption||caption.split(/\nView all \d+ comments?/i)[0];
    const series=entry.id?[{id:entry.id,extra:false}]:classify(text);
    if(!series.length)return;
    const source=await load();
    const best=await frames.choose(source,score);
    if(!best)throw Error("No suitable frame");
    const title=entry.title||titleOf(text)||"GRL on location";
    const row={...selection(entry.code,source,best),title:title.slice(0,126),series,published:entry.published,date:localDay(entry.published)};
    if(entry.added)row.added=true;
    return {row,bytes:best.bytes};
  });
}
async function request(name){
  const r=await fetch(api+name+".json",{redirect:"error",signal:AbortSignal.timeout(16000)});
  if(!r.ok)throw Error(name+" unavailable");
  return r.json();
}
async function scan(out,source){
  const rows=source?JSON.parse(fs.readFileSync(source,"utf8")):[];
  const [recent,catalog]=await Promise.all([request("dispatch").catch(()=>null),request("catalog").catch(()=>null)]);
  if(!rows.length&&!recent?.posts?.length)throw Error("No GRL feed");
  global.window={};
  require(path.join(root,"archive-data.js"));
  // Never reclassify an existing editorial entry from a later caption edit.
  const known=new Set([...read().map(item=>item.code),...window.GRLPostIndex.map(row=>row[0])]);
  const now=Math.floor(Date.now()/1000);
  const pending=candidates(rows,recent?.posts||[],catalog?.edition?.editorial,known,now);
  const updates=[];
  fs.mkdirSync(out,{recursive:true});
  const deadline=Date.now()+185000;
  let browser,score;
  try{
    for(const entry of pending){
      if(Date.now()>=deadline){console.warn("::warning::Remaining reels will be retried on the next scan.");break}
      if(entry.caption&&!entry.id&&!classify(entry.caption).length)continue;
      try{
        if(!browser?.isConnected()){browser=await frames.open();score=await frames.scorer(browser)}
        const found=await generate(entry,browser,score);
        if(!found)continue;
        fs.writeFileSync(path.join(out,entry.code+".jpg"),found.bytes,{flag:"wx"});
        updates.push(found.row);
      }catch{
        console.warn("::warning::Could not verify or frame public reel "+entry.code+". Keeping earlier covers and retrying next scan.");
      }
    }
  }finally{await browser?.close().catch(()=>{})}
  if(updates.length)fs.writeFileSync(path.join(out,"updates.json"),JSON.stringify(updates),{flag:"wx"});
  if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,"count="+updates.length+"\n");
  console.log("TV check:",pending.length,"unindexed reels,",updates.length,"new posters");
}
if(require.main===module)scan(process.argv[2],process.argv[3]).catch(()=>{console.error("TV update could not complete.");process.exitCode=1});
module.exports={scan,generate,candidates};
