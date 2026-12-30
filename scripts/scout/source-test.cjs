"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {allPages}=require("./instagram/feed.cjs");
const {pull}=require("./instagram/fetch.cjs");
const {collect}=require("./instagram/index.cjs");
const {calendar,place,napolis}=require("./napolis.cjs");
const {update}=require("./refresh.cjs");
const date="2026-12-28";
const metadata={name:"Napolis Italian Kitchen & Market","@type":"Place",url:place,sameAs:"https://www.napolisgrapevine.com/",address:{addressLocality:"Grapevine",addressRegion:"TX",postalCode:"76051"}};
const html='<script type="application/ld+json">'+JSON.stringify(metadata)+'</script>309 S Main Street, Grapevine, TX 76051';
const empty=html+" Nothing is listed right now";
const slot="BEGIN:VEVENT\nSUMMARY:Local Band LIVE at Napoli's\nDTSTART:20270103T013000Z\nDTEND:20270103T033000Z\nSTATUS:CONFIRMED\nLOCATION:309 S Main St.\\, Grapevine\\, TX\\, 76051\nURL:https://suumer.com/events?test#outing-listing-test-2027-01-02\nEND:VEVENT\n";
const ics=s=>"BEGIN:VCALENDAR\nVERSION:2.0\nX-WR-CALNAME:Napolis Italian Kitchen & Market\n"+s+"END:VCALENDAR";
assert.deepEqual(calendar(ics(slot.replace("suumer.com","suumer.dev")),html.replace("suumer.com","suumer.dev"),date),calendar(ics(slot),html,date));
assert(!calendar(ics(slot.replace("suumer.com","suumer.dev.example.org")),html,date)[0].evidence);
assert.throws(()=>calendar(ics(""),html,date));
assert.throws(()=>calendar(ics(slot),html.replace("309","310"),date));
assert.throws(()=>calendar(ics(slot.replace("309","310")),html,date));
assert.deepEqual(calendar(ics(""),empty,date),[]);
assert.deepEqual(calendar(ics(slot.replace("at Napoli","near Napoli")),html,date),[]);
assert.deepEqual(calendar(ics(slot.replace("Local Band","Giving Machine")),html,date),[]);
const row=calendar(ics(slot),html,date)[0];
assert.equal(row.time,"19:30");assert.equal(row.endTime,"21:30");assert.equal(row.date,"2027-01-02");
const catalog={edition:{startDate:date,endDate:date},venues:[{name:"Napoli’s Italian Restaurant",id:"napolis"}],shows:[]};
const published=update(catalog,{items:[row]},date);
assert.equal(published.shows.length,1);assert.equal(update(published,{items:[row]},date),null);
assert.equal(update(catalog,{items:calendar(ics(slot.replace("CONFIRMED","CANCELLED")),html,date)},date),null);
assert.equal(update(catalog,{items:[{...row,date:"2027-01-05"}]},date),null);
async function test(){
  console.log("Starting simulated source checks (fixtures only).");
  const venueCheck={name:catalog.venues[0].name,status:"review"};
  const report={checks:[venueCheck],items:[]};
  const samplePosts="Napoli's Italian Kitchen & Market 117200317567 309 S Main Street #100 <article><h5>12/23/2026</h5><p>Christmas menu</p></article>";
  await napolis(report,date,async url=>url===place?empty:url.endsWith(".ics")?ics(""):samplePosts);
  assert.equal(venueCheck.status,"ok");assert.match(venueCheck.message,/1 public restaurant updates/);
  const partial={checks:[{...venueCheck,status:"review"}],items:[]};
  const noPosts=async url=>url===place?empty:url.endsWith(".ics")?ics(""):"";
  await napolis(partial,date,noPosts);
  assert(partial.napoliNeedsPosts);assert.equal(partial.checks[0].status,"review");
  const pending={checks:[{...venueCheck,status:"review"}],items:[{venueId:"napolis",date,notes:"Pending"}]};
  await napolis(pending,date,noPosts);assert(!pending.napoliNeedsPosts);
  const failed={...venueCheck,status:"review"};
  await napolis({checks:[failed],items:[]},date,async()=>"bad response");
  assert.equal(failed.status,"review");
  const key="d".repeat(64);
  const mock=async (url,options)=>{
    assert.equal(url,"https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/imports/instagram");
    assert.equal(options.headers.Authorization,"Bearer "+key);
    assert.equal(options.redirect,"error");
    const i=Number(JSON.parse(options.body).after);
    const data=Array.from({length:100},(_,j)=>({username:"grapevinerockslive",
      permalink:"https://www.instagram.com/"+(j%2?"p":"reel")+"/post"+(100*i+j)+"/",
      caption:i===4&&j===99?"Jan 2, 2027 | Local Duo at Napoli’s | 7 PM":i===1&&j===2?"Music guide December 28-31":"",
      media_type:j%2?"IMAGE":"VIDEO",timestamp:i===4&&j===99?"2026-12-27T10:00:00Z":"2025-12-25T10:00:00Z",
      thumbnail_url:"https://cdninstagram.com/thumb",media_url:"https://cdninstagram.com/photo",
      children:{data:j===1?Array.from({length:20},(_,n)=>({media_type:"IMAGE",media_url:"https://cdninstagram.com/"+n})):[]}}));
    return Response.json({connected:true,data,paging:i===4?null:{next:"https://untrusted.invalid",cursors:{after:String(i+1)}}});
  };
  const batch=await pull(key,mock);
  assert.equal(batch.pages,5);assert.equal(batch.posts.length,500);assert.equal(batch.posts[1].images.length,20);
  assert(!JSON.stringify(batch).includes(key));
  assert.equal(batch.posts[0].imageURL,"https://cdninstagram.com/thumb");
  await assert.rejects(allPages(async()=>({data:[],paging:{next:true,cursors:{after:"repeat"}}})));
  await assert.rejects(allPages(async()=>({data:[],paging:{next:true}})));
  await assert.rejects(pull(key,async()=>new Response("",{status:401})));
  assert.deepEqual(await allPages(async()=>({connected:false})),{connected:false});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"grl-account-test-"));
  try{
    const file=path.join(dir,"batch.json");
    fs.writeFileSync(file,JSON.stringify(batch),{mode:0o600});
    process.env.GRL_INSTAGRAM_BATCH=file;
    const data=await collect({catalog,today:date,cacheDir:dir});
    assert(!fs.existsSync(file));
    assert.equal(data.items.length,1);
    assert.equal(data.items[0].artist,"Local Duo");
    assert.equal(update(catalog,data,date).shows.length,1);
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
  console.log("Source tests passed with 500 simulated posts, five pages, 20 slides, retained dates, local time, adjacent venue and duplicate checks.");
}
test().catch(error=>{console.error(error);process.exitCode=1});
