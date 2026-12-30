"use strict";
// The independent backup and GitHub publisher may only merge this data file.
// Compare its current GitHub SHA before writing. Nothing from a local checkout
// or from the owner's catalog can be included in the commit.
const {execFileSync}=require("node:child_process");
const {merge}=require("../../gary-feed.js");
const fs=require("node:fs");
const repo="repos/cmcnosky/grapevine-rocks-live/";
const endpoint=repo+"contents/gary-posts.json";
function api(args,input){
  return execFileSync("gh",["api",...args],{encoding:"utf8",timeout:28000,input,stdio:["pipe","pipe","pipe"]});
}
function update(rows,request=api){
  if(!Array.isArray(rows)||rows.length>120)throw Error("Unexpected rows");
  for(let attempt=0;attempt<2;attempt++){
    const result=JSON.parse(request([endpoint+"?ref=main"]));
    const old=JSON.parse(Buffer.from(result.content,"base64"));
    if(!Array.isArray(old)||merge(old,[]).length!==old.length)throw Error("Unexpected live feed");
    const next=merge(old,rows);
    if(JSON.stringify(next)===JSON.stringify(old))return false;
    const content=Buffer.from(JSON.stringify(next,null,2)+"\n").toString("base64");
    try{
      request(["--method","PUT",endpoint,"--input","-"],JSON.stringify({
        message:"Update public links from Gary’s music pages",sha:result.sha,content,branch:"main"
      }));
      return true;
    }catch{if(attempt)throw Error("Could not merge Gary’s posts")}
  }
}
if(require.main===module){
  try{
    const batch=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
    const changed=update(batch);
    console.log(changed?"Published new Gary links":"Gary links already current");
    // Normal Mac pushes trigger Pages. Workflow tokens need an explicit build.
    if(changed&&process.env.GITHUB_ACTIONS==="true")api(["--method","POST",repo+"pages/builds","--silent"]);
  }catch{console.error("Could not complete Gary’s feed publication. Check the live file and Pages build.");process.exitCode=1}
}
module.exports={update};
