"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const lib=require("./library.cjs"),{candidates}=require("./scan.cjs"),{apply}=require("./apply.cjs");
const {choose}=require("./frames.cjs");
const tests=[
 ["#TheRealBartendersOfGrapevine","real-bartenders"],["New episode of Late Night Lauren","late-night-lauren"],
 ["#ShotsFromGary","garys-rock-run"],["Gary’s Rock Run","garys-rock-run"],["#MelissaOnMain","melissa-on-main"],
 ["Kelly Wheeler","party-like-kelly"],["#PartyLikeKel","party-like-kelly"],["#BandOfTheMonth","band-of-the-month"]
];
for(const [text,id] of tests)assert.deepEqual(lib.classify(text),[{id,extra:false}]);
assert.equal(lib.classify("#ShotsFromGary #MelissaOnMain").length,2);
for(const caption of ["A local band.", "Live music guide from Gary's Rock Run","Nominations open! Send us your nominations #BandOfTheMonth"])assert.deepEqual(lib.classify(caption),[]);
for(const caption of ["Coming soon #LateNightLauren","Our girl Lauren shared this video #LateNightLauren","The Real Bartenders of Grapevine trailer"])assert.equal(lib.classify(caption)[0].extra,true);
const now=Date.parse("2027-01-13T03:14Z")/1000;
assert.equal(lib.localDay(now),"2027-01-12");
const p={url:"https://www.instagram.com/reel/Dtestpost99/",published:now,caption:"#LateNightLauren"};
const found=candidates([p,p,{...p,url:p.url.replace("instagram","bogus")}],[p],{},new Set(),now);
assert.equal(found.length,1);
assert.equal(candidates([p],[],{},new Set(["Dtestpost99"]),now).length,0);
assert.equal(candidates([],[],{episodes:{"late-night-lauren":{...p,title:"Pinned"}}},new Set(),now)[0].title,"Pinned");
assert.ok(lib.read().every(row=>fs.existsSync(path.join(lib.posterDir,row.code+".jpg"))));
(async()=>{
  const source={width:720,height:1280,duration:124.8,grab:async at=>at};
  const best=await choose(source,async at=>at<30?null:{score:Math.abs(50-at)*-1,y:24});
  assert.ok(Math.abs(50-best.at)<2);assert.equal(await choose(source,async()=>null),undefined);
  const id="Dtestpost99",selection=lib.selection(id,source,best);
  assert.equal(selection.runtime,"2:05");
  assert.ok(selection.y>=0&&selection.y<24);
  const row={...selection,series:lib.classify(p.caption),title:"Tonight’s guest",date:lib.localDay(now),published:now};
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),"grl-posters-"));
  try{
    const photo=path.join(lib.posterDir,lib.read()[0].code+".jpg");
    // Exercise the actual release process in an isolated directory.
    for(const file of ["library.cjs","apply.cjs"]) {
      const dir=path.join(temp,"scripts/scout/tv");
      fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(__dirname,file),path.join(dir,file));
    }
    const target=require(path.join(temp,"scripts/scout/tv/library.cjs"));
    const build=require(path.join(temp,"scripts/scout/tv/apply.cjs")).apply;
    fs.copyFileSync(path.join(lib.root,"index.html"),path.join(temp,"index.html"));
    fs.mkdirSync(target.posterDir,{recursive:true});
    target.write([]);
    fs.writeFileSync(path.join(temp,"updates.json"),JSON.stringify([row,row]));
    fs.copyFileSync(photo,path.join(temp,id+".jpg"));
    build(temp);build(temp);
    assert.equal(target.read().length,1);
    assert.ok(fs.existsSync(path.join(target.posterDir,id+".jpg")));
    fs.writeFileSync(path.join(temp,"updates.json"),JSON.stringify([{...row,code:"../malformed"}]));
    assert.throws(()=>build(temp));
    assert.equal(target.read().length,1);
    console.log("PASS Six series, cross-posts, previews, missing frames, Central dates, duplicate scans and isolated publication.");
  }finally{fs.rmSync(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
