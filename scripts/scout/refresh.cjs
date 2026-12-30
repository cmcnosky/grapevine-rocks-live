"use strict";
// Publish timed listings from matched calendars, ticket pages and account posts. The private inbox and the
// public guide are separate. Never copy notes, contacts or submissions.
const fs=require("node:fs");
const site="https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site";
function update(catalog,report,today,decisions=[]){
const hosts={
  tolberts:"tolbertsrestaurant.com",willhoites:"willhoites.com",chill:"chilldfw.com",
  "hotel-vin-lobby":"hotelvin.com","third-rail":"harvesthall.com","chez-fabien":"chezfabienbistro.com",
  "randjs-bar-and-grill":"randjsbargrill.com","hop-and-sting":"hopandsting.myshopify.com",
  piaf:"piafkitchen.com","rock-and-brews":"rockandbrews.com","glass-cactus":"glasscactus.gaylordtexan.com",
  "ajs-on-main":"ajsonmaintx.com",napolis:"napolisgrapevine.com","cross-timbers":"crosstimberswinery.com","grape-vine-springs":"grapevinespringswinery.com",
  "palace-theatre":"grapevinetexasusa.com","bohemian-bull":"bohemianbull.com",
  "grapevine-elks":"elks.org","airport-cities-vfw":"vfw10454.net"
};
const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const clean=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const rows=[],slots=new Map();
  const validText=s=>typeof s==="string"&&s.trim()&&s.length<=140&&!/[<>\x00-\x1f]|https?:/i.test(s);
  const changes=new Map();
  const verified=(x)=>{
    if(!Object.hasOwn(hosts,x.venueId)||typeof x.sourceURL!=="string"||x.sourceURL.length>600)return false;
    try{
      const u=new URL(x.sourceURL);
      if(u.protocol!=="https:"||u.username||u.password||u.port)return false;
      const domain=u.hostname.replace(/^www\./,"");
      if(x.evidence==="venue-address-date"&&domain==="happeningnext.com"&&
         ["ajs-on-main","napolis","cross-timbers","rock-and-brews","airport-cities-vfw","willhoites","third-rail","tolberts","grape-vine-springs","glass-cactus"].includes(x.venueId))
        return /^\/event\/[\w-]+$/.test(u.pathname);
      if(x.venueId==="willhoites"&&x.evidence==="venue-address-date"&&u.href==="https://stayhappening.com/e/strangle-love-live-at-willhoites-E2IT083J1YA")return true;
      if(x.venueId==="napolis"&&x.evidence==="napolis-calendar"&&domain==="suumer.com"&&u.hostname===domain)
        return !u.search&&!u.hash&&/^\/e\/[a-z0-9_-]+$/.test(u.pathname)&&u.pathname.endsWith("-"+x.date);
      if(x.evidence==="venue-post"){
        const feed=x.venueId==="cross-timbers"?"https://www.evepla.com/US/Grapevine/151903308168638/Cross-Timbers-Winery":
          x.venueId==="napolis"?"https://www.restaurants10.com/US/Grapevine/117200317567/Napoli%27s-Italian-Kitchen-%26-Market":"";
        return u.href===feed && /^20\d\d-\d\d-\d\d$/.test(x.posted)&&x.posted<=today&&
          Date.parse(today)-Date.parse(x.posted)<=31*86400000&&Date.parse(x.date)-Date.parse(x.posted)<=60*86400000;
      }
      if(domain==="instagram.com")return ["grl-explicit","grl-exact-poster"].includes(x.evidence)&&/^\/(p|reel)\/[\w-]{5,20}\/$/.test(u.pathname);
      if(x.venueId==="airport-cities-vfw"&&domain==="learnwithsonora.com")
        return u.pathname==="/jams/fort-worth-tx/open-jams"&&x.title==="Monday Night Open Jam"&&x.time==="20:30"&&new Date(x.date+"T12:00Z").getUTCDay()===1;
      if(x.venueId==="palace-theatre"&&domain==="tickets.grapevineticketline.com")return /^\/(event|tickets)\/[\w-]+$/.test(u.pathname);
      if(x.venueId==="glass-cactus"&&domain==="grapevinetexasusa.com")return /^\/event\/[^/]*glass-cactus[^/]*\/\d+\/$/.test(u.pathname);
      if(x.venueId==="cross-timbers")return domain===hosts[x.venueId]&&x.evidence==="winery-address";
      return domain===hosts[x.venueId];
    }catch{return false}
  };
  // Never count reposts as separate endorsements. Rank evidence for the set,
  // not the number of search results or the order the scrapers finished in.
  const weight={repeat:10,regional:20,guide:40,booking:55,venue:60,performance:70,tickets:80,editor:100};
  const act=s=>clean(String(s||"").normalize("NFKD").replace(/^dj\s+/i,"").replace(/\s+jr\.?$/i,""));
  const sameAct=(a,b)=>act(a.artist)===act(b.artist)||
    (act(a.artist).replace(/band$/,"")!==""&&act(a.artist).replace(/band$/,"")===act(b.artist).replace(/band$/,""));
  const sourceOf=x=>x.sources?.[0]?.url||"";
  const sameEnd=(a,b)=>a===b||[a,b].sort().join("-")==="00:00-23:59";
  const dayKey=x=>x.date+"|"+x.venueId;
  const compare=(a,b)=>a<b?-1:a>b?1:0;
  const cancelled=x=>/^Canceled on the (venue )?calendar\./i.test(x.notes||"");
  const blocked=x=>x.action||/cancel|closed|postpon|reschedul|private (party|event)|\btba\b|no live music/i.test([x.title,x.artist,x.notes].join(" "));
  const inactive=s=>!!s.status&&s.status!=="scheduled";
  function existingBasis(s){
    if(s.timeLocked||!(/^(grl|guide)-/.test(s.id)&&/^(Venue calendar|Published schedule|GRL guide|Booking agency|Times differ.*)$/i.test(s.sourceStatus)))return "editor";
    if(Object.hasOwn(weight,s.timeBasis))return s.timeBasis;
    if(s.sourceStatus==="Booking agency")return "booking";
    if(/GRL guide|times differ/i.test(s.sourceStatus))return "guide";
    const url=sourceOf(s);
    if(/instagram\.com\//.test(url))return "guide";
    if(url.startsWith("https://tickets.grapevineticketline.com/"))return "tickets";
    if(/^https:\/\/(?:www\.)?(happeningnext|stayhappening|suumer|learnwithsonora|grapevinetexasusa)\.com\//.test(url))return "regional";
    return /\/events?\/.+/.test(url)?"performance":"venue";
  }
  function basis(x){
    const domain=new URL(x.sourceURL).hostname.replace(/^www\./,"");
    if(domain==="tickets.grapevineticketline.com")return "tickets";
    if(x.venueId==="willhoites"&&x.booking==="KenRan Productions"&&domain==="happeningnext.com")return "booking";
    if(domain==="instagram.com")return "guide";
    if(["suumer.com","happeningnext.com","stayhappening.com","learnwithsonora.com","grapevinetexasusa.com"].includes(domain))return "regional";
    if(x.evidence==="venue-post")return "venue";
    if(x.venueId==="willhoites"&&x.supportURL?.startsWith("https://happeningnext.com/event/"))return "booking";
    if(x.venueId==="grapevine-elks"&&x.supportURL==="https://www.eventbrite.com/e/grapevine-elks-new-years-eve-party-tickets-2006848725561")return "performance";
    if(x.notes||x.recurring||x.sourceURL.endsWith("/google-business"))return "repeat";
    return /\/events?\/.+/.test(x.sourceURL)||x.venueId==="willhoites"&&x.supportURL?.startsWith("https://www.instagram.com/")?"performance":"venue";
  }
  function references(x){
    const {sourceURL,venueId}=x;
    const url=new URL(sourceURL);
    const isSocial=url.hostname==="www.instagram.com"||x.evidence==="venue-post",isRegional=url.hostname==="suumer.com"||url.hostname==="happeningnext.com"||url.hostname==="stayhappening.com"||url.hostname==="www.learnwithsonora.com";
    const boxOffice=url.hostname==="tickets.grapevineticketline.com";
    const sourceLabel=x.evidence==="venue-post"?(venueId==="napolis"?"Napoli’s · restaurant announcement":"Cross Timbers · winery announcement"):isSocial?"Grapevine Rocks Live":boxOffice?"Palace Theatre box office":isRegional?
      (url.hostname==="suumer.com"?"Suumer · Napoli’s calendar":url.hostname==="happeningnext.com"?"HappeningNext · Grapevine":url.hostname==="stayhappening.com"?"StayHappening · Grapevine":"Sonora open jam calendar"):url.hostname==="www.grapevinetexasusa.com"?"Visit Grapevine":"Official calendar";
    const sources=[{label:sourceLabel,url:url.href}];
    if(x.venueId==="grapevine-elks"&&/^https:\/\/www\.elks\.org\/lodges\/(?:home|lodgefacilities)\.cfm\?LodgeNumber=2483$/.test(x.supportURL))sources.push({label:"Lodge hours",url:x.supportURL});
    if(x.venueId==="grapevine-elks"&&x.supportURL==="https://www.eventbrite.com/e/grapevine-elks-new-years-eve-party-tickets-2006848725561")sources.push({label:"Performance schedule",url:x.supportURL});
    if(x.venueId==="willhoites"&&/^https:\/\/(?:www\.instagram\.com\/(?:p|reel)\/[\w-]+\/|happeningnext\.com\/event\/[\w-]+)$/.test(x.supportURL))sources.push({label:"Performance time",url:x.supportURL});
    if(x.booking==="KenRan Productions"&&venueId==="willhoites"&&url.hostname==="happeningnext.com")sources[0].label="KenRan Productions · performance time";
    return sources;
  }
  function evidence(x){
    const saved=!!x.id&&catalog.shows.includes(x);
    const kind=saved?existingBasis(x):basis(x), url=saved?sourceOf(x):x.sourceURL;
    const posted=saved?x.timePosted:x.posted;
    const stamp=/^20\d\d-\d\d-\d\d$/.test(posted)&&posted<=today?posted:"";
    const host=url?new URL(url).hostname.replace(/^www\./,""):"";
    const family=["happeningnext.com","stayhappening.com"].includes(host)?"regional":host;
    return {x,kind,stamp,family,url,saved};
  }
  // Resolve starts first. An end from a different start is never spliced in.
  function choose(records,field,existing){
    const groups=new Map();
    for(const r of records){
      let val=r.x[field];if(!val)continue;
      if(field==="endTime"&&existing&&sameEnd(val,existing))val=existing;
      if(!groups.has(val))groups.set(val,[]);
      groups.get(val).push(r);
    }
    const picks=[];
    for(const [time,list] of groups){
      list.sort((a,b)=>weight[b.kind]-weight[a.kind]||compare(b.stamp,a.stamp)||
        Number(b.saved)-Number(a.saved)||compare(a.url,b.url)||compare(a.x.title,b.x.title)||compare(a.x.artist,b.x.artist));
      const best=list[0];
      // A stored result breaks ties. It is never an additional independent
      // vote alongside the current readings, even when its old URL differs.
      const count=Math.max(1,new Set(list.filter(r=>!r.saved).map(r=>r.family)).size);
      picks.push({time,best,count,list});
    }
    picks.sort((a,b)=>weight[b.best.kind]-weight[a.best.kind]||compare(b.best.stamp,a.best.stamp)||
      b.count-a.count||Number(b.time===existing)-Number(a.time===existing)||compare(a.time,b.time));
    return picks[0];
  }
  const buckets=new Map();
  for(const x of report.items){
    if(!x||!verified(x)||!catalog.venues.some(v=>v.id===x.venueId)||!validText(x.artist)||!act(x.artist)||!validText(x.title))continue;
    if(typeof x.date!=="string"||!/^20\d\d-\d\d-\d\d$/.test(x.date)||x.date<today||!Number.isFinite(Date.parse(x.date))||
       new Date(x.date).toISOString().slice(0,10)!==x.date||Date.parse(x.date)-Date.parse(today)>120*86400000)continue;
    if(typeof x.time!=="string"||!clock.test(x.time)||x.endTime&&(typeof x.endTime!=="string"||!clock.test(x.endTime)||x.time===x.endTime))continue;
    if(x.supportURL&&typeof x.supportURL!=="string")continue;
    if(!cancelled(x)&&(blocked(x)||x.notes&&!(x.venueId==="hop-and-sting"&&x.notes==="Repeating calendar entry. Confirm any exceptions.")))continue;
    if(!buckets.has(dayKey(x)))buckets.set(dayKey(x),[]);
    buckets.get(dayKey(x)).push(x);
  }
  for(const day of buckets.values()){
    const {date,venueId}=day[0];
    const stored=catalog.shows.filter(s=>s.date===date&&s.venueId===venueId);
    const closed=catalog.edition?.notices?.some(n=>n.date===date&&n.venueId===venueId&&["No live music","Closed"].includes(n.title));
    const grouped=new Map();
    for(const x of day){
      const key=act(x.artist).replace(/band$/,"")+"|"+(act(x.artist)==="band"?clean(x.title):"");
      if(!grouped.has(key))grouped.set(key,[]);
      grouped.get(key).push(x);
    }
    for(const batch of grouped.values()){
      const candidates=stored.filter(s=>batch.some(x=>sameAct(x,s)));
      const ticketTimes=new Set(batch.filter(x=>basis(x)==="tickets").map(x=>x.time));
      // Separate box office performances (for example a matinee and an
      // evening show) and already published separate sets are independent.
      const setsOnCalendar=batch.filter(x=>basis(x)==="performance"&&x.endTime&&x.endTime>x.time);
      const distinctSets=setsOnCalendar.some(a=>setsOnCalendar.some(b=>a.sourceURL!==b.sourceURL&&a.endTime<=b.time));
      if(distinctSets)for(const x of setsOnCalendar)ticketTimes.add(x.time);
      const separate=ticketTimes.size>1||candidates.length>1;
      const sets=separate?[...new Set(batch.map(x=>x.time))].map(t=>batch.filter(x=>x.time===t)):[batch];
      for(const group of sets){
        const matches=candidates.filter(s=>!separate||s.time===group[0].time);
        if(matches.length>1)continue;
        const s=matches[0];
        if(!s&&separate&&!ticketTimes.has(group[0].time))continue;
        if(s&&(inactive(s)||changes.has(s.id)))continue;
        const cancellation=group.find(x=>cancelled(x)&&s&&x.time===s.time&&s.sources?.some(y=>y.url===x.sourceURL));
        if(cancellation&&existingBasis(s)!=="editor"&&["Venue calendar","Published schedule"].includes(s.sourceStatus)){
          changes.set(s.id,{...s,status:"cancelled",verifiedAt:today});continue;
        }
        if(closed||group.some(cancelled)||report.items.some(y=>y&&dayKey(y)===dayKey(group[0])&&blocked(y)&&
          (!y.artist||sameAct(y,group[0]))&&(!separate||!y.time||y.time===group[0].time)))continue;
        if(!s&&stored.some(z=>group.some(x=>clean(x.title)===clean(z.title))&&!ticketTimes.has(group[0].time)))continue;
        const records=group.map(evidence);
        if(s){
          const prior=evidence(s);
          // A current reading from the same primary calendar supersedes its
          // previous time. A stale copy, repost or recurring template cannot.
          const replaces=records.some(r=>r.url===prior.url&&weight[r.kind]>=weight[prior.kind]&&
            ["performance","venue","regional","booking","repeat","tickets"].includes(r.kind)&&
            r.stamp>=prior.stamp&&r.x.evidence!=="venue-post"&&(!separate||r.x.time===prior.x.time));
          if(!replaces||prior.kind==="editor"||records.some(r=>r.url===prior.url&&r.x.time===s.time&&r.x.endTime===s.endTime))records.push(prior);
        }
        const selected=choose(records,"time",s?.time);
        const {time,best,list}=selected;
        const end=choose(list,"endTime",s?.time===time?s.endTime:"");
        let endTime=end?.time||(s?.time===time?s.endTime:"")||"";
        if(s&&time===s.time&&(best.kind==="editor"||s.endTime&&end&&weight[end.best.kind]<weight[existingBasis(s)]))endTime=s.endTime||"";
        if(stored.some(z=>z!==s&&z.time===time)||day.some(z=>z.time===time&&!sameAct(z,group[0])))continue;
        const id=s?.id||"grl-"+venueId+"-"+date+"-"+time.replace(":","");
        const slot=dayKey(group[0])+"|"+time;
        if(slots.has(slot)||!s&&catalog.shows.some(z=>z.id===id))continue;
        slots.set(slot,true);
        const conflict=[...group,...(s?[s]:[])].filter(x=>x.time!==time||x.endTime&&!sameEnd(x.endTime,endTime));
        const legacy=s&&/times differ/i.test(s.sourceStatus);
        if(conflict.length||legacy){
          const other=[...new Set(conflict.map(x=>x.time+(x.endTime?"–"+x.endTime:"")))].sort().slice(0,6);
          decisions.push({id,date,venueId,time,endTime,kind:best.kind,other,
            reason:best.kind==="editor"?"editor":best.saved?"retained":list.length>1&&selected.count>1?"confirmed":"priority"});
        }
        const kind=best.kind, choice=best.x;
        const status=kind==="editor"?"Editor selection":kind==="booking"?"Booking agency":["regional","guide"].includes(kind)||choice.evidence==="venue-post"?"Published schedule":"Venue calendar";
        const facts={time,endTime,verifiedAt:today,timeBasis:kind,timePosted:best.stamp};
        if(s){
          const changed=time!==s.time||endTime!==(s.endTime||"");
          const stronger=conflict.length&&weight[kind]>weight[existingBasis(s)];
          if(!changed&&!legacy&&!stronger)continue;
          const sources=best.saved?s.sources:references(choice);
          // Retain the original flyer and corroboration, with the winning evidence first.
          if(!best.saved)for(const ref of s.sources||[]){
            if(sources.length<4&&!sources.some(src=>src.url===ref.url))sources.push(ref);
          }
          const updated={...s,...facts,sources,sourceStatus:best.saved&&!legacy?s.sourceStatus:status};
          if(legacy)delete updated.sourceNote;
          changes.set(s.id,updated);
        }else{
          const {artist,title}=choice;
          const genres=/karaoke/i.test(title)?"Karaoke":/bingo/i.test(title)?"Music bingo":/trivia/i.test(title)?"Music trivia":/\bdj\b/i.test(artist)?"DJ":"Live music";
          rows.push({id,venueId,date,title,artist,...facts,genres,cover:"Not listed",summary:venueId==="grapevine-elks"?"Check with the lodge for guest access and reservations.":venueId==="airport-cities-vfw"?"Check with the post for guest access and schedule changes.":"",
            sources:references(choice),sourceStatus:status});
        }
      }
    }
  }
  if(!rows.length&&!changes.size)return null;
  rows.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const edition={...catalog.edition};
  if(rows.length&&rows.at(-1).date>edition.endDate){
    edition.endDate=rows.at(-1).date;
    if(edition.startDate<today)edition.startDate=today;
    const fmt=d=>new Date(d+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
    edition.label=fmt(edition.startDate)+" – "+fmt(edition.endDate);
    edition.sourceCheckedDate=today;
  }
  return {...catalog,edition,shows:[...catalog.shows.map(x=>changes.get(x.id)||x),...rows]};
}
module.exports={update};
async function run(){
  const key=process.env.GRL_SCHEDULE_KEY?.trim();
  if(!/^[a-f0-9]{64}$/.test(key))throw Error("Schedule credential missing");
  const {items,dispatch,readAt}=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
  let socialError=false;
  if(dispatch)try{await require("./social.cjs").publish(dispatch,key)}catch{socialError=true;console.error("Social feed update failed. The calendar will still run.");}
  if(!Array.isArray(items)||!items.length)throw Error("No readings");
  for(let n=0;n<3;n++){
    const res=await fetch(site+"/imports/schedule",{method:"POST",redirect:"error",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},
      body:JSON.stringify({items,readAt}),signal:AbortSignal.timeout(20000)}).catch(()=>null);
    if(res?.ok){
      const {added,updated,revision,stale,decided}=await res.json();
      if(stale){console.warn("A newer publication superseded this scan. Checking the published calendar.");return;}
      if(![added,updated,revision].every(Number.isSafeInteger))throw Error("No receipt");
      const msg="Public guide revision "+revision+" · "+added+" added · "+updated+" updated · "+(decided||0)+" time decision"+(decided===1?"":"s")+".";
      console.log(msg);if(socialError)process.exitCode=1;
      if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,"\n"+msg+"\n");
      return;
    }
    if(res&&res.status<500&&![409,429].includes(res.status))break;
    if(n<2)await new Promise(resolve=>setTimeout(resolve,2200*(n+1)));
  }
  throw Error("No public receipt");
}
if(require.main===module)run().catch(()=>{console.error("No confirmed schedule receipt. Check service and publisher access.");process.exitCode=1;});
