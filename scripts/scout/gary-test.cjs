"use strict";
const assert=require("node:assert/strict");
const {accounts,merge,link}=require("../../gary-feed.js");
const {instagram,facebook,headline}=require("./gary.cjs");
const current=require("../../gary-posts.json");
assert.deepEqual(merge(current,[]),current);
const saved=current.slice(0,8);
const now=Math.floor(Date.now()/1000);
const g="shotsfromgary";
function grid(user,owner,privacy=false){
  const m={owner:{username:owner},is_video:false,shortcode:"TESTpost001",taken_at_timestamp:now,
    edge_media_to_caption:{edges:[{node:{text:"No tags needed. Next sentence."}}]}};
  return JSON.stringify({contextJSON:JSON.stringify({context:{username:user,is_private:privacy,graphql_media:[{shortcode_media:m}]}})});
}
for(const invalid of [grid(g,"someone"),grid("someone",g),grid(g,g,true),""])assert.deepEqual(instagram(invalid),[]);
const ig=instagram(grid(g,g));
assert.equal(ig[0].title,"No tags needed.");
assert.equal(link(ig[0]),"https://www.instagram.com/p/TESTpost001/");
assert.equal(link({...ig[0],code:"../a"}),"");
assert.equal(link({...ig[0],source:"constructor"}),"");
const records=[];
for (const source of ["shots","tolberts"]){
  const {id,name}=accounts[source];
  const href="https://www.facebook.com/permalink.php?story_fbid=123456789012345&id="+id;
  const story={stamp:"February 10, 2027 1:10 AM UTC",href,heading:name,message:"A show at the club."};
  const valid=facebook(source,[story]);
  assert.equal(link(valid[0]),href);
  assert.equal(valid[0].published,Date.parse("2027-02-10T01:10:00Z")/1000);
  for(const path of ["posts/pfbid02rD4iZL0AbCdEfg", "videos/123456788888121"]){
    const url="https://www.facebook.com/"+id+"/"+path+"/";
    assert.equal(link(facebook(source,[{...story,href:url+"?tracking=ignore"}])[0]),url);
    assert.deepEqual(facebook(source,[{...story,href:url.replace(id,"55555")}]),[]);
  }
  valid[0].published=now-90;
  records.push(...valid);
  for(const bad of [{href:href.replace(id,"123")},{href:href.replace(".com/",".com.bad/")},{heading:name+" updated their profile picture."},{stamp:"unknown"}]){
    assert.equal(merge([],facebook(source,[{...story,...bad}]),now).length,0);
  }
}
assert.equal(headline("","New photo"),"New photo");
assert.deepEqual(merge(saved,[]),saved);
const all=merge(saved,[...ig,...records,...records],now);
assert.equal(all.length,saved.length+3);
assert.ok(all.some(row=>row.code===ig[0].code));
assert.deepEqual(merge(all,[],now),all);
assert.deepEqual(merge(all,ig,now),all);
assert.equal(merge([],[{...ig[0],published:now+400}],now).length,0);
assert.equal(merge([],[{...ig[0],url:"https://bad.test",token:"test"}],now)[0].token,undefined);
console.log("Gary: public authors, untagged photos, both page IDs, dates, duplicates and outage recovery passed");
const {update}=require("./gary-publish.cjs");
let db=saved,writes=0;
const request=(args,body)=>{
  if(!body)return JSON.stringify({content:Buffer.from(JSON.stringify(db)).toString('base64'),sha:'expected'});
  assert.ok(args.includes("repos/cmcnosky/grapevine-rocks-live/contents/gary-posts.json"));
  const change=JSON.parse(body);
  assert.equal(change.sha,"expected");
  assert.equal(change.branch,"main");
  if(++writes===1){db=merge(saved,records,now);throw Error("concurrent update")}
  db=JSON.parse(Buffer.from(change.content,"base64"));
};
const post={...ig[0],published:Math.floor(Date.now()/1000)};

assert.equal(update([post],request),true);
assert.equal(db.length,saved.length+3);
assert.equal(update([post],request),false);
assert.equal(update([],request),false);
assert.equal(writes,2);
console.log("Gary: simulated concurrent publication, repeat scan and empty scan passed");
