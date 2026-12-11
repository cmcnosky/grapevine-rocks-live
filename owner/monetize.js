(() => {
  "use strict";
  const kinds = { booking:"Band bookings", fillIn:"Venue fill-ins", bandOptIn:"Band opt-ins" };
  const states = { new:"New", reviewed:"In progress", confirmed:"Confirmed", closed:"Closed" };
  const fields = {
    features:[["showId","Show","show"],["starts","Starts","date"],["ends","Ends","date"]],
    tickets:[["showId","Show","show"],["mode","Ticket button","ticketMode"],["url","Official ticket page","url",500]],
    venues:[["venueId","Venue","venue"],["text","Introduction","textarea",420],["imageUrl","Approved photo URL (optional)","url",500,false],["reserveUrl","Reservations URL (optional)","url",500,false]],
    sponsor:[["name","Sponsor name","text",85],["text","Offer or short message","textarea",200],["url","Sponsor link","url",500],["starts","Starts","date"],["ends","Ends","date"]]
  };
  const container = (tag, cls, value) => {
    const el = document.createElement(tag); if(cls)el.className=cls; if(value!=null)el.textContent=value; return el;
  };
  const button = (s, type="button", cls="secondary-button") => {
    const b=container("button",cls,s); b.type=type; return b;
  };
  const field = (name,label,type,max,required=true) => {
    const outer=container("label","rev-field");
    const input=container(type==="textarea"?"textarea":["show","venue","ticketMode"].includes(type)?"select":"input");
    if(input.tagName==="INPUT")input.type=type;
    input.name=name;
    input.required=required;
    if(max)input.maxLength=max;
    outer.append(container("span","",label),input);
    return {outer,input};
  };
  const stamp = s => new Intl.DateTimeFormat("en-US",{dateStyle:"medium",timeStyle:"short",timeZone:"America/Chicago"}).format(new Date(s));
  window.GRLInstallCommerce = ({trigger, getCatalog, request, isSignedIn}) => {
    if(!trigger) return;
    let snapshot, rows, generation=0, dirty=false, pending=false;
    const dialog=container("dialog","modal rev-dialog");
    dialog.setAttribute("aria-labelledby","rev-dialog-title");
    const head=container("header","rev-head");
    const title=container("h2","","Revenue & bookings"); title.id="rev-dialog-title";
    const close=button("Close"); head.append(title,close);
    const status=container("p","rev-status"); status.setAttribute("role","status"); status.setAttribute("aria-live","polite");
    const tools=container("div","rev-controls");
    const inboxBtn=button("Private inbox"), settingsBtn=button("Site settings"), reload=button("Reload");
    tools.append(inboxBtn,settingsBtn,reload);
    const inbox=container("section","rev-inbox"), settings=container("section","rev-settings");
    const form=container("form"); form.noValidate=true; settings.append(form); settings.hidden=true;
    dialog.append(head,status,tools,inbox,settings); document.body.append(dialog);
    const setStatus=(text,error=false)=>{status.textContent=text; status.classList.toggle("rev-error",error);};
    const errorText=e=>e?.status===401?"Your GRL session ended. Close this panel and sign in again.":e?.payload?.error||"Could not reach the GRL service. Try reloading.";
    const good=()=>dialog.open&&isSignedIn();
    function choose(inboxOpen) {
      inbox.hidden=!inboxOpen; settings.hidden=inboxOpen;
      inboxBtn.setAttribute("aria-pressed",String(inboxOpen)); settingsBtn.setAttribute("aria-pressed",String(!inboxOpen));
    }
    function stop() {
      if(pending||dirty&&!window.confirm("Close without saving these settings?")) return;
      dialog.close();
    }
    close.addEventListener("click",stop);
    dialog.addEventListener("cancel", e=>{e.preventDefault();stop();});
    dialog.addEventListener("close",()=>{generation++;snapshot=null;rows=null;dirty=false;pending=false;inbox.replaceChildren();form.replaceChildren();trigger.focus();});
    inboxBtn.addEventListener("click",()=>choose(true));
    settingsBtn.addEventListener("click",()=>choose(false));
    reload.addEventListener("click",()=>{if(!pending&&(!dirty||window.confirm("Reload and discard unsaved changes?")))load();});
    trigger.addEventListener("click",()=>{if(!isSignedIn()||dialog.open)return;dialog.showModal();choose(true);load();});
    async function load() {
      const id=++generation; tags(true); setStatus("Loading your GRL settings…");
      inbox.replaceChildren();form.replaceChildren();snapshot=null;rows=null;dirty=false;
      try {
        const [config,data] = await Promise.all([request("/commerce"),request("/commerce-requests")]);
        if(id!==generation||!good())return;
        snapshot=config;rows=data.requests;renderSettings();renderInbox();setStatus("");
      }catch(e){if(id===generation&&good())setStatus(errorText(e),true);}
      finally{if(id===generation)tags(false);}
    }
    function tags(busy) {pending=busy; form.inert=busy; inbox.inert=busy; reload.disabled=busy; close.disabled=busy; dialog.setAttribute("aria-busy",String(busy));}
    function renderInbox(filter="new"){
      const title=container("h3","","Requests");
      const help=container("p","rev-help","Only signed-in GRL managers see these details. These requests do not contact bands or confirm bookings automatically.");
      const publicPage=container("a","rev-text-link","Open public request forms"); publicPage.href="../bookings.html"; publicPage.target="_blank"; publicPage.rel="noopener";
      const sel=field("filter","Show","venue",0,false);
      for(const [id,label] of Object.entries({new:"New requests",reviewed:"In progress",confirmed:"Confirmed",roster:"Approved fill-in roster",closed:"Closed",all:"All requests"})) sel.input.add(new Option(label,id));
      sel.input.value=filter;
      sel.input.addEventListener("change",()=>renderInbox(sel.input.value));
      inbox.replaceChildren(title,help,publicPage,sel.outer);
      const displayed=rows.filter(r=>filter==="all"||filter==="roster"&&r.kind==="bandOptIn"&&r.status==="confirmed"||r.status===filter);
      if(!displayed.length){inbox.append(container("p","rev-empty","Nothing in this view."));return;}
      for(const row of displayed){
        const card=container("article","rev-record");
        const h=container("h4","",row.artist||row.place||row.name); card.append(h,container("p","rev-chip",kinds[row.kind]+" · "+states[row.status]));
        for(const value of [row.date&&[row.date,row.time&&row.time+" CT",row.place,row.budget].filter(Boolean).join(" · "),row.style,row.details,[row.name,row.email].filter(Boolean).join(" · "),stamp(row.receivedAt)])if(value)card.append(container("p","",value));
        if(row.link) {
          const link=new URL(row.link);if(link.protocol==="https:"){const a=container("a","rev-text-link","Official artist page");a.href=link.href;a.target="_blank";a.rel="noopener";card.append(a);}
        }
        const actions=container("div","rev-controls");
        const update=button(row.status==="new"?"Review":"Resume");
        update.addEventListener("click",()=>change(row,"reviewed",filter));
        const confirm=button(row.kind==="bandOptIn"?"Approve this band":"Mark confirmed");
        confirm.addEventListener("click",()=>change(row,"confirmed",filter));
        const archive=button(row.kind==="bandOptIn"?"Close / remove from roster":"Close request");
        archive.addEventListener("click",()=>change(row,"closed",filter));
        const remove=button("Delete record");
        remove.addEventListener("click",()=>{if(window.confirm("Permanently delete this private record?"))change(row,"delete",filter);});
        if(row.status!=="reviewed"&&row.status!=="confirmed")actions.append(update);
        if(row.status!=="confirmed"&&row.status!=="closed")actions.append(confirm);
        if(row.status!=="closed")actions.append(archive);
        if(row.status==="closed")actions.append(remove);
        card.append(actions);inbox.append(card);
      }
    }
    async function change(row,newStatus,filter){
      if(pending||!good())return;
      const id=generation; tags(true);
      try{
        const endpoint="/commerce-requests/"+encodeURIComponent(row.id);
        if(newStatus==="delete"){
          await request(endpoint,{method:"DELETE"}); rows=rows.filter(v=>v.id!==row.id);
        }else{
          const saved=await request(endpoint,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:newStatus,previous:row.status})});
          row.status=saved.status;
        }
        if(id===generation&&good()){renderInbox(filter);setStatus(newStatus==="delete"?"Request deleted.":"Request updated.");}
      }catch(e){if(id===generation&&good())setStatus(errorText(e),true);}
      finally{if(id===generation)tags(false);}
    }
    function inputGroup(key,record,canRemove=true) {
      const group=container("div","rev-entry");
      const catalog=getCatalog();
      let ticketMode=null, ticketURL=null, ticketLabel=null;
      for(const spec of fields[key]){
        const [name,label,type,...more]=spec;
        const {outer,input}=field(name,label,type,...more);
        if(type==="show"||type==="venue"){
          input.add(new Option(type==="show"?"Choose a published show":"Choose a published venue",""));
          const source=type==="show"?[...(catalog?.shows||[])].reverse().sort((a,b)=>String(b.date||"").localeCompare(a.date||"")):catalog?.venues||[];
          for(const item of source){
            if(type==="show"){
              const venue=catalog.venues.find(v=>v.id===item.venueId)?.name;
              input.add(new Option([item.date,item.title||item.artist,venue].filter(Boolean).join(" · "),item.id));
            }else input.add(new Option(item.name,item.id));
          }
        }
        if(type==="ticketMode"){
          for(const [value,label] of [["link","Show an official ticket link"],["closed","Show ‘Online ticket sales closed’"],["hidden","Hide the ticket button"]])input.add(new Option(label,value));
          ticketMode=input;
        }
        if(key==="tickets"&&name==="url"){ticketURL=input;ticketLabel=outer;}
        input.value=record?.[name]||(type==="ticketMode"?"link":"");
        group.append(outer);
      }
      if(ticketMode){
        const adjust=()=>{
          const showURL=ticketMode.value==="link";
          ticketLabel.hidden=!showURL;
          ticketURL.disabled=!showURL;
          ticketURL.required=showURL;
        };
        ticketMode.addEventListener("change",adjust);
        adjust();
      }
      if(canRemove){const remove=button(key==="tickets"?"Restore default":"Remove");remove.addEventListener("click",()=>{group.remove();dirty=true;});group.append(remove);}
      return group;
    }
    function configGroup(key,title,note,max){
      const section=container("details","rev-group");
      section.append(container("summary","",title),container("p","rev-help",note));
      const list=container("div","rev-entries");list.dataset.rows=key;
      const add=button("Add "+({features:"show feature",tickets:"ticket setting",venues:"venue upgrade",sponsor:"sponsor"}[key]));
      const entries=key==="sponsor"?(snapshot.sponsor?[snapshot.sponsor]:[]):snapshot[key];
      for(const v of entries)list.append(inputGroup(key,v));
      add.addEventListener("click",()=>{
        if(list.children.length>=max){setStatus("Remove an existing entry before adding another.",true);return;}
        const entry=inputGroup(key,{});list.append(entry);dirty=true;entry.querySelector("input,select,textarea").focus();
      });
      section.append(list,add);return section;
    }
    function renderSettings(){
      const intake=container("fieldset","rev-group");
      intake.append(container("legend","","Open request forms"),container("p","rev-help","Leave these off until someone on GRL is ready to check the private inbox. Turning on a form does not enable payments or send messages."));
      for(const [key,label] of Object.entries(kinds)){
        const box=container("input");box.type="checkbox";box.name=key;box.checked=snapshot.intake[key];
        const wrap=container("label","rev-check");wrap.append(box,container("span","",label));intake.append(wrap);
      }
      const approval=container("input");approval.type="checkbox";approval.name="confirmApproved";
      const agree=container("label","rev-check rev-confirm");agree.append(approval,container("span","","I have approval for new or changed sponsors, paid placements, and venue assets."));
      const save=button("Save settings","submit","primary-button");
      const note=container("p","rev-help","Saved settings take effect on the live site without publishing a calendar draft.");
      form.replaceChildren(container("h3","","Site settings"),intake,
        configGroup("sponsor","Homepage sponsor","One labeled sponsor under Tonight’s Live Music. Times follow Grapevine’s local date.",1),
        configGroup("features","Paid show features","Select a published show and the days the paid placement should appear.",16),
        configGroup("tickets","Ticket links & status","Change a link, mark online sales closed when confirmed, or hide the button. The show stays on the calendar. Restore default removes your override.",60),
        configGroup("venues","Venue upgrades","Optional venue page copy, licensed imagery, and reservation links.",32),
        agree,note,save);
      form.oninput=()=>{dirty=true;};
      form.onsubmit=async (e)=>{
        e.preventDefault();
        if(pending||!good()||!snapshot)return;
        for(const input of form.querySelectorAll("input, textarea, select")){
          if(!input.checkValidity()){
            const group=input.closest("details");if(group)group.open=true;input.reportValidity();input.focus();
            return;
          }
        }
        const id=generation; const data={version:snapshot.version,confirmApproved:approval.checked,intake:{}};
        for(const key of Object.keys(kinds))data.intake[key]=form.elements.namedItem(key).checked;
        for(const key of Object.keys(fields)){
          const group=form.querySelector('[data-rows="'+key+'"]');
          const compiled=[...group.children].map(entry=>Object.fromEntries([...entry.querySelectorAll("input, textarea, select")].map(x=>[x.name,x.value.trim()])));
          data[key]=key==="sponsor"?compiled[0]||null:compiled;
        }
        setStatus("Saving site settings…"); tags(true); save.disabled=true;
        try{
          const saved=await request("/commerce",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
          if(id!==generation||!good())return;
          snapshot=saved;dirty=false;approval.checked=false;setStatus("Site settings saved.");
        }catch(err){if(id===generation&&good())setStatus(errorText(err),true);}
        finally{if(id===generation){tags(false);save.disabled=false;}}
      };
    }
  };
})();
