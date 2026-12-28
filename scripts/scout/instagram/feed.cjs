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
// Never follow a provider's next URL. It may contain credentials. Rebuild
// each request from the opaque cursor and fail visibly on truncated feeds.
async function allPages(page){
  const batch=[],seen=new Set();
  let after="",renewalPending=false,incomplete=false;
  for(;;){
    const data=await page(after);
    if(data?.connected===false&&!after)return {connected:false};
    if(!Array.isArray(data?.data))throw Error("Invalid Instagram account page");
    renewalPending ||= !!data.renewalPending;
    for(const m of data.data){
      const match=/^https:\/\/(?:www\.)?instagram\.com\/(?:grapevinerockslive\/)?(p|reel|tv)\/([\w-]{5,20})\/?(?:[?#].*)?$/.exec(m.permalink);
      if(!match||m.username?.toLowerCase()!==profile){incomplete=true;continue;}
      const image=item=>item.media_type==="VIDEO"?item.thumbnail_url:item.media_url;
      const images=(m.children?.data||[]).map(image).filter(Boolean);
      if(m.children?.incomplete||m.children?.paging?.next)incomplete=true;
      batch.push({code:match[2],caption:{text:m.caption||""},imageURL:image(m)||images[0],images,
        timestamp:Date.parse(m.timestamp)/1000,sourceURL:"https://www.instagram.com/"+(match[1]==="tv"?"p":match[1])+"/"+match[2]+"/"});
    }
    if(!data.paging?.next)break;
    after=data.paging?.cursors?.after;
    if(!after||typeof after!=="string"||seen.has(after))throw Error("Incomplete Instagram pagination");
    seen.add(after);
  }
  const posts=merged([batch]);
  if(!posts.length)throw Error("No GRL records");
  return {connected:true,pages:seen.size+1,posts,renewalPending,incomplete};
}
async function accountMedia(token,read=fetch){
  const result=await allPages(async after=>{
    const u=new URL("https://graph.instagram.com/v27.0/me/media");
    u.search=new URLSearchParams({fields:"username,caption,permalink,media_type,media_url,thumbnail_url,timestamp,children.limit(50){media_type,media_url,thumbnail_url}",limit:"100",...(after?{after}:{})});
    const res=await read(u,{headers:{authorization:"Bearer "+token},redirect:"error",signal:AbortSignal.timeout(20000)});
    if(!res.ok)throw Error("Instagram account feed unavailable");
    return res.json();
  });
  if(result.incomplete)throw Error("Partial Instagram account response");
  return result.posts;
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
module.exports={allPages,readEmbed,publicEmbed,accountMedia,merged};
