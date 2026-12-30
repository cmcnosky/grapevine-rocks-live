"use strict";
// This path has no dependency on a working calendar, venue readers or OCR.
// Only GRL account URLs reach the public feed. Browser contexts have no tokens.
const fs=require("node:fs");
const {accountMedia,readEmbed,merged}=require("./instagram/feed.cjs");
const {readPublicPosts,recheckPublic}=require("./instagram/index.cjs");
const {networks,format,post,publish}=require("./social.cjs");
const account="grapevinerockslive";
async function api(platform,token,read=fetch){
 const result=[];
 const readPage=async (endpoint,body)=>{
   const response=await read(endpoint,{redirect:"error",signal:AbortSignal.timeout(15000),
      headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},
      ...(body?{method:"POST",body:JSON.stringify(body)}:{})});
   if(!response.ok)throw Error("Provider unavailable");
   const data=await response.json();
   if(data.error && data.error.code!=="ok")throw Error("Provider error");
   return data;
 };
 const seen=new Set();
 let after;
 do {
   let rows;
   if(platform==="TikTok"){
     const {data}=await readPage("https://open.tiktokapis.com/v2/video/list/?fields=id,create_time,share_url,video_description",{max_count:20,...(after?{cursor:after}:{})});
     rows=data.videos;
     after=data.has_more?data.cursor:null;
   }else{
     const base=platform==="Threads"?"https://graph.threads.net/v1.0/me/threads":"https://graph.facebook.com/v27.0/me/posts";
     const url=new URL(base);
     url.search=new URLSearchParams({limit:"50",fields:platform==="Threads"?"username,permalink,text,timestamp":"permalink_url,message,created_time",...(after?{after}:{})});
     const data=await readPage(url);
     rows=data.data;after=data.paging?.next?data.paging?.cursors?.after:null;
   }
   if(!Array.isArray(rows))throw Error("No timeline");
   for(const row of rows){
     if(platform==="Threads"&&row.username?.toLowerCase()!==account)continue;
     let u;try{u=new URL(row.permalink||row.permalink_url||row.share_url)}catch{continue}
     if(u.protocol!=="https:"||u.username||u.password||u.port)continue;
     const source=u.hostname.toLowerCase().replace(/^www\./,"");
     const path=u.pathname.replace(/\/$/,"");
     if(platform==="TikTok"&&source==="tiktok.com"&&/^\/@grapevinerockslive\/video\/\d{10,24}$/.test(path))
       result.push(post("https://www.tiktok.com"+path,row.video_description,row.create_time));
     if(platform==="Threads"&&["threads.net","threads.com"].includes(source)&&/^\/@grapevinerockslive\/post\/[\w-]{5,24}$/.test(path))
       result.push(post("https://www.threads.com"+path,row.text,Date.parse(row.timestamp)/1000));
     if(platform==="Facebook"&&source==="facebook.com"&&/^\/GrapevineRocksLive\/(?:posts|videos)\/[\w-]{5,180}$/.test(path))
       result.push(post("https://www.facebook.com"+path,row.message,Date.parse(row.created_time)/1000));
   }
   if(seen.has(after))throw Error("Repeated cursor");
   seen.add(after);
 }while(after&&seen.size<5);
 if(!result.length)throw Error("No verified GRL permalinks");
 return result;
}
async function readInstagram(batch){
 const token=process.env.GRL_INSTAGRAM_TOKEN;
 const fromAPI=(batch?.posts?.length&&!batch.incomplete)?batch.posts:token?await accountMedia(token).catch(()=>null):null;
 if(fromAPI?.length)return {nodes:fromAPI,connected:true};
 const embed=readEmbed(async u=>{
    const r=await fetch(u,{signal:AbortSignal.timeout(14000),redirect:"error"});
    if(!r.ok)throw Error();return r.text();
 }).catch(()=>[]);
 const [latest,grid]=await Promise.all([embed,readPublicPosts().catch(()=>[])]);
 const direct=merged([batch?.posts,latest,grid]);
 return {nodes:merged([direct,await recheckPublic(direct)]),connected:false};
}
async function collect(batch,tvFile){
 const accounts={};
 const provided=[["Facebook","GRL_FACEBOOK_PAGE_TOKEN"],["Threads","GRL_THREADS_TOKEN"],["TikTok","GRL_TIKTOK_TOKEN"]].filter(([,key])=>process.env[key]);
 const [ig,other]=await Promise.all([readInstagram(batch),networks(),
   ...provided.map(async([platform,key])=>{
     try{accounts[platform]=await api(platform,process.env[key])}catch{console.warn("::warning::"+platform+" account could not be read. Checking public posts.")}
   })
 ]);
 // The public wire truncates headlines. Preserve full TV tags only in the
 // temporary input, without media URLs, account tokens or private records.
 if(tvFile){
   const reels=ig.nodes.filter(n=>n.sourceURL?.includes("/reel/")).map(n=>({
     url:n.sourceURL,published:n.timestamp,caption:n.caption?.text||""
   }));
   fs.writeFileSync(tvFile,JSON.stringify(reels),{mode:0o600,flag:"wx"});
 }
 const data=format(ig.nodes,{...other,...accounts},ig.connected);
 for(const c of data.channels)if(accounts[c.platform])c.state="connected";
 return data;
}
if(require.main===module)(async()=>{
 const [mode,path,batchFile]=process.argv.slice(2);
 if(mode==="read"){
   const batch=batchFile&&fs.existsSync(batchFile)?JSON.parse(fs.readFileSync(batchFile,"utf8")):null;
   const data=await collect(batch,process.argv[5]);
   fs.writeFileSync(path,JSON.stringify(data),{mode:0o600,flag:"wx"});
 }else if(mode==="publish"){
   const key=process.env.GRL_SCHEDULE_KEY?.trim();
   if(!/^[a-f0-9]{64}$/.test(key))throw Error();
   const data=JSON.parse(fs.readFileSync(path,"utf8"));
   await publish(data,key);
   const failed=data.channels.filter(c=>c.state==="unavailable").map(c=>c.platform);
   if(failed.length)console.warn("::warning::Unavailable this scan: "+failed.join(", ")+". Keeping earlier posts.");
   if(!data.posts.length)throw Error();
 }else throw Error();
})().catch(()=>{console.error("Social refresh incomplete. Existing posts retained.");process.exitCode=1});
module.exports={api};
