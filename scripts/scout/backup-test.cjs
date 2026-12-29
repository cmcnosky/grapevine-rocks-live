"use strict";
// Run the installed entry point in a disposable home with no real keys,
// network access or publishing service. Assert the child job sequence.
const assert=require("node:assert/strict");
const {spawnSync}=require("node:child_process");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"grl-backup-test-"));
const app=path.join(temp,"Library","Application Support","Grapevine Rocks Live");
const batch=path.join(temp,"scout");
const run=(...args)=>spawnSync(process.execPath,["--require",path.join(temp,"offline.cjs"),path.join(batch,"backup.cjs"),...args],
  {encoding:"utf8",env:{HOME:temp,TMPDIR:temp,PATH:process.env.PATH}});
try{
  fs.mkdirSync(app,{recursive:true});
  fs.mkdirSync(path.join(batch,"instagram"),{recursive:true});
  fs.copyFileSync(path.join(__dirname,"backup.cjs"),path.join(batch,"backup.cjs"));
  fs.writeFileSync(path.join(temp,"offline.cjs"),'global.fetch=async()=>Response.json({scannedAt:Date.now()/1000,instagramAt:Date.now()/1000});');
  fs.writeFileSync(path.join(app,"scout.key"),"test-inbox");
  fs.writeFileSync(path.join(batch,"post-feed.cjs"),[
    'const stage=process.argv[2];',
    'if(process.env.GRL_SCOUT_KEY||!!process.env.GRL_SCHEDULE_KEY!==(stage==="publish"))process.exit(2);',
    'console.log("child","social-"+stage);'
  ].join("\n"));
  for(const name of ["instagram/fetch","collect","send","refresh","audit"]){
    fs.writeFileSync(path.join(batch,name+".cjs"),[
      'console.log("child",' + JSON.stringify(name) + ');',
      'if(process.env.GRL_SCHEDULE_KEY && !__filename.endsWith("refresh.cjs"))process.exit(2);',
      'if(__filename.endsWith("collect.cjs"))require("node:fs").writeFileSync(process.argv[2],JSON.stringify({items:[{}],checks:[{name:"GRL Instagram",status:"ok"}]}));'
    ].join("\n"));
  }
  const launches=result=>result.stdout.trim().split("\n").filter(x=>x.startsWith("child ")).map(x=>x.slice(6));
  const inbox=run("--inbox-only","--force");
  assert.equal(inbox.status,0,inbox.stderr);
  assert.deepEqual(launches(inbox),["instagram/fetch","collect","send"]);
  assert.deepEqual(launches(run("--inbox-only")),[]);
  assert(!fs.existsSync(path.join(app,"last-profile-check")));
  fs.writeFileSync(path.join(app,"schedule.key"),"test-publishing");
  const published=run();
  assert.equal(published.status,0,published.stderr);
  const social=["instagram/fetch","social-read","social-publish"];
  assert.deepEqual(launches(published),[...social,"collect","refresh","send","audit"]);
  assert.deepEqual(launches(run()),social);
  fs.writeFileSync(path.join(batch,"post-feed.cjs"),"process.exit(1);");
  assert.deepEqual(launches(run()),["instagram/fetch","collect","refresh","send","audit"]);
  assert.notEqual(run("--inbox-onyl").status,0);
  fs.writeFileSync(path.join(batch,"send.cjs"),"process.exit(1);");
  assert.notEqual(run("--inbox-only","--force").status,0);
  console.log("Private-only delivery, publishing isolation, freshness and failure handling passed.");
}finally{fs.rmSync(temp,{recursive:true,force:true})}
