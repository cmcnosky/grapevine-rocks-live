"use strict";
// Invoke from a private installation on a Mac with Chrome, Node and Tesseract.
// The source reader has no write access. Each sender has a separate scoped key.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {execFileSync}=require("node:child_process");
const app=path.join(os.homedir(),"Library","Application Support","Grapevine Rocks Live");
const endpoint="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/imports/status";
async function main(){
  const flags=process.argv.slice(2);
  if(flags.some(f=>!["--force","--inbox-only"].includes(f)))throw Error("Unsupported backup option");
  const inboxOnly=flags.includes("--inbox-only");
  const key=fs.readFileSync(path.join(app,"scout.key"),"utf8").trim();
  const status=await fetch(endpoint,{method:"POST",headers:{Authorization:"Bearer "+key},
    redirect:"error",signal:AbortSignal.timeout(20000)}).catch(()=>null);
  const {instagramAt,scannedAt}=status?.ok?await status.json().catch(()=>({})):{};
  // A recent cloud delivery can still have missed Instagram. Keep an independent
  // timestamp of public profile reads here, including reads with no new flyer.
  const marker=path.join(app,inboxOnly?"last-inbox-check":"last-profile-check");
  const localRead=fs.statSync(marker,{throwIfNoEntry:false})?.mtimeMs/1000||0;
  const now=Date.now()/1000;
  const calendarFresh=!flags.includes("--force") && scannedAt>now-12*60 && localRead>now-30*60 &&
      (instagramAt>now-30*60 || localRead>now-12*60);
  if(calendarFresh&&inboxOnly)return;
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),"grl-retry-"));
  const report=path.join(temp,"scan.json");
  const env={PATH:"/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin",HOME:os.homedir(),TMPDIR:os.tmpdir(),
    TZ:"America/Chicago",OMP_THREAD_LIMIT:"1"};
  const read=path.join(app,"guide-proof.json");
  const notes=path.join(app,"review-notes.json");
  try{
    const batch=path.join(temp,"grl-account.json");
    execFileSync(process.execPath,[path.join(__dirname,"instagram/fetch.cjs"),batch],{env:{...env,GRL_SCOUT_KEY:key},timeout:185000,stdio:"inherit"});
    // Deliver the public feed independently, even when a recent calendar scan
    // needs no retry or a venue later fails. The reader never sees a write key.
    let delivered=false;
    if(!inboxOnly){
      try{
        const output=path.join(temp,"posts.json");
        const reader=path.join(__dirname,"post-feed.cjs");
        execFileSync(process.execPath,[reader,"read",output,batch],{env,timeout:170000,stdio:"inherit"});
        const schedule=fs.readFileSync(path.join(app,"schedule.key"),"utf8").trim();
        execFileSync(process.execPath,[reader,"publish",output],{env:{...env,GRL_SCHEDULE_KEY:schedule},timeout:140000,stdio:"inherit"});
        delivered=true;
      }catch{
        console.error("Social delivery failed. The calendar collector will retry it.");
      }
      if(delivered&&calendarFresh){console.log("Calendar already current.");return}
    }
    execFileSync(process.execPath,[path.join(__dirname,"collect.cjs"),report],{env:{...env,GRL_INSTAGRAM_BATCH:batch,GRL_SEPARATE_FEED:delivered||inboxOnly?"1":"",
      GRL_REVIEW_NOTES:fs.existsSync(notes)?fs.readFileSync(notes,"utf8"):"",
      GRL_POSTER_PROOF:fs.existsSync(read)?fs.readFileSync(read,"utf8"):""},timeout:420000,stdio:"inherit"});
    const result=JSON.parse(fs.readFileSync(report,"utf8"));
    if(!result.items.length)throw Error("No data");
    // A private scan can discover a show before a publisher runs. Its
    // success criterion is the inbox receipt, never the public catalog.
    const steps=[["send.cjs",{GRL_SCOUT_KEY:key}]];
    if(!inboxOnly){
      const schedule=fs.readFileSync(path.join(app,"schedule.key"),"utf8").trim();
      steps.unshift(["refresh.cjs",{GRL_SCHEDULE_KEY:schedule}]);
      steps.push(["audit.cjs",{}]);
    }
    const failed=[];
    for(const [script,secret] of steps){
      try{execFileSync(process.execPath,[path.join(__dirname,script),report],{env:{...env,...secret},timeout:140000,stdio:"inherit"});}
      catch{failed.push(script);}
    }
    if(failed.length){console.error("Check source or delivery status for "+failed.join(", "));process.exitCode=1;}
    if(!failed.length&&result.checks.some(c=>c.name==="GRL Instagram"&&c.status!=="error"))
      fs.writeFileSync(marker,new Date().toISOString(),{mode:0o600});

  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
main().catch(()=>{console.error("Backup collection did not complete. Check the private source report.");process.exitCode=1;});
