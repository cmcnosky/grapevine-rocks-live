"use strict";
const profile="grapevinerockslive";
const url="https://www.instagram.com/"+profile+"/embed/";
// Instagram's public profile embed contains an escaped JSON string. Never
// execute scripts, follow arbitrary media links or mix in recommended accounts.
function publicEmbed(html,account=profile) {
  const found=[];
  for(const match of html.matchAll(/"contextJSON"\s*:\s*("(?:[^"\\]|\\.)*")/g)){
    let ctx;
    try { ctx=JSON.parse(JSON.parse(match[1])).context; }catch{continue;}
    if(ctx?.username?.toLowerCase()!==account||ctx.is_private||!Array.isArray(ctx.graphql_media))continue;
    for(const {shortcode_media:m} of ctx.graphql_media){
      if(m?.owner?.username?.toLowerCase()!==account || !/^[\w-]{5,20}$/.test(m.shortcode))continue;
      const text=m.edge_media_to_caption?.edges?.[0]?.node?.text||"";
      const type=m.is_video?"reel":"p";
      found.push({code:m.shortcode,caption:{text},imageURL:m.display_url,
        timestamp:Number(m.taken_at_timestamp),sourceURL:"https://www.instagram.com/"+type+"/"+m.shortcode+"/"});
    }
  }
  return found;
}
async function readEmbed(get){
  const rows=publicEmbed(await get(url));
  if(!rows.length)throw Error("No public GRL posts in embed");
  return rows;
}
// Only the official account's media, via the Instagram Login API. No token
// in request URLs, redirects, scan output or browser subprocesses.
async function accountMedia(token,read=fetch){
  const out=[];
  let after="";
  for(let i=0;i<3;i++){
    const u=new URL("https://graph.instagram.com/me/media");
    u.search=new URLSearchParams({fields:"username,caption,permalink,media_type,media_url,thumbnail_url,timestamp,children{media_type,media_url}",limit:"25",...(after?{after}:{})});
    const res=await read(u,{headers:{authorization:"Bearer "+token},redirect:"error",signal:AbortSignal.timeout(15000)});
    if(!res.ok)throw Error("Instagram account feed unavailable");
    const data=await res.json();
    for(const m of data.data||[]){
      const match=/^https:\/\/(?:www\.)?instagram\.com\/(?:grapevinerockslive\/)?(p|reel)\/([\w-]{5,20})\/?$/.exec(m.permalink);
      if(!match||m.username?.toLowerCase()!==profile)continue;
      out.push({code:match[2],caption:{text:m.caption||""},imageURL:m.media_type==="VIDEO"?m.thumbnail_url:m.media_url,
        images:(m.children?.data||[]).filter(s=>s.media_type==="IMAGE").map(s=>s.media_url).slice(0,10),
        timestamp:Date.parse(m.timestamp)/1000,sourceURL:"https://www.instagram.com/"+match[1]+"/"+match[2]+"/"});
    }
    after=data.paging?.cursors?.after;
    if(!after||!data.paging.next||out.at(-1)?.timestamp<Date.now()/1000-14*86400)break;
  }
  if(!out.length)throw Error("No GRL records");
  return out;
}
function merged(feeds){
  const posts=new Map();
  for(const batch of feeds)for(const p of batch||[]){
    if(!p.code)continue;
    const old=posts.get(p.code);
    if(!old)posts.set(p.code,p);
    else posts.set(p.code,{...p,...old,caption:old.caption?.text?old.caption:p.caption,
      imageURL:old.imageURL||p.imageURL,timestamp:old.timestamp||p.timestamp,embedError:old.caption?.text?undefined:p.embedError});
  }
  return [...posts.values()];
}
module.exports={readEmbed,publicEmbed,accountMedia,merged};
