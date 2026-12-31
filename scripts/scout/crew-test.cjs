"use strict";
const assert=require("node:assert/strict");
const {accounts,platform,credits,post,merge,stories}=require("../../crew-feed.js");
const {update}=require("./gary-publish.cjs");
const {profileRows,original,collect}=require("./crew.cjs");
const t=1750000000;
const url="https://www.instagram.com/reel/GRLTest_123/";
const fixture=(id,text,owner=accounts.melissa)=>({shortcode_media:{
  owner:{username:owner},is_video:true,shortcode:id,taken_at_timestamp:t,
  edge_media_to_caption:{edges:[{node:{text}}]}
}});
const embed=(username,media,is_private=false)=>JSON.stringify({contextJSON:JSON.stringify({
  context:{username,is_private,graphql_media:media}
})});
const media=[
  fixture("GRLTest_123","Local band at the café #GrapevineRocksLive"),
  fixture("Personal_12","A birthday party at home"),
  fixture("Wrong_user1","#MelissaOnMain","elsewhere")
];
const profile=embed(accounts.melissa,media);
const batch=profileRows("melissa",profile).rows;
assert.deepEqual(batch,[{url,published:t,title:"Local band at the café",by:["melissa"]}]);
assert.equal(profileRows("lauren",profile).rows.length,0);
assert.equal(profileRows("melissa",embed(accounts.melissa,media,true)).rows.length,0);
assert.deepEqual(credits("Incognito! Melissa caught the action with backup from Elexis."),["melissa","elexis"]);
assert.deepEqual(credits("Video by Melissa and Gary"),["gary","melissa"]);
assert.deepEqual(credits("Chris Eric at the bar with Gary Jones and Kelly Smith."),[]);
assert.deepEqual(credits("@melissabass2 #PartyLikeKelly #LateNightLauren"),["kelly","lauren","melissa"]);
assert.deepEqual(credits("From Jaime. Site by Chris McNosky"),["jaime","chris"]);
assert.deepEqual(credits("Photos from @shotsfromgary"),["gary"]);
assert.equal(platform(url+"?redirect=evil"),"");
assert.equal(platform(url.replace("instagram.com","instagram.com.example.com")),"");
assert.equal(platform("https://www.tiktok.com/@other/video/1234567890123456789"),"");
const caption=url+'<span class="UsernameText">grapevinerockslive</span>'+
  '<a class="CollabAvatar" href="https://www.instagram.com/wheelerkelly/"></a>'+
  '<div class="Caption">grapevinerockslive New at the lake! #LateNightLauren</div>';
const link=original(url,t,caption);
assert.deepEqual(link.by,["kelly","lauren"]);
assert.equal(original(url,t,caption.replace("grapevinerockslive","other")),undefined);
assert.equal(original(url+"wrong",t,caption),undefined);
const merged=merge(batch,[link,link,null,{...link,url:"javascript:alert(1)"},{...link,published:t+800,url:url.replace("123","456")}],t);
assert.equal(merged.length,1);
assert.deepEqual(merged[0].by,["kelly","lauren","melissa"]);
assert.deepEqual(merge(merged,batch),merged);
assert.deepEqual(stories(merged,"melissa",["GRLTest_123"]),[]);
assert.equal(stories(merged,"chris").length,0);
const first=post(url,t,"#MelissaOnMain Another night out at the local music club");
assert.equal(platform("https://www.threads.com/@grapevinerockslive/post/TESTcode"),"");
const cross={...first,url:"https://www.facebook.com/GrapevineRocksLive/posts/TESTcode",published:t+15};
assert.deepEqual(stories([cross,first],"melissa"),[first]);
const saved=require("../../crew-posts.json");
assert.deepEqual(merge(saved,[]),saved);
let database=[],writes=0;
function request(args,body){
  assert(args.some(arg=>arg.split("?")[0]==="repos/cmcnosky/grapevine-rocks-live/contents/crew-posts.json"));
  if(!body)return JSON.stringify({content:Buffer.from(JSON.stringify(database)).toString("base64"),sha:String(writes)});
  const data=JSON.parse(body);
  assert.equal(data.branch,"main");
  assert.equal(data.sha,String(writes));
  if(++writes===1){database=[link];throw Error("Concurrent change")}
  database=JSON.parse(Buffer.from(data.content,"base64"));
}
assert.equal(update(batch,request,true),true);
assert.equal(writes,2);
assert.deepEqual(database[0].by,merged[0].by);
assert.equal(update(batch,request,true),false);
assert.equal(update([],request,true),false);
assert.equal(writes,2);
(async()=>{
  const partial=await collect(async path=>{
    if(path.endsWith("dispatch.json"))return JSON.stringify({posts:[{url,published:t,label:"Live at the lake"}]});
    if(path===url+"embed/captioned/")return caption;
    throw Error("Offline");
  },[],()=>{});
  assert.deepEqual(partial,[link]);
  await assert.rejects(collect(async()=>{throw Error("Offline")},[],()=>{}),/No public sources/);
  console.log("Crew tests passed · collaborators, private feeds, bad URLs, shared posts, partial / total outages, concurrent writes and deduplication");
})().catch(e=>{console.error(e);process.exitCode=1});
