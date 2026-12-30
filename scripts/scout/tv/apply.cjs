"use strict";
// Publication is separate from playback. Only validated records and their
// corresponding JPEGs may enter the working tree. Never replace hand-picked art.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const lib=require("./library.cjs");
function apply(dir){
  const file=path.join(dir,"updates.json");
  const updates=JSON.parse(fs.readFileSync(file,"utf8"));
  if(!Array.isArray(updates)||updates.length>100)throw Error("Invalid change set");
  const rows=lib.read(),seen=new Set(rows.map(x=>x.code));
  const additions=[];
  for(const item of updates){
    if(!lib.valid(item)||!item.series)throw Error("Invalid TV data");
    const {code,at,y,runtime,title,series,published,date}=item;
    if(seen.has(code))continue;
    const image=path.join(dir,code+".jpg");
    if(!fs.lstatSync(image).isFile())throw Error("Invalid frame");
    const bytes=fs.readFileSync(image);
    if(bytes.length<1500||bytes.length>2500000||bytes.readUInt16BE(0)!==0xffd8||bytes.readUInt16BE(bytes.length-2)!==0xffd9)throw Error("Invalid JPEG");
    additions.push({code,bytes});
    rows.push({code,at,y,runtime,title,series:series.map(({id,extra})=>({id,extra})),published,date,...(item.added===true?{added:true}:{})});
    seen.add(code);
  }
  if(!additions.length)return;
  for(const {code,bytes} of additions)fs.writeFileSync(path.join(lib.posterDir,code+".jpg"),bytes,{flag:"wx"});
  lib.write(rows);
  const hash=crypto.createHash("sha256").update(fs.readFileSync(lib.library)).digest("hex").slice(0,10);
  const index=path.join(lib.root,"index.html"),html=fs.readFileSync(index,"utf8");
  const next=html.replace(/tv-posts\.js\?v=[a-f0-9]{10}/,"tv-posts.js?v="+hash);
  if(html===next)throw Error("Missing TV cache version");
  fs.writeFileSync(index,next);
}
if(require.main===module)apply(process.argv[2]);
module.exports={apply};
