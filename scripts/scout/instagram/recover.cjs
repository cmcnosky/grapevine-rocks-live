"use strict";
// One reader may see a link the other reader never saw. Re-open recent
// permalinks at Instagram. Saved titles are not evidence of what a post says.
const dispatch="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/public/dispatch.json";
const pattern=/^https:\/\/www\.instagram\.com\/(p|reel)\/([\w-]{5,20})\/$/;
const author="grapevinerockslive";
const decode=s=>s.replace(/&quot;/g,'"').replace(/&#0*39;|&apos;/g,"'").replace(/&#0*64;/g,"@").replace(/&amp;/g,"&");
function identity(html,url){
  if(!pattern.test(url)||!html.includes(url))return "";
  return html.match(/<span class=["']UsernameText["']>([\w.]+)<\/span>/i)?.[1].toLowerCase()||"";
}
function metadata(html,url){
  if(!pattern.test(url)||!html.includes('rel="canonical" href="'+url+'"'))return;
  const field=k=>decode(html.match(new RegExp('<meta property="og:'+k+'" content="([^"]+)"','i'))?.[1]||"");
  const u=field("url"),desc=field("description");
  const m=desc.match(/^(?:[\d,KMB.]+ likes?, )?(?:[\d,KMB.]+ comments? - )?([\w.]+) on ([A-Z][a-z]+ \d{1,2}, 20\d\d): "([\s\S]*)"\.?\s*$/i);
  if(!m||!Number.isFinite(Date.parse(m[2])))return;
  const owner=m[1].toLowerCase();
  if(u&&u!==url&&u!==url.replace("instagram.com/","instagram.com/"+owner+"/"))return;
  if(owner!==author)return {foreign:true};
  return {caption:{text:m[3]},timestamp:Date.parse(m[2]+" 12:00 UTC")/1000,imageURL:field("image")};
}
async function confirm(post,read,extract){
  const url=post.sourceURL;
  if(!pattern.test(url)||url.split("/")[4]!==post.code)return;
  const page=await read(url+"embed/captioned/",{timeout:5500}).catch(()=>"");
  const owner=identity(page,url);
  if(owner&&owner!==author)return;
  if(owner===author){
    const result=extract(page,post);
    if(result.caption?.text||result.imageURL)return result;
  }
  const canonical=metadata(await read(url,{timeout:5500}).catch(()=>""),url);
  if(canonical&&!canonical.foreign&&canonical.caption.text)return {...post,...canonical};
}
async function recover(nodes,read,extract,now=Date.now()){
  const known=new Set(nodes.map(p=>p.code)),recovered=[];
  let prior;
  try{prior=JSON.parse(await read(dispatch,{timeout:4500})).posts}catch{return recovered}
  if(!Array.isArray(prior))return recovered;
  const pending=[];
  for(const x of prior){
    const m=pattern.exec(x?.url);
    if(!m||x.platform!=="Instagram"||!Number.isInteger(x.published)||known.has(m[2])||x.published*1000>now||now-x.published*1000>14*86400000)continue;
    known.add(m[2]);pending.push({sourceURL:x.url,code:m[2],timestamp:x.published});
  }
  // Revisit posters first, then rotate the remaining reads so a busy weekend
  // doesn't permanently crowd older URLs out of the time budget.
  const stagger=list=>{
    if(!list.length)return [];
    const n=Math.floor(now/900000)%list.length;
    return list.slice(n).concat(list.slice(0,n));
  };
  const queue=[...stagger(pending.filter(x=>x.sourceURL.includes("/p/"))),...stagger(pending.filter(x=>!x.sourceURL.includes("/p/")))];
  const deadline=Date.now()+18000;
  while(queue.length&&Date.now()<deadline){
    const rows=await Promise.all(queue.splice(0,3).map(x=>confirm(x,read,extract).catch(()=>null)));
    recovered.push(...rows.filter(Boolean));
  }
  return recovered;
}
module.exports={recover,confirm,identity,metadata};
