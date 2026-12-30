"use strict";
const {accounts,merge}=require("../../gary-feed.js");
const {publicEmbed}=require("./instagram/feed.cjs");
const fs=require("node:fs"),os=require("node:os");
function headline(input,fallback){
  const clean=String(input||"").replace(/(?:https?:\/\/|www\.|#)\S+/gi," ").replace(/\s+/g," ").trim();
  const phrase=clean.match(/^.*?[.!?](?=\s|$)/u)?.[0]||clean;
  const words=phrase.split(" ");
  const line=words.slice(0,16).join(" ");
  return (line.length>92?line.slice(0,90).replace(/\s+\S*$/,"")+"…":line+(words.length>16?"…":""))||fallback;
}
function instagram(html){
  return publicEmbed(html,"shotsfromgary").map(p=>({
    source:"instagram",code:p.code,kind:p.sourceURL.includes("/reel/")?"reel":"p",
    published:p.timestamp,title:headline(p.caption.text,"New from Shots From Gary")
  }));
}
function facebook(source,raw){
  const account=accounts[source];
  if(!account?.id)return [];
  const out=[];
  for(const item of raw){
    let url;
    try{url=new URL(item.href)}catch{continue}
    if(url.origin!=="https://www.facebook.com"||url.username||url.password)continue;
    let code;
    if(url.pathname==="/permalink.php"&&url.searchParams.get("id")===account.id)
      code=url.searchParams.get("story_fbid");
    else if(url.pathname.split("/")[1]===account.id)
      code=url.pathname.match(/^\/\d+\/posts\/(?:[\w-]+\/)?(\d+)\/?$/)?.[1];
    // A page avatar or cover change isn't a music post.
    if(!item.heading?.startsWith(account.name)||!code||!/^\d{10,21}$/.test(code)||/updated (?:their|his|its) (?:profile picture|cover photo)/i.test(item.heading))continue;
    const published=Math.floor(Date.parse(item.stamp)/1000);
    out.push({source,code,kind:"post",published,title:headline(item.message,"New post from "+account.name)});
  }
  return out;
}
async function pagePosts(browser,key){
  const a=accounts[key];
  const page=await browser.newPage({locale:"en-US",timezoneId:"UTC"});
  try{
    await page.goto(a.url,{waitUntil:"domcontentloaded",timeout:24000});
    if(page.url().split("?")[0]!==a.url||await page.locator('meta[property="og:title"]').getAttribute("content",{timeout:5000})!==a.name)throw Error("Unexpected account");
    const nodes=page.locator('a[href*="story_fbid="],a[href*="/'+a.id+'/posts/"]');
    await nodes.first().waitFor({state:"attached",timeout:12000});
    const data=await nodes.evaluateAll((anchors,name)=>anchors.flatMap(a=>{
      let el=a.parentElement;
      while(el&&!el.querySelector("h2,h3,h4"))el=el.parentElement;
      const heading=el?.querySelector("h2,h3,h4")?.innerText||"";
      if(!heading.startsWith(name))return [];
      const time=el.querySelector("time")?.dateTime;
      const stamp=time||el.innerText.replace(/\s+/g," ").match(/[A-Z][a-z]+ \d{1,2}, 20\d\d at \d{1,2}:\d\d [AP]M/)?.[0]?.replace(" at "," ")+" UTC";
      const selector="[data-ad-preview=message],[data-ad-comet-preview=message]";
      for(let i=0;i<7&&!el.querySelector(selector)&&el.parentElement?.querySelectorAll("h2,h3,h4").length===1;i++)el=el.parentElement;
      return [{href:a.href,heading,stamp,message:el.querySelector(selector)?.innerText||""}];
    }),a.name);
    if(!data.some(r=>Number.isFinite(Date.parse(r.stamp))))throw Error("No dated public posts");
    return facebook(key,data);
  }finally{await page.close()}
}
async function collect(){
  const {chromium}=require("playwright-core");
  const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||"chrome",headless:true,
    args:["--mute-audio","--disable-quic"],env:{PATH:process.env.PATH,HOME:os.homedir(),TMPDIR:os.tmpdir()}});
  const rows=[];
  let ok=0;
  try{
    await Promise.all(Object.keys(accounts).map(async key=>{
      for(let attempt=0;attempt<2;attempt++){
        try{
          let found;
          if(key==="instagram"){
            const r=await fetch(accounts.instagram.url+"embed/",{redirect:"error",signal:AbortSignal.timeout(14000)});
            if(!r.ok)throw Error();
            found=instagram(await r.text());
            if(!found.length)throw Error();
          }else found=await pagePosts(browser,key);
          ok++;rows.push(...found);
          console.log(key+": public feed read,",found.length,"post links");
          return;
        }catch{}
      }
      console.warn("::warning::"+key+" did not return a verified feed. Keeping earlier posts.");
    }));
  }finally{await browser.close()}
  if(!ok)throw Error("No public feeds accessible");
  return merge([],rows);
}
if(require.main===module)(async()=>{
  const [command,file]=process.argv.slice(2);
  if(command==="collect")fs.writeFileSync(file,JSON.stringify(await collect()),{flag:"wx",mode:0o600});
  else throw Error("Unknown command");
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={instagram,facebook,headline,collect};
