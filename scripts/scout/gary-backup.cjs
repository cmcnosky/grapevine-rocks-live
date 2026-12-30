"use strict";
// Independent reader for the Mac. Run the installed, reviewed files only.
// The collector has no need for publishing credentials or a logged-in browser.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"grl-gary-"));
const batch=path.join(temp,"links.json");
const {PATH,NODE_PATH,HOME,TMPDIR}=process.env;
console.log(new Date().toISOString(),"Checking Gary’s public posts");
try{
  execFileSync(process.execPath,[path.join(__dirname,"gary.cjs"),"collect",batch],
    {timeout:230000,stdio:"inherit",env:{PATH,NODE_PATH,HOME,TMPDIR}});
  execFileSync(process.execPath,[path.join(__dirname,"gary-publish.cjs"),batch],
    {timeout:125000,stdio:"inherit"});
}catch{
  console.error("Gary’s post check failed. Retrying on the next interval.");
  process.exitCode=1;
}finally{fs.rmSync(temp,{recursive:true,force:true})}
