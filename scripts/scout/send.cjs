"use strict";
const fs = require("node:fs");
const endpoint = "https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/imports/scan";
async function submit(file) {
  const key=process.env.GRL_SCOUT_KEY?.trim();
  if(!/^[a-f0-9]{64}$/.test(key))throw Error("Missing collector access");
  const {dispatch,...inbox}=JSON.parse(fs.readFileSync(file,"utf8"));const body=JSON.stringify(inbox);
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
      const registry=require("./venues/index.cjs").SOURCE_REGISTRY;
      const calendars=registry.filter(v=>checks.some(c=>c.name===v.name)).length;
      const errors=checks.filter(c=>c.status==="error").length;
      const social=checks.find(c=>c.name==="GRL Instagram");
      const coverage=!social || social.status==="error" ? "Unavailable" :
        checks.some(c=>c.name==="GRL guide on Instagram" && c.status==="ok") ? "Guide read" : "Posts read, no current guide detected";
      const union=data.coverage?.public24h,nap=data.coverage?.napoli;
      const napAge=nap?Math.max(0,Math.floor((data.scannedAt-nap.at)/60)):Infinity;
      if(inbox.napoliNeedsPosts&&nap?.combined&&napAge<35){
        const venue=checks.find(c=>c.name==="Napoli’s Italian Restaurant");
        if(venue?.status==="review"){
          venue.status="ok";
          // Pass only the combined check to the local audit. Leave every
          // listing exactly as collected and never touch publishing evidence.
          const report=JSON.parse(body);
          report.checks=checks;
          if(dispatch)report.dispatch=dispatch;
          fs.writeFileSync(file,JSON.stringify(report),{mode:0o600});
        }
      }
      const lines=[];
      if(union&&social?.message.includes("Public sample only."))lines.push("Instagram public captions checked across both readers in the past 24 hours: "+union+".");
      if(nap)lines.push("Napoli’s most recent successful social read: "+napAge+" min ago. "+nap.count+" posts, latest "+nap.latest+".");
      for(const line of lines)console.log(line);
      if(checks.some(c=>c.name==="Napoli’s Italian Restaurant"&&c.message.includes("post mirror unavailable"))&&napAge>=60)
        console.warn("::warning::Napoli’s supplemental social feed has no successful read in the last hour. See the separate calendar result.");
      const summary=[
        "## Private inbox receipt", "",
        "Suggestions accepted: "+data.accepted+" · Skipped: "+data.skipped,
        "Calendar reports: "+calendars+"/"+registry.length+" · Source failures: "+errors,
        "Instagram: "+coverage,...lines,
        "Incomplete source checks: "+checks.filter(c=>c.status==="review").length,
        "Public schedule updates have a separate receipt.", ""
      ].join("\n\n");
      if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
      if(!social||social.status!=="ok"||checks.some(c=>c.name==="GRL guide on Instagram"&&c.status!=="ok"))
        console.warn("::warning::Instagram: "+coverage+". Check the source report.");
      else console.log("Instagram: "+coverage+".");
      if(!items.length || !data.accepted || data.skipped || calendars!==registry.length || !social) {
        console.error("Incomplete scan. Check Show inbox for the source report.");
        process.exitCode=1;
      } else if(errors) {
        console.warn("::warning::Delivery confirmed, but "+errors+" sources were unavailable. Retry on the next scan.");
        if(!process.env.GITHUB_ACTIONS) process.exitCode=1;
      }
      return;
    }
    if(res && res.status<500 && ![409,429].includes(res.status))break;
    if(attempt<3) await new Promise(r=>setTimeout(r,3000*attempt));
  }
  throw Error("Inbox unavailable");
}
submit(process.argv[2]).catch(()=>{console.error("No inbox receipt. Check service availability and collector access.");process.exitCode=1;});
