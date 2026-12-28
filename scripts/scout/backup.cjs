"use strict";
// Invoke from a private installation on a Mac with Chrome, Node and Tesseract.
// Only the sender receives the write key. No passwords and no browser session.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {execFileSync}=require("node:child_process");
const app=path.join(os.homedir(),"Library","Application Support","Grapevine Rocks Live");
const endpoint="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/imports/status";
async function main(){
  const key=fs.readFileSync(path.join(app,"scout.key"),"utf8").trim();
  const status=await fetch(endpoint,{method:"POST",headers:{Authorization:"Bearer "+key},
    redirect:"error",signal:AbortSignal.timeout(20000)});
  if(!status.ok)throw Error("Status unavailable");
  const {instagramAt,scannedAt}=await status.json();
  // A recent cloud delivery can still have missed Instagram. Keep an independent
  // timestamp of public profile reads here, including reads with no new flyer.
  const marker=path.join(app,"last-profile-check");
  const localRead=fs.statSync(marker,{throwIfNoEntry:false})?.mtimeMs/1000||0;
  const now=Date.now()/1000;
  if(!process.argv.includes("--force") && scannedAt>now-12*60 && localRead>now-30*60 &&
      (instagramAt>now-30*60 || localRead>now-12*60)) {
    console.log("Recent inbox delivery. No retry needed.");return;
  }
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),"grl-retry-"));
  const report=path.join(temp,"scan.json");
  const env={PATH:"/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin",HOME:os.homedir(),TMPDIR:os.tmpdir(),
    TZ:"America/Chicago",OMP_THREAD_LIMIT:"1"};
  const read=path.join(app,"guide-proof.json");
  const notes=path.join(app,"review-notes.json");
  try{
    execFileSync(process.execPath,[path.join(__dirname,"collect.cjs"),report],{env:{...env,
      GRL_REVIEW_NOTES:fs.existsSync(notes)?fs.readFileSync(notes,"utf8"):"",
      GRL_POSTER_PROOF:fs.existsSync(read)?fs.readFileSync(read,"utf8"):""},timeout:420000,stdio:"inherit"});
    const result=JSON.parse(fs.readFileSync(report,"utf8"));
    if(!result.items.length)throw Error("No data");
    execFileSync(process.execPath,[path.join(__dirname,"send.cjs"),report],{env:{...env,GRL_SCOUT_KEY:key},timeout:140000,stdio:"inherit"});
    if(result.checks.some(c=>c.name==="GRL Instagram"&&c.status!=="error"))
      fs.writeFileSync(marker,new Date().toISOString(),{mode:0o600});
    if(!result.checks.some(c=>c.name==="GRL guide on Instagram"))console.warn("Check the public Instagram profile for a new guide.");
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
main().catch(()=>{console.error("Backup collection did not complete. Check the private source report.");process.exitCode=1;});
