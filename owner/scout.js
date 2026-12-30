(() => {
  "use strict";
  const el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt) n.textContent = txt;
    return n;
  };
  const button = (label, action, cls = "") => {
    const b = el("button", cls, label);
    b.type = "button";
    b.addEventListener("click", action);
    return b;
  };
  const link = (url, label) => {
    const a = el("a", "", label);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  };
  const instagram = url => /(^|\.)instagram\.com$/i.test(new URL(url).hostname);
  const stamp = seconds => new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName:"short"
  }).format(seconds * 1000);
  const clean = s => s.toLowerCase().normalize("NFKD").replace(/&/g,"and").replace(/[^a-z0-9]/g,"");
  const names = item => new Set([item.artist, item.title].filter(Boolean).map(clean).filter(Boolean));
  const equalAct = (x,y) => [...names(x)].some(n => names(y).has(n));
  const groups = { pending:"To review", ready:"Ready for draft", check:"Check details", saved:"In guide or draft", stale:"Not seen lately", hidden:"Dismissed" };

  // Use the same daily order as the public guide, including on a phone.
  const priority = new Map([["tolberts",0],["ajs-on-main",1],["willhoites",2],["chill",4]]);
  function reviewOrder(a,b) {
    const x=a.item,y=b.item;
    return (x.date||"9999").localeCompare(y.date||"9999") ||
      (priority.get(x.venueId)??3)-(priority.get(y.venueId)??3) ||
      (a.venue?.name||x.venueName||"").localeCompare(b.venue?.name||y.venueName||"") ||
      (x.time||"99").localeCompare(y.time||"99");
  }

  // The guide covers Monday–Thursday and Friday–Sunday in Grapevine.
  // Work with the calendar date itself so local time zones cannot move a show.
  const dayLabel = new Intl.DateTimeFormat("en-US", {month:"short", day:"numeric", timeZone:"UTC"});
  function guidePeriod(date) {
    const start = new Date(date+"T12:00:00Z");
    if (!date || !Number.isFinite(start.getTime()) || start.toISOString().slice(0,10)!==date)
      return {key:"undated", label:"Date needed"};
    const day = (start.getUTCDay()+6)%7;
    const weekend = day>=4;
    start.setUTCDate(start.getUTCDate()-day+(weekend?4:0));
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate()+(weekend?2:3));
    return {key:start.toISOString().slice(0,10),
      label:dayLabel.format(start)+"–"+(start.getUTCMonth()===end.getUTCMonth()?end.getUTCDate():dayLabel.format(end))};
  }

  window.GRLInstallScout = api => {
    const panel = document.getElementById("scout-panel");
    const badge = document.getElementById("scout-badge");
    const overview = document.getElementById("scout-overview");
    let box, today="", editionEnd="", rows=[], epoch=0, busy=false, limit=25, group="pending", filter="", search="";
    const review = button("Review changes",()=>document.getElementById("desk-review-changes").click());
    const intro = el("div","sc-intro"), heading=el("div");
    const title = el("h2","","Show inbox"), last = el("p");
    heading.append(title,last);
    const refresh = button("Refresh inbox",load);
    intro.append(heading,refresh,review);
    const note = el("div","sc-note");
    const submissions = button("Band & venue submissions",()=>document.getElementById("owner-submission-inbox-trigger").click());
    submissions.setAttribute("aria-haspopup","dialog");
    const cadence = el("p","","Verified listings update automatically. Open Source checks to see how times were chosen. Your own edits stay in draft until you publish them.");
    note.append(cadence,submissions);
    const status = el("p","sc-status");
    status.setAttribute("role","status");
    const checks = el("details","sc-checks");
    const controls = el("div","sc-filters"), filters=el("div","sc-groups");
    const q=el("input"), source=el("select");
    q.type="search"; q.placeholder="Find an artist or venue"; q.setAttribute("aria-label",q.placeholder);
    source.setAttribute("aria-label","Filter by source");
    for (const [val,label] of [["","All sources"],["ig","Instagram"],["venue","Venue calendars"]])
      source.add(new Option(label,val));
    const groupMenu=el("select","sc-menu");
    groupMenu.setAttribute("aria-label","Filter by review status");
    groupMenu.onchange=()=>{group=groupMenu.value;limit=25;message("");showList();};
    const period = el("select","sc-period");
    period.setAttribute("aria-label","Filter by guide dates");
    period.add(new Option("All dates",""));
    period.onchange=()=>{limit=25;showList();};
    controls.hidden=true;
    const sourceField=el("div","sc-source");
    const sourceIcon=el("span","sc-source-icon");
    sourceIcon.dataset.socialLabel="instagram";
    sourceField.append(sourceIcon,source);
    controls.append(groupMenu,sourceField,period,q);
    const list=el("div","sc-list");
    panel.append(intro,note,checks,status,filters,controls,list);
    const message = txt => { status.textContent = txt; };
    const valid = ticket => epoch===ticket && api.isSignedIn();
    const matches = (item, catalog) => {
      const corrected = catalog.shows.find(s=>s.id==="show-"+item.id);
      if (corrected) return corrected;
      if (!item.date || !item.venueId || !item.artist) return null;
      if (!item.time && !item.action) {
        const exact=catalog.shows.filter(s=>s.date===item.date && s.venueId===item.venueId && equalAct(s,item));
        return exact.length===1 ? exact[0] : null;
      }
      if (!item.time) return null;
      return catalog.shows.find(s=>s.date===item.date && s.venueId===item.venueId && s.time===item.time &&
        equalAct(s,item) && (!item.endTime || item.endTime===s.endTime));
    };
    const overdue = () => !box?.scannedAt || Date.now()/1000-box.scannedAt>45*60;
    // Old scans can contain closures or incomplete versions of a show whose
    // calendar has since supplied the missing field. Keep every genuine conflict.
    function currentItems(items) {
      return items.filter(x=>{
        if (x.hidden || x.action) return true;
        if (/^(closed\b|private (party|event)\b|no (live )?music\b)/i.test(x.title)) return false;
        if (!x.date || !x.venueId || (x.artist && x.time && x.endTime)) return true;
        const replacements=items.filter(y=>y!==x && y.seen>x.seen && !y.action && x.date===y.date &&
          x.venueId===y.venueId && equalAct(x,y) && (!x.artist || clean(x.artist)===clean(y.artist)) &&
          (!x.time || x.time===y.time) && (!x.endTime || x.endTime===y.endTime) &&
          y.artist && y.time && (!x.artist || !x.time || y.endTime) &&
          x.sources.some(src=>y.sources.some(other=>other.url===src.url)));
        return replacements.length!==1;
      });
    }
    function classify(item,catalog,live) {
      const venue = catalog.venues.find(v=>v.id===item.venueId);
      const found = matches(item,catalog);
      const published = matches(item,live);
      if(!found&&venue&&!item.action&&!item.notes&&item.artist){
        const choice=(box.timeDecisions||[]).find(d=>d.date===item.date&&d.venueId===item.venueId&&
          d.other.includes(item.time+(item.endTime?"–"+item.endTime:"")));
        const selected=choice&&live.shows.find(s=>s.id===choice.id&&s.time===choice.time&&
          (s.endTime||"")===choice.endTime&&s.status!=="cancelled"&&equalAct(s,item));
        if(selected&&catalog.shows.some(s=>s.id===selected.id&&s.time===selected.time&&s.status!=="cancelled"))
          return {item,venue,found:selected,kind:"saved",reason:"Published time selected · See Source checks"};
      }
      const complete = venue && item.date && item.time && item.artist && !item.action;
      const concerns=[];
      const others = catalog.shows.filter(s=>s.date===item.date && s.venueId===item.venueId &&
        (s.time===item.time || equalAct(s,item) || !item.time || !item.artist));
      const otherReports = box.current.filter(s=>s.id!==item.id && !s.hidden && item.venueId &&
        s.date===item.date && s.venueId===item.venueId && (item.time && s.time===item.time || equalAct(s,item))
        && !others.some(o=>o.time===s.time && equalAct(o,s) && (!s.endTime || o.endTime===s.endTime)));
      if (item.action) concerns.push("Possible schedule change");
      if (!venue) concerns.push("Confirm venue");
      if (guidePeriod(item.date).key==="undated") concerns.push("Confirm date");
      if (!item.time) concerns.push("Confirm time");
      if (!item.artist) concerns.push("Confirm act");
      if (item.seen<box.scannedAt || overdue()) concerns.push("Check the original again");
      if (item.notes && complete) concerns.push("Check the source");
      if (otherReports.length && !found) concerns.push("Compare reports");
      if (others.length && !found) concerns.push("Compare with schedule");
      if (published && !found) concerns.push("Already live");
      if (found && (!item.action || found.id==="show-"+item.id)) {
        const changed = !published || JSON.stringify(found)!==JSON.stringify(published);
        const cancelled = /^(canceled|cancelled)$/i.test(found.status || "");
        return {item, venue:catalog.venues.find(v=>v.id===found.venueId), kind:"saved", found,
          reason:(changed?"In draft":"Published")+(cancelled?" · Canceled":"")};
      }
      // A few missed reads should not hide a show during a short calendar outage.
      const lapsed = item.misses>=2 && box.scannedAt-item.seen>=12*3600;
      const kind = item.hidden ? "hidden" : lapsed ? "stale" : complete && !concerns.length ? "ready" : "check";
      return {item, venue, kind, reason:concerns.join(" · "), others, otherReports};
    }
    function draw() {
      if (!box || !api.isSignedIn()) return;
      const catalog=api.getCatalog(), live=api.getPublishedCatalog();
      if (!catalog || !live) return;
      controls.hidden=false;
      editionEnd=catalog.edition.endDate;
      review.hidden=!api.getState().changed;
      today=api.localDate();
      box.current = currentItems(box.items);
      rows = box.current.filter(x=>x.date>=today || guidePeriod(x.date).key==="undated").map(x=>classify(x,catalog,live))
        .sort(reviewOrder);
      const selectedDate = period.value;
      const periods = new Map();
      for (const row of rows) {
        const {key,label}=guidePeriod((row.found||row.item).date);
        row.period=key;
        periods.set(key,label);
      }
      period.replaceChildren(new Option("All dates",""));
      period.add(new Option("Today · "+dayLabel.format(new Date(today+"T12:00:00Z")),"today"));
      for (const key of [...periods.keys()].sort()) period.add(new Option(periods.get(key),key));
      period.value=selectedDate==="today"||periods.has(selectedDate)?selectedDate:"";
      const pending=rows.filter(r=>["ready","check"].includes(r.kind)).length;
      badge.textContent=String(pending); badge.hidden=!pending;
      const stale = box.scannedAt && overdue();
      const warnings=box.checks.filter(x=>x.status!=="ok").length;
      overview.hidden=false;
      overview.textContent = "Show inbox  ·  "+pending+" to review"+(stale?"  ·  Check overdue":warnings?"  ·  "+warnings+" source "+(warnings===1?"alert":"alerts"):"");
      last.textContent=box.scannedAt? "Last scan  ·  "+stamp(box.scannedAt)+(stale?"  ·  Overdue":""):"Waiting for the first scan";
      checks.hidden=!box.checks.length;
      checks.classList.toggle("sc-warning",!!(stale||warnings));
      const summary=el("summary","",warnings?"Source checks · "+warnings+" need review":"Source checks ("+box.checks.length+")");
      checks.replaceChildren(summary);
      const choices=(box.timeDecisions||[]).map(d=>[d,live.shows.find(s=>s.id===d.id&&s.date===d.date&&s.venueId===d.venueId&&
        s.date>=today&&s.time===d.time&&(s.endTime||"")===d.endTime&&s.status!=="cancelled")]).filter(([,s])=>s);
      if(choices.length){
        checks.hidden=false;
        const log=el("details","sc-history");
        log.append(el("summary","","Automatic time decisions ("+choices.length+")"));
        const basis={tickets:"Box office",performance:"Performance schedule",venue:"Venue listing",booking:"Booking agency",
          guide:"GRL guide",regional:"Local calendar",repeat:"Recurring schedule",editor:"Your published time"};
        for(const [d,s] of choices){
          const other=d.other.map(x=>x.split("–").map(t=>api.formatTime(t)).join("–")).join(", ");
          const note=d.reason==="confirmed"?"Multiple sources agree":d.reason==="editor"?"Kept your edit":
            d.reason==="retained"?"Kept the published time":"Best available source";
          const entry=el("p","");
          entry.append(el("strong","",s.title+" · "+(live.venues.find(v=>v.id===d.venueId)?.name||d.venueId)),
            el("br"),when(s),el("br"),note+" · "+(basis[d.kind]||"Schedule")+(other?" · Also listed at "+other:""));
          if(s.sources?.length){
            const ref=s.sources.find(r=>r.label==="Performance schedule"||r.label==="Performance time")||s.sources[0];
            entry.append(" · ",link(ref.url,"Source"));
          }
          log.append(entry);
        }
        checks.append(log);
      }
      const prior=box.items.filter(x=>!x.hidden && !box.current.includes(x));
      if(prior.length){
        const more=el("details","sc-history");
        more.append(el("summary","",prior.length+" closures or earlier reports"));
        for(const x of prior)more.append(el("p","",[x.date,x.venueName,x.title].join(" · ")),link(x.sources[0].url,"Check original"));
        checks.append(more);
      }
      if (stale) checks.append(el("p","","The last scan is over 45 minutes old. Open the source links to check for changes."));
      for (const check of [...box.checks].sort((a,b)=>(a.status==="ok")-(b.status==="ok"))) {
        const line=el("div","sc-checkline");
        line.append(el("strong","",({error:"Unavailable",review:"Check",ok:"Checked"})[check.status]),
          check.url?link(check.url,check.name||"Source"):el("span","",check.name), el("span","",check.message+(check.checkedAt && check.checkedAt!==box.scannedAt?" · "+stamp(check.checkedAt):"")));
        checks.append(line);
      }
      showList();
    }
    function showList() {
      const filtered = rows.filter(({item:x,venue,period:key}) => (!period.value || (period.value==="today" ? x.date===today : key===period.value)) && (!filter || x.sources.some(s=>instagram(s.url)===(filter==="ig"))) &&
        (!search || clean([x.artist,x.title,x.venueName,venue?.name,x.date].join(" ")).includes(search)));
      const inGroup=(r,key)=>key==="pending"?["check","ready"].includes(r.kind):r.kind===key;
      filters.replaceChildren(); groupMenu.replaceChildren();
      for (const [key,label] of Object.entries(groups)) {
        if (key==="stale" && !rows.some(r=>r.kind==="stale") && group!=="stale") continue;
        const btn=button(label+" ("+filtered.filter(r=>inGroup(r,key)).length+")",()=>{
          group=key; limit=25; message(""); showList(); filters.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
        });
        groupMenu.add(new Option(btn.textContent,key,false,key===group));
        btn.setAttribute("aria-pressed",String(key===group));
        filters.append(btn);
      }
      const selected = filtered.filter(r=>inGroup(r,group));
      list.replaceChildren();
      for (const row of selected.slice(0,limit)) list.append(card(row));
      if (selected.length>limit) list.append(button("Show more",()=>{const n=limit; limit+=25; showList(); list.children[n]?.focus();}));
      if (!selected.length) list.append(el("p","sc-empty",search||filter||period.value?"No matches. Try another date, source, or search.":group==="pending"?
        "No suggestions waiting. Check the source report for gaps.":"No shows in this group."));
    }
    q.oninput=()=>{search=clean(q.value);limit=25;showList();};
    source.onchange=()=>{filter=source.value;limit=25;showList();};
    function seed(row) {
      const x=row.item;
      const category=/karaoke/i.test(x.title)?"Karaoke":/music bingo/i.test(x.title)?"Music bingo":/music trivia/i.test(x.title)?"Music trivia":/open jam/i.test(x.title)?"Open jam":/\bDJ\b/i.test(x.artist+" "+x.title)?"DJ":"Live music";
      return {id:"show-"+x.id,artist:x.artist,title:x.title||x.artist,date:x.date,time:x.time,endTime:x.endTime,
        venueId:row.venue?.id||"",genres:category,cover:"Not listed",summary:"",sourceNote:"",
        verifiedAt:api.localDate(),sourceStatus:x.sources.some(s=>instagram(s.url))?"GRL guide":"Venue calendar",
        sources:x.sources.map(s=>({label:s.label,url:s.url}))};
    }
    function moveFocus(index) {
      if (panel.hidden) return;
      const next=list.children[Math.min(index,list.children.length-1)];
      if (next?.tagName==="ARTICLE") next.focus({preventScroll:true});
      else (groupMenu.offsetWidth?groupMenu:filters.querySelector('[aria-pressed="true"]'))?.focus({preventScroll:true});
    }
    function approve(row,index) {
      const draft=api.getCatalog();
      if (busy || !draft || row.item.date<api.localDate() || classify(row.item,draft,api.getPublishedCatalog()).kind!=="ready") {
        message("Refresh the inbox before adding this show."); return;
      }
      const record=seed(row);
      draft.shows.push(record);
      try {
        api.stageCatalog(draft,record.artist+" added to the draft.");
        message(record.artist+" added to the draft. Use Review changes before publishing.");
        moveFocus(index);
      } catch { message("Couldn’t add this show. Check the draft status and try again."); }
    }
    async function toggle(row,index) {
      if (busy) return;
      const ticket=epoch, hidden=!row.item.hidden;
      busy=true; refresh.disabled=true;
      try {
        const value=await api.request("/scout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:row.item.id,hidden})});
        if(!valid(ticket)) return;
        row.item.hidden=value.hidden;
        draw(); moveFocus(index);
        message(hidden?"Dismissed. Restore it from Dismissed.":"Restored for review.");
      } catch { if(valid(ticket)) message("Couldn’t save that decision. Refresh the inbox and try again."); }
      finally { if(valid(ticket)) {busy=false;refresh.disabled=false;} }
    }
    function when(x) {
      return [api.formatDate(x.date)||"Date needed",api.formatTime(x.time)||"Time needed"].join("  ·  ")+(x.endTime?" – "+api.formatTime(x.endTime):"");
    }
    function card(row) {
      const x=row.item, n=el("article","sc-card sc-"+row.kind);
      n.tabIndex=-1; n.setAttribute("aria-label",x.artist||x.title||"Check post");
      const main=el("div","sc-info"),actions=el("div","sc-actions");
      const index=()=>Array.from(list.children).indexOf(n);
      const display=row.found||x;
      main.append(el("p","sc-time",when(display)),el("h3","",display.artist||display.title||"Check the original post"),
        el("p","sc-place",row.venue?.name||x.venueName||"Venue needed"));
      if (!row.found && x.title && clean(x.title)!==clean(x.artist) && x.artist) main.append(el("p","",x.title));
      if (row.reason) main.append(el("strong","sc-flag",row.reason));
      if (x.notes && !row.found) main.append(el("p","sc-evidence",x.notes.replace(/^Review required: /i,"").replace(/OCR text: /i,"On the poster — ")));
      if (!row.found && x.date && x.date>editionEnd) main.append(el("p","sc-later","After the current edition"));
      for (const s of (row.others||[]).slice(0,4)) {
        const comp=el("div","sc-compare");
        comp.append(el("span","","On schedule  ·  "+s.artist+"  ·  "+when(s)),button("Edit existing",()=>api.openShow(s.id)));
        main.append(comp);
      }
      for (const s of (row.otherReports||[]).slice(0,3)) {
        const comp=el("div","sc-compare");
        comp.append(el("span","","Also reported  ·  "+(s.artist||s.title)+"  ·  "+when(s)),link(s.sources[0].url,"Check source"));
        main.append(comp);
      }
      const refs=el("div","sc-refs");
      for (const s of x.sources) refs.append(link(s.url,instagram(s.url)?"Instagram post":s.label));
      if(x.seen!==box.scannedAt) refs.append(el("span","","Last seen "+stamp(x.seen)));
      main.append(refs);
      if(row.kind==="hidden") actions.append(button("Restore",()=>toggle(row,index())));
      else if(row.found) actions.append(button("Edit show",()=>api.openShow(row.found.id)));
      else {
        if(row.kind==="ready") actions.append(button("Approve for draft",()=>approve(row,index()),"sc-approve"));
        if (x.action && row.others.length) {
          actions.append(el("strong","sc-flag","Check the existing show before changing it."));
        } else {
          const label=row.kind==="ready"?"Edit first":row.others.length?"Add separate show":"Review details";
          actions.append(button(label,()=>api.openShow("",seed(row)),row.kind==="check" && !row.others.length?"sc-approve":""));
        }
        actions.append(button("Dismiss",()=>toggle(row,index()),"sc-dismiss"));
      }
      n.append(main,actions);
      return n;
    }
    async function load() {
      if (!api.isSignedIn() || busy) return;
      const ticket=epoch;
      busy=true; refresh.disabled=true;message("Loading suggestions…");
      try {
        const data=await api.request("/scout");
        if(!valid(ticket))return;
        box=data;draw();message("");
      } catch {
        if(valid(ticket)){
          // Never let an old approval button outlive a failed refresh.
          box=null; rows=[]; controls.hidden=true; list.replaceChildren(); checks.replaceChildren(); checks.hidden=true;
          filters.replaceChildren(); groupMenu.replaceChildren(); period.replaceChildren(new Option("All dates",""));
          badge.hidden=true; last.textContent="Refresh needed";
          message("Couldn’t load the latest inbox. Refresh to try again.");
          overview.hidden=false;overview.textContent="Show inbox  ·  Refresh needed";
        }
      } finally { if(valid(ticket)) {busy=false;refresh.disabled=false;} }
    }
    window.addEventListener("grl-owner-session",e=>{
      epoch++; busy=false; refresh.disabled=false; controls.hidden=true; box=null; rows=[]; q.value=search=filter=source.value="";
      period.replaceChildren(new Option("All dates",""));
      group="pending";limit=25;list.replaceChildren();checks.replaceChildren();checks.open=false;groupMenu.replaceChildren();review.hidden=true;
      filters.replaceChildren();badge.hidden=overview.hidden=true;last.textContent=overview.textContent=badge.textContent="";
      message("");
      if(e.detail.signedIn) load();
    });
    window.addEventListener("grl-owner-catalog",()=>{if(box) {message("");draw();}});
  };
})();
