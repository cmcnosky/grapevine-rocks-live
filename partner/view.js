(async()=>{
  const target=document.querySelector("section");
  const [id,key]=location.hash.slice(1).split(".");
  history.replaceState(null,"",location.pathname);
  const el=(tag,copy)=>{const n=document.createElement(tag);n.textContent=copy;return n};
  const fail=()=>target.replaceChildren(el("h1","Link unavailable"),el("p","Open the complete link you received from GRL. If it has expired, contact GRL for a new one."));
  if(!/^[a-f0-9-]{36}$/.test(id)||!/^[a-f0-9]{64}$/.test(key))return fail();
  try{
    const r=await fetch("https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site/partner/view",{
      method:"POST",body:JSON.stringify({id,key}),headers:{"Content-Type":"application/json"},credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(14000)
    });
    if(!r.ok)return fail();
    const data=await r.json();
    target.replaceChildren(el("p",data.partner),el("h1",data.title),el("p",data.terms));
    for(const [field,label] of [["monthly","monthly"],["annual","annually"]]){
      if(!data[field])continue;
      const row=el("article","");
      row.append(el("strong",Number(data[field]).toLocaleString("en-US",{style:"currency",currency:"USD"})+" "+label));
      const url=data[field+"Url"];
      if(/^https:\/\/buy\.stripe\.com\/[a-zA-Z0-9_-]+$/.test(url)){
        const a=el("a","Review "+field+" checkout ↗");
        a.href=url;a.target="_blank";a.rel="noreferrer";row.append(a);
      }
      target.append(row);
    }
    target.append(el("small","Private link expires "+new Date(data.expires*1000).toLocaleDateString("en-US",{dateStyle:"long",timeZone:"America/Chicago"})+"."));
    setTimeout(fail,Math.min(2147483647,Math.max(0,data.expires*1000-Date.now())));
    window.addEventListener("pagehide",()=>target.replaceChildren());
  }catch{target.replaceChildren(el("p","Could not reach GRL. Check your connection and reopen the original link."))}
})();
