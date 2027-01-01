(() => {
  "use strict";
  const api=window.GRLOwnerBridge;
  const mount=document.getElementById("desk-commerce");
  if(!api||!mount)return;
  function el(tag,text,props={}){
    const x=document.createElement(tag);
    if(text!=null)x.textContent=text;
    Object.assign(x,props);
    return x;
  }
  const action=(label,fn)=>el("button",label,{className:"secondary-button",type:"button",onclick:fn});
  const anchor=el("div",null,{className:"ed-desk-links"});
  mount.after(anchor);
  const content = document.getElementById("desk-content");
  const shortcuts = el("div",null,{className:"ed-desk-links"});
  if (content) {
    content.append(shortcuts);
    content.hidden = false;
  }
  const dialog=el("dialog",null,{className:"ed-desk"});
  const close=action("Close",()=>dialog.close());
  const head=el("div",null,{className:"ed-bar"}),title=el("h2",null,{id:"ed-desk-heading"});
  dialog.setAttribute("aria-labelledby",title.id);
  const body=el("div"),status=el("p",null,{role:"status"});
  head.append(title,close);dialog.append(head,body,status);
  document.body.append(dialog);
  dialog.addEventListener("close",()=>body.replaceChildren());
  new MutationObserver(()=>{if(dialog.open&&!api.isSignedIn())dialog.close()}).observe(mount.closest("[hidden]")||document.body,{attributes:true,subtree:true,attributeFilter:["hidden"]});
  const field=(box,name,caption,value="",type="text",required=false)=>{
    const wrap=el("label",caption);
    const input=el(type==="textarea"?"textarea":"input",null,{name,required,value:value||""});
    if(type!=="textarea")input.type=type;
    if(type==="number"){input.min="0";input.step="1"}
    wrap.append(input);box.append(wrap);return input;
  };
  const section=(parent,label,opened=false)=>{
    const group=el("details",null,{open:opened});group.append(el("summary",label));parent.append(group);return group;
  };
  const link=(text,href)=>el("a",text,{href,target:"_blank",rel:"noreferrer"});
  const send=(method,payload)=>api.request("/proposals",{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  const date=n=>new Date(n*1000).toLocaleString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})+" CT";
  const shows={"real-bartenders":"The Real Bartenders of Grapevine","late-night-lauren":"Late Night Lauren","garys-rock-run":"Gary’s Rock Run","melissa-on-main":"Melissa on Main","party-like-kelly":"Party Like Kelly"};
  function editorial(){
    const c=api.getCatalog(),d=c.edition.editorial||{};
    const form=el("form");body.append(form);
    const feature=section(form,"Homepage feature",true);
    feature.append(el("p","Choose a page on the GRL site. Leave the headline blank to use the standard feature."));
    field(feature,"featureLabel","Short label",d.featureLabel);
    field(feature,"featureTitle","Headline",d.featureTitle);
    const href=field(feature,"featureLink","GRL page or show link",d.featureLink);
    href.placeholder="#guide";
    field(feature,"through","Show through",d.through,"date");
    const tv=section(form,"GRL TV & Band of the Month");
    tv.append(el("p","Paste the Instagram reel or post link. Clear both fields for an episode to restore the regular selection."));
    field(tv,"band","Band",d.band||"The Halftones");
    field(tv,"bandMonth","Month and year",d.bandMonth||"January 2027");
    const reel=(container,k,label,value)=>{
      const i=field(container,k,label,value);
      i.placeholder="https://www.instagram.com/reel/…";
    };
    reel(tv,"bandUrl","Premiere link",d.bandUrl);
    for(const [k,name] of Object.entries(shows)){
      tv.append(el("h3",name));
      field(tv,k,"Episode title",d.episodes?.[k]?.title);
      reel(tv,k+"Url","Instagram link",d.episodes?.[k]?.url);
    }
    const info=section(form,"Monthly audience");
    info.append(el("p","Add the reporting period and both totals to show these numbers on Work with GRL."));
    field(info,"period","Reporting period",d.period);
    field(info,"monthlyViews","Monthly views",d.monthlyViews,"number");
    field(info,"monthlyReach","Accounts reached",d.monthlyReach,"number");
    const notes=section(form,"Closures & schedule notices");
    notes.append(el("p","Use a notice for a quiet night. Cancel any existing show separately so it also drops out of calendar subscriptions."));
    const rows=el("div");notes.append(rows);
    function add(n={}){
      const row=el("div",null,{className:"ed-notice-edit"});
      field(row,"date","Date",n.date,"date",true);
      const label=el("label","Venue"),select=el("select",null,{name:"venueId",required:true});
      select.append(new Option("Choose venue",""));
      for(const v of c.venues)select.append(new Option(v.name,v.id));
      select.value=n.venueId||"";
      label.append(select);row.append(label);
      field(row,"title","Notice",n.title||"No live music","text",true);
      row.append(action("Remove",()=>row.remove()));rows.append(row);
    }
    const past=(c.edition.notices||[]).filter(n=>n.date<api.localDate());
    (c.edition.notices||[]).filter(n=>n.date>=api.localDate()).forEach(add);
    notes.append(action("Add notice",()=>add()));
    const save=el("button","Stage changes",{className:"primary-button",type:"submit"});
    form.append(save);
    form.onsubmit=e=>{
      e.preventDefault();
      try{
        const data=new FormData(form),v=k=>String(data.get(k)||"").trim();
        const clean=k=>{
          const s=v(k);if(!s)return "";
          const m=s.match(/^https:\/\/(?:www\.)?instagram\.com\/(reel|p)\/([\w-]{5,24})\/?(?:\?.*)?$/);
          if(!m)throw Error("Use a link to an Instagram post or reel.");
          return "https://www.instagram.com/"+m[1]+"/"+m[2]+"/";
        };
        const featureLink=v("featureLink").split("#").length===2?"#"+v("featureLink").split("#")[1]:v("featureLink");
        if(v("featureTitle")&&!/^#(?:show|venue|series|guide|artist|tv|events|map|partners)(?:\/[\w%.-]+)?$/.test(featureLink))throw Error("Copy the GRL page address, including the part after #.");
        const editorial={featureLink,bandUrl:clean("bandUrl"),episodes:{}};
        for(const key of ["featureTitle","featureLabel","through","bandMonth","band","period","monthlyViews","monthlyReach"]) editorial[key]=v(key);
        for(const [id,label] of Object.entries(shows)){
          const url=clean(id+"Url"),title=v(id);
          if(Boolean(title)!==Boolean(url))throw Error("Include both title and link for "+label+".");
          if(title)editorial.episodes[id]={title,url};
        }
        const notices=[...past,...Array.from(rows.children,row=>{
          const [date,venueId,title]=Array.from(row.querySelectorAll("input,select"),i=>i.value.trim());
          const old=c.edition.notices?.find(n=>n.date===date&&n.venueId===venueId&&n.title===title);
          return old||{date,venueId,title};
        })];
        const next=api.getCatalog();
        if(JSON.stringify(c.edition)!==JSON.stringify(next.edition))throw Error("The schedule changed. Reopen this panel to use the newest edition.");
        Object.assign(next.edition,{editorial,notices});
        api.stageCatalog(next,"Editorial changes staged. Use Review changes to publish.");dialog.close();
      }catch(err){status.textContent=err.message;status.scrollIntoView()}
    };
  }
  async function channels(){
    const target=el("div");body.append(target);
    target.append(el("p","The site checks these accounts every 15 minutes. Public feeds can show only some posts. A failed check keeps the previous links on the site."));
    const data=await api.request("/channels");
    const channels=data.channels.filter(c=>["Instagram","Facebook","TikTok","YouTube"].includes(c.platform));
    for(const c of channels){
      const row=el("p"),state={public:c.platform==="Instagram"?"Public posts only":"Public feed",connected:"Connected",unavailable:"Could not read"}[c.state];
      row.append(el("strong",c.platform+" · "+state),el("br"),el("small","Checked "+date(c.checked)));target.append(row);
    }
    if(!channels.length)target.append(el("p","No checks recorded yet."));
    if(!data.instagramConfigured&&!channels.some(c=>c.platform==="Instagram"&&c.state==="connected"))
      target.append(el("p","Instagram can limit which public posts appear. The site also rechecks recent post links and the current guide. Full access needs the Instagram app set up on the publishing service, then a one-time sign-in with @grapevinerockslive."));
    if(data.instagramConfigured&&!channels.some(c=>c.platform==="Instagram"&&c.state==="connected"))
      target.append(link("Connect Instagram","https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/instagram/connect"));
    target.append(el("p","Use the public post link in GRL TV to feature a specific episode."),link("See the feed","../#social"));
  }
  async function proposals(){
    const box=el("div");body.append(box);
    const form=el("form"),receipt=el("div"),list=el("div");
    box.append(el("p","Links expire in 30 days. Anyone with the link can view that package. Share it directly with the intended partner."),receipt,form,el("h3","Active links"),list);
    field(form,"partner","Business name","","text",true);
    field(form,"title","Package title","","text",true);
    field(form,"terms","Benefits, terms and dates","","textarea",true);
    form.append(el("p","Enter at least one rate in USD. Optional Stripe links must match the rate and billing interval. Creating a link sends nothing and makes no charge."));
    for(const [key,label] of [["monthly","Monthly"],["annual","Annual"]]){
      const amount=field(form,key,label+" price","","number");
      amount.min="0.01";amount.step="0.01";
      field(form,key+"Url",label+" Stripe payment link","","url");
    }
    const create=el("button","Create private link",{type:"submit",className:"primary-button"});form.append(create);
    async function reload(){
      const data=await api.request("/proposals");
      list.replaceChildren();
      if(!data.proposals.length)list.append(el("p","No active links."));
      for(const p of data.proposals){
        const row=section(list,p.partner+" · "+p.title);
        row.append(el("p",p.terms),el("p",[p.monthly&&"$"+p.monthly+" monthly",p.annual&&"$"+p.annual+" annually","Expires "+date(p.expires)].filter(Boolean).join(" · ")),
          action("Revoke access",async()=>{
            if(!window.confirm("Revoke this link for "+p.partner+"? Existing Stripe subscriptions are unaffected."))return;
            try{await send("DELETE",{id:p.id});if(receipt.dataset.id===p.id)receipt.replaceChildren();await reload()}catch{status.textContent="Could not revoke access. Refresh and check the link."}
          }));
      }
    }
    form.onsubmit=async e=>{
      e.preventDefault();create.disabled=true;status.textContent="";
      try{
        const p=await send("POST",Object.fromEntries(new FormData(form)));
        receipt.dataset.id=p.id;receipt.replaceChildren(el("strong","Copy this link before closing. It can only be displayed once."));
        const input=field(receipt,"link","Private link",new URL("../partner/",location.href).href+"#"+p.id+"."+p.key);
        input.readOnly=true;
        receipt.append(action("Copy link",async e=>{try{await navigator.clipboard.writeText(input.value);e.target.textContent="Copied"}catch{input.select()}}));
        form.reset();receipt.scrollIntoView();await reload();
      }catch{status.textContent="Check the package name, rates and Stripe links. If the connection dropped, check active links before trying again.";status.scrollIntoView()}
      finally{create.disabled=false}
    };
    await reload();
  }
  async function newsletters(){
    const response=await api.request("/newsletters");
    if(!dialog.open||title.textContent!=="Email drafts")return;
    const off=response.delivery==="disabled";
    const trial=response.delivery==="trial";
    body.append(el("p",off?"Delivery is off. You can edit and approve drafts here without sending email.":
      (trial?"Test mode. Only the test address can receive messages.":"Live delivery. Only confirmed subscribers can receive a guide.")+" Approval alone does not send a guide."));
    if(!off)body.append(el("p",response.ready+" confirmed · "+response.summary.map(x=>x.n+" "+x.state).join(" · ")));
    const add=el("form");
    const source=field(add,"permalink","Missing an issue? Paste the Instagram post or reel link.","","url",true);
    source.placeholder="https://www.instagram.com/p/…";
    const create=action("Open or create draft",null);
    create.type="submit";
    const feedback=el("p","",{role:"status"});
    add.append(create,feedback);
    add.onsubmit=async e=>{
      e.preventDefault();create.disabled=true;
      try{
        const result=await api.request("/newsletters",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"create",url:source.value})});
        let panel=Array.from(body.querySelectorAll("details")).find(x=>x.dataset.issue===result.issue.url);
        if(!panel){panel=renderPanel(result.issue);welcome.after(panel)}
        panel.open=true;panel.scrollIntoView({block:"start"});source.value="";
        feedback.textContent="Draft opened. Check the original before approving.";
        empty.hidden=true;
      }catch{feedback.textContent="Couldn’t open that link. Paste a direct Instagram post or reel URL and try again."}
      finally{create.disabled=false}
    };
    body.append(add);
    const w=response.welcome;
    const welcome=section(body,"Welcome email · "+w.held+" held");
    const proof=(box,text)=>{
      const preview=el("p",text);preview.style.whiteSpace="pre-wrap";preview.style.overflowWrap="anywhere";box.append(preview);
    };
    welcome.append(el("h3",w.subject));proof(welcome,w.preview);
    const empty=el("p","No imported guides yet.",{hidden:!!response.issues.length});body.append(empty);
    function renderPanel(entry){
      const panel=section(body,entry.subject);
      panel.dataset.issue=entry.url;
      const render=(item)=>{
        panel.replaceChildren(el("summary",date(item.published)+" · "+item.subject));
        if(item.released){
          panel.append(el("p","Released "+date(item.released)+". This version is locked."));proof(panel,item.preview);return;
        }
        panel.append(link("Check original on Instagram",item.url));
        const subject=field(panel,"subject","Subject",item.subject,"text",true);
        const content=field(panel,"content","Message",item.content,"textarea",true);
        subject.maxLength=120;content.maxLength=8000;content.rows=6;
        const note=el("p","",{role:"status"});
        let release,key;
        const write=async(actionName)=>{
          if(actionName==="release" && (!key?.value.trim()||!window.confirm("Send this exact version to "+response.ready+" confirmed "+(trial?"test ":"")+"recipient(s)? This cannot be undone.")))return;
          save.disabled=approve.disabled=subject.disabled=content.disabled=true;
          if(release)release.disabled=true;
          try{
            const reply=await api.request("/newsletters",{method:"POST",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({action:actionName,url:item.url,revision:item.revision,subject:subject.value,content:content.value,...(actionName==="release"?{confirm:true,accessKey:key.value.trim()}:{} )})});
            if(panel.isConnected)render(reply.issue);
          }catch{
            subject.disabled=content.disabled=false;if(key)key.value="";
            note.textContent="Couldn’t confirm the change. Copy any edits, then reopen Email drafts to check the latest version.";
          }
        };
        const save=action("Save draft",()=>write("save"));
        const approve=action("Approve this version",()=>write("approve"));
        const update=()=>{
          const dirty=subject.value!==item.subject||content.value!==item.content;
          save.disabled=!dirty||!subject.value.trim()||!content.value.trim();
          approve.disabled=dirty||!!item.approved&&!item.expired;
          if(release)release.disabled=dirty||!response.ready;
          note.textContent=dirty?"Save to preview changes. Editing clears approval.":item.expired?"Approval expired. Review this copy before approving again.":item.approved?(off?"Approved · delivery off":"Approved for 24 hours. No email sent yet."):"Draft · review the saved copy below";
        };
        subject.oninput=content.oninput=update;update();
        panel.append(save,note,el("h3","Saved preview"),el("strong",item.subject));
        proof(panel,item.preview);panel.append(approve);
        if(!off && item.approved && !item.expired){
          key=field(panel,"subscriberKey","Subscriber access key","","password");key.autocomplete="off";
          release=action(trial?"Send test guide":"Send approved guide",()=>write("release"));
          panel.append(release);update();
        }
      };
      render(entry);return panel;
    }
    response.issues.forEach(renderPanel);
  }
  function help(){
    for(const [name,text] of [
      ["Change a show","Open Shows and select the date or artist. Edit the time or cancel the listing. Review changes, then publish. Check the public guide."],
      ["Build a series","Open recurring shows, choose a starting show and frequency, and skip any exception dates. Edit an individual show later for a one-off change."],
      ["Prepare the guide","Add closures in Homepage & TV. Publish the schedule, then open the guide export. Choose the weekday or weekend range, check venues, download the images and copy the caption."],
      ["Feature coverage","Open Homepage & TV to set this week’s headline, episode links and Band of the Month. Use Social feeds to check the last read for each network."],
      ["Work with a partner","Open Private packages. Add terms, prices and matching Stripe payment links. Copy the private link and share it directly. Revoke it to close access."],
      ["Open the shop","In Merchandise, save the full public storefront address. Check the Merch link on a phone."]]){
      body.append(el("h3",name),el("p",text));
    }
  }
  for(const [name,fn] of [["Homepage & TV",editorial],["Social feeds",channels],["Email drafts",newsletters],["Private packages",proposals],["Quick start",help]]){
    (fn === proposals || !content ? anchor : shortcuts).append(action(name,async()=>{
      if(!api.isSignedIn())return;
      title.textContent=name;status.textContent="";body.replaceChildren();dialog.showModal();dialog.scrollTop=0;
      try{await fn()}catch{status.textContent="This section could not load. Close it and try again."}
    }));
  }
})();
