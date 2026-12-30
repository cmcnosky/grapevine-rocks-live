"use strict";
// The independent backup and GitHub publisher may only merge their respective data files.
// Compare its current GitHub SHA before writing. Nothing from a local checkout
// or from the owner's catalog can be included in the commit.
const {execFileSync}=require("node:child_process");
const gary=require("../../gary-feed.js");
const fs=require("node:fs");
const repo="repos/cmcnosky/grapevine-rocks-live/";

function api(args,input){
  return execFileSync("gh",["api",...args],{encoding:"utf8",timeout:28000,input,stdio:["pipe","pipe","pipe"]});
}
function update(rows,request=api,crew=false){
  const endpoint=repo+"contents/"+(crew?"crew-posts.json":"gary-posts.json");
  const {merge}=crew?require("../../crew-feed.js"):gary;
  if(!Array.isArray(rows)||rows.length>(crew?175:120))throw Error("Unexpected rows");
  for(let attempt=0;attempt<2;attempt++){
    const result=JSON.parse(request([endpoint+"?ref=main"]));
    const old=JSON.parse(Buffer.from(result.content,"base64"));
    if(!Array.isArray(old)||merge(old,[]).length!==old.length)throw Error("Unexpected live feed");
    const next=merge(old,rows);
    if(JSON.stringify(next)===JSON.stringify(old))return false;
    const content=Buffer.from(JSON.stringify(next,null,2)+"\n").toString("base64");
    try{
      request(["--method","PUT",endpoint,"--input","-"],JSON.stringify({
        message:crew?"Refresh public GRL crew credits":"Update public links from Gary’s music pages",sha:result.sha,content,branch:"main"
      }));
      return true;
    }catch{if(attempt)throw Error("Could not merge new posts")}
  }
}
if(require.main===module){
  try{
    const batch=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
    const changed=update(batch,api,process.argv[3]==="--crew");
    console.log(changed?"Published new public links":"Post links already current");
    // Normal Mac pushes trigger Pages. Workflow tokens need an explicit build.
    if(changed&&process.env.GITHUB_ACTIONS==="true")api(["--method","POST",repo+"pages/builds","--silent"]);
  }catch{console.error("Could not complete feed publication. Check the live file and Pages build.");process.exitCode=1}
}
module.exports={update};
