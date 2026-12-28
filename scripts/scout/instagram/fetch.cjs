"use strict";
// Separate preflight. The browser and poster reader never receive the
// collector credential. Only a temporary, private batch crosses this boundary.
const fs=require("node:fs");
const {allPages}=require("./feed.cjs");
const endpoint="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/imports/instagram";
async function pull(key,read=fetch){
  if(!/^[0-9a-f]{64}$/.test(key))throw Error("Missing collector credential");
  const start=Date.now();
  return allPages(async after=>{
    if(Date.now()-start>150000)throw Error("Incomplete Instagram scan");
    const r=await read(endpoint,{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},
      redirect:"error",body:JSON.stringify({after}),signal:AbortSignal.timeout(25000)});
    if(!r.ok)throw Error("Provider failed");
    return r.json();
  });
}
if(require.main===module){
  pull(process.env.GRL_SCOUT_KEY?.trim()).catch(()=>({failed:true})).then(batch=>{
    fs.writeFileSync(process.argv[2],JSON.stringify(batch),{mode:0o600,flag:"wx"});
    if(batch.failed||batch.incomplete||batch.renewalPending)console.warn("::warning::Instagram account sync incomplete or renewal pending. Retrying on the next scan.");
    if(!batch.connected&&!batch.failed)console.log("Instagram account not linked. Public coverage only.");
  }).catch(()=>{console.error("Instagram batch unavailable.");process.exitCode=1});
}
module.exports={pull};
