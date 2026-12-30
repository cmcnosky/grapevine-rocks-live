"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../../..");
const library=path.join(root,"tv-posts.js");
const posterDir=path.join(root,"assets/series/tv");
const names={
  "real-bartenders":/\b(?:the)?realbartenders(?:ofgrapevine)?\b|\breal bartenders(?: of grapevine)?\b/,
  "late-night-lauren":/\blate\s*night\s*lauren\b/,
  "garys-rock-run":/\bgary(?:s)?\s*rock\s*run\b|\bshots\s*from\s*gary\b|\bgary(?:s)? (?:was there|captured|filmed|caught|shared|behind the camera)\b/,
  "melissa-on-main":/\bmelissa\s*(?:on\s*main|rocks)\b|\bmelissa\s*bass2?\b|\bmelissa (?:was there|captured|filmed|caught|shared)\b/,
  "party-like-kelly":/\bparty\s*like\s*kel(?:ly)?\b|\bkelly\s*wheeler\b|\bwheelerkelly\b/,
  "band-of-the-month":/\b(?:grl)?band\s*of\s*the\s*month\b/,
};
const codes=/^[\w-]{5,20}$/;
function classify(text){
  const norm=String(text||"").normalize("NFKC").toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g," ").trim();
  if(/\b(?:live music guide|livemusicguide|weekly lineup|submit your band|send us your nominations)\b/.test(norm)&&
     !/\b(?:new episode|episode \d+)\b/.test(norm))return [];
  return Object.keys(names).filter(id=>names[id].test(norm)).map(id=>{
    const preview=/\b(?:sneak peek|trailer|teaser|coming soon|tune in tomorrow|premieres? (?:on|tomorrow)|behind the scenes|preview|throwback|watch the full episode)\b/.test(norm);
    const coverage=/\b(?:shared (?:this|these)|sharing these|on the dance floor|video by|shots from lauren|clips? from|was there (?:to|last)|captured by)\b/.test(norm);
    const episode=/\b(?:new episode|episode (?:\d+|one|two|three)|full episode|christmas episode|new installment)\b/.test(norm);
    return {id,extra:preview||(coverage&&!episode)};
  });
}
function titleOf(text){
  const line=text.replace(/\s*View all \d+ comments?[^]*$/i,"").replace(/#[\p{L}\d_]+/gu," ").replace(/https?:\/\/\S+/gi,"")
    .replace(/\s+/g," ").trim().match(/^.*?(?:[.!?](?=\s|$)|$)/u)?.[0]||"";
  return line.length>92?line.slice(0,90).replace(/\s+\S*$/,"")+"…":line;
}
function localDay(seconds){
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(seconds*1000);
}
function selection(code,source,sample){
  const seconds=Math.round(source.duration);
  // Move the face a little above centre for a square crop in the right-hand panel.
  const y=source.height>source.width?Math.round((sample.y*source.height-40*source.width)/(source.height-source.width)):50;
  return {code,at:sample.at,y:Math.max(0,Math.min(85,y)),runtime:Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")};
}
const prefix="// GRL TV episode stills. Updated by the social feed.\nwindow.GRLTVPosts = ";
function read(){
  const raw=fs.readFileSync(library,"utf8");
  if(!raw.startsWith(prefix))throw Error("Unexpected TV library");
  return JSON.parse(raw.slice(prefix.length).trim().replace(/;$/,""));
}
function valid(row){
  return codes.test(row.code)&&/^\d{1,4}:[0-5]\d$/.test(row.runtime)&&Number.isFinite(row.at)&&row.at>=0&&
    Number.isInteger(row.y)&&row.y>=0&&row.y<=100&&(!row.series||(
      Array.isArray(row.series)&&row.series.length>0&&row.series.every(s=>Object.hasOwn(names,s.id)&&typeof s.extra==="boolean")&&
      Number.isSafeInteger(row.published)&&row.published>0&&row.date===localDay(row.published)&&
      typeof row.title==="string"&&row.title.length>0&&row.title.length<=128));
}
function write(rows){
  if(!rows.every(valid)||rows.length!==new Set(rows.map(r=>r.code)).size)throw Error("Invalid or repeated TV post");
  const lines=rows.map(row=>"  "+JSON.stringify(row).replaceAll("<","\\u003c"));
  fs.writeFileSync(library,prefix+"[\n"+lines.join(",\n")+"\n];\n");
}
module.exports={classify,titleOf,localDay,selection,read,write,valid,library,posterDir,root,names};
