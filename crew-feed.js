// Shared by the public reader, the scheduled collector and the publisher.
// Only canonical links and short credits are kept. No media URLs or account tokens.
((root)=>{
  "use strict";
  const members=["jaime","kelly","lauren","gary","melissa","elexis","chris"];
  // GRL collaborator bylines on DfX5C0ItDbp, Dg4eKPfNcqV and DhRZGXNt2tD.
  const accounts={melissa:"melissabass2",kelly:"wheelerkelly",lauren:"lauren_renatasalons"};
  const routes=[
    ["Instagram",/^https:\/\/www\.instagram\.com\/(?:p|reel)\/([\w-]{5,20})\/$/],
    ["TikTok",/^https:\/\/www\.tiktok\.com\/@grapevinerockslive\/(?:video|photo)\/(\d{10,24})$/],
    ["Facebook",/^https:\/\/www\.facebook\.com\/GrapevineRocksLive\/(?:posts|videos)\/([\w-]{5,180})\/?$/],
    ["Threads",/^https:\/\/www\.threads\.com\/@grapevinerockslive\/post\/([\w-]{5,24})$/],
    ["YouTube",/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/]
  ];
  function platform(url){
    if(typeof url!=="string"||url.trim()!==url)return "";
    return routes.find(([,rx])=>rx.test(url))?.[0]||"";
  }
  const clean=s=>String(s||"").replace(/\s*View all \d+ comments?[^]*/i,"")
    .replace(/https?:\/\/\S+/gi," ").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim();
  const normal=s=>clean(s).toLowerCase().normalize("NFKC").replace(/[’']/g,"").replace(/[^a-z0-9]+/g," ").trim();
  const matches={
    melissa:/\b(?:melissa\s*(?:on\s*main|rocks|bass2?)|main\s*with\s*melissa)\b/,
    kelly:/\b(?:party\s*like\s*kel(?:ly)?|kelly\s*wheeler|wheelerkelly)\b/,
    lauren:/\b(?:late\s*night\s*lauren|lauren\s*jackson|lauren renatasalons)\b/,
    gary:/\b(?:shots\s*from\s*gary|garys?\s*rock\s*run)\b/,
    jaime:/\b(?:jaime\s*paxton|from\s*jaime|founder jaime|im jaime|jaime here)\b/,
    elexis:/\belexis(?:\s*(?:rice|rocks))?\b/,
    chris:/\bchris\s*mcnosky\b/
  };
  const creditNames="(?:melissa|gary|kelly|lauren|elexis|jaime)";
  function credits(text){
    const norm=normal(text);
    return members.filter(key=>{
      if(matches[key].test(norm))return true;
      if(key==="chris")return false; // Chris Eric, Chris McPike and other artists are not site credits.
      const pair="(?: and "+creditNames+"| "+creditNames+")?";
      const before="(?:video|filmed|photos?|footage|shots?|captured|coverage|backup|assist|clips?|thanks) (?:from|to|by) ";
      const action="(?:caught|captures?|captured|covers|filmed|shares?|shared|was there|were there|behind the camera|made this|takes? the mic|is reporting)";
      return new RegExp("\\b(?:"+before+"(?:"+creditNames+" (?:and )?)?"+key+"|"+key+pair+" "+action+"|"+creditNames+" (?:and )?"+key+" "+action+")\\b").test(norm);
    });
  }
  function headline(text){
    const title=clean(text).replace(/#[\p{L}\p{N}_]+/gu,"").replace(/\s+/g," ").trim();
    let phrase=title.match(/^.*?[.!?](?=\s|$)/u)?.[0]||title;
    if(phrase.length<19&&title.length>phrase.length)phrase=title;
    if(!phrase)return "From Grapevine Rocks Live";
    return phrase.length<=96?phrase:Array.from(phrase).slice(0,93).join("").replace(/\s+\S*$/,"")+"…";
  }
  function post(url,published,text,collabs=[]){
    if(!platform(url))return null;
    const named=credits(text);
    const by=members.filter(n=>collabs.includes(n)||named.includes(n));
    return by.length?{url,published,title:headline(text),by}:null;
  }
  function merge(saved,fresh,now=Date.now()/1000){
    const rows=new Map();
    for(const p of [...saved,...fresh]){
      if(!p||!platform(p.url)||typeof p.title!=="string"||!Array.isArray(p.by)||
        !Number.isSafeInteger(p.published)||p.published<1451606400||p.published>now+300)continue;
      const old=rows.get(p.url);
      const by=members.filter(k=>p.by.includes(k)||old?.by.includes(k));
      if(!by.length)continue;
      rows.set(p.url,{url:p.url,published:old?.published||p.published,title:old?.title||headline(p.title),by});
    }
    // Cap by member so a busy week of coverage never pushes out a less frequent contributor.
    const counts={};
    return [...rows.values()].sort((a,b)=>b.published-a.published||(a.url<b.url?-1:1)).filter(p=>{
      if(!p.by.some(k=>(counts[k]||0)<25))return false;
      for(const k of p.by)counts[k]=(counts[k]||0)+1;
      return true;
    });
  }
  function stories(rows,key,known=[]){
    const seen=new Set(known),titles=new Set(),out=[];
    const priority=["Instagram","Facebook","TikTok","Threads","YouTube"];
    for(const p of [...rows].sort((a,b)=>priority.indexOf(platform(a.url))-priority.indexOf(platform(b.url)))){
      if(!p.by.includes(key))continue;
      const title=normal(p.title).slice(0,46);
      const code=routes[0][1].exec(p.url)?.[1];
      if(code&&seen.has(code)){if(title.length>18)titles.add(title);continue}
      if((title.length>18&&titles.has(title))||seen.has(p.url))continue;
      titles.add(title);seen.add(p.url);
      out.push(p);
    }
    // For old TikToks the service may have only a first-seen timestamp.
    // Use the media ID for ordering only. Never show it as a date.
    function ordering(p){
      if(platform(p.url)!=="TikTok")return p.published;
      const t=Number(BigInt(p.url.split("/").pop())>>32n);
      return t>1451606400&&t<p.published?t:p.published;
    }
    return out.sort((a,b)=>ordering(b)-ordering(a));
  }
  const api={members,accounts,credits,platform,post,merge,stories};
  if(typeof module!=="undefined")module.exports=api;
  else root.GRLCrew=api;
})(globalThis);
