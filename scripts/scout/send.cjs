"use strict";
const fs = require("node:fs");
const endpoint = "https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/imports/scan";
async function submit(file) {
  const key=process.env.GRL_SCOUT_KEY?.trim();
  if(!/^[a-f0-9]{64}$/.test(key))throw Error("Missing collector access");
  const body=fs.readFileSync(file,"utf8");
  const {items,checks}=JSON.parse(body);
  if(!checks.length||!Array.isArray(items))throw Error("Missing source report");
  for(let attempt=1;attempt<=3;attempt++){
    const res=await fetch(endpoint,{method:"POST",redirect:"error",headers:{
      "Content-Type":"application/json",Authorization:"Bearer "+key
    },signal:AbortSignal.timeout(35000),body}).catch(()=>null);
    if(res?.ok){
      const data=await res.json();
      if(!Number.isInteger(data.accepted))throw Error("Missing receipt");
      console.log("Private inbox received %d suggestions. %d skipped.",data.accepted,data.skipped);
      if(!items.length) {
        console.error("Incomplete scan. Check Show inbox for the source report.");
        process.exitCode=1;
      } else if(checks.some(c=>c.status==="error"&&/instagram/i.test(c.name))) {
        console.warn("::warning::Instagram needs a second check. Source alert saved in the private inbox.");
        if (!process.env.GITHUB_ACTIONS) process.exitCode=1;
      }
      return;
    }
    if(res && res.status<500 && ![409,429].includes(res.status))break;
    if(attempt<3) await new Promise(r=>setTimeout(r,3000*attempt));
  }
  throw Error("Inbox unavailable");
}
submit(process.argv[2]).catch(()=>{console.error("No inbox receipt. Check service availability and collector access.");process.exitCode=1;});
