"use strict";
// Independent reader for the Mac. Run the installed, reviewed files only.
// The collector has no need for publishing credentials or a logged-in browser.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"grl-crew-"));
const batch=path.join(temp,"links.json");
const {PATH,NODE_PATH,HOME,TMPDIR}=process.env;
console.log(new Date().toISOString(),"Checking public GRL credits");
try{
  execFileSync(process.execPath,[path.join(__dirname,"crew.cjs"),batch],
    {timeout:230000,stdio:"inherit",env:{PATH,NODE_PATH,HOME,TMPDIR}});
  execFileSync(process.execPath,[path.join(__dirname,"gary-publish.cjs"),batch,"--crew"],
    {timeout:125000,stdio:"inherit"});
}catch{
  console.error("GRL crew post check failed. Retrying on the next interval.");
  process.exitCode=1;
}finally{fs.rmSync(temp,{recursive:true,force:true})}
