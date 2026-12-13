// Anonymous counters only. No persistent identifiers, referrers, form fields or search terms.
(() => {
  if (navigator.webdriver || navigator.globalPrivacyControl || navigator.doNotTrack === "1" ||
      !window.GRLCommerceURL || !window.crypto?.randomUUID || !window.IntersectionObserver) return;
  const endpoint = new URL("metrics", window.GRLCommerceURL);
  const count = new Map();
  const seen = new Set();
  let page, id, last = performance.now(), input = last, focused = document.hasFocus();
  const track = (metric, subject = page) => {
    if (!subject || !/^[\w-]{1,180}$/.test(subject)) return;
    const key = metric + ":" + subject;
    count.set(key,(count.get(key) || 0) + 1);
  };
  window.GRLTrack = track;
  function send(body, retry=true) {
    fetch(endpoint,{method:"POST", mode:"cors",credentials:"omit",referrerPolicy:"no-referrer",keepalive:true,
      headers:{"Content-Type":"application/json"},body}).then(r=>{
        if (!r.ok && r.status>=500) throw new Error();
      }).catch(()=>{if (retry && !document.hidden) setTimeout(()=>send(body,false),3500);});
  }
  function flush() {
    const items = [];
    // Preserve fractional seconds without revisiting them in this batch.
    for (const [key,value] of Array.from(count)) {
      const [metric,subject] = key.split(":");
      let left = Math.floor(value);
      count.delete(key);
      if (value>left) count.set(key,value-left);
      while (left>0) {
        const total = Math.min(left,metric==="activeSeconds"?90:25);
        items.push({metric,subject,total});
        left -= total;
      }
    }
    while (items.length) send(JSON.stringify({id:crypto.randomUUID(),items:items.splice(0,48)}));
  }
  function measure() {
    const now=performance.now();
    const delta=Math.min(input+60000,now)-last;
    if (page && focused && delta>0) {
      const key="activeSeconds:"+page;
      count.set(key,(count.get(key)||0)+delta/1000);
    }
    last=now;
  }
  const reset = () => {measure();input=last;};
  for (const name of ["pointerdown","keydown","scroll","touchstart"]) addEventListener(name,reset,{passive:true});
  function suspend(){measure();focused=false;flush();}
  function resume(){reset();focused=!document.hidden && document.hasFocus();}
  addEventListener("focus",resume);
  addEventListener("blur",suspend);
  addEventListener("pagehide",suspend);
  addEventListener("pageshow",resume);
  document.addEventListener("visibilitychange",()=>document.hidden?suspend():resume());
  setInterval(()=>{measure();flush();},30000);
  const rowSelector="[data-event-id],.grl-tonight-list li,.grl-paid-feature li,.grl-sponsor";
  const eventId = el => el?.dataset.eventId || el?.querySelector('a[href^="#show/"]')?.hash.split("/")[1];
  const venueId = el => el?.dataset.venueId || el?.querySelector('a[href^="#venue/"]')?.hash.split("/")[1] || (page==="venue"?id:null);
  const observer=new IntersectionObserver(entries=>{
    for (const {target,isIntersecting,intersectionRatio} of entries) {
      if (!isIntersecting || intersectionRatio<0.2 || !target.isConnected || document.hidden) continue;
      const sponsor=target.matches(".grl-sponsor");
      const metric=sponsor?"sponsorViews":target.closest(".grl-paid-feature")?"featuredViews":"impressions";
      const subject=sponsor?page:eventId(target);
      const key=metric+":"+subject;
      if (subject && !seen.has(key)){seen.add(key);track(metric,subject);}
      observer.unobserve(target);
    }
  },{threshold:0.2});
  function observe() {
    observer.disconnect();
    document.querySelectorAll(rowSelector).forEach(el=>{if(!el.matches(".grl-show-page"))observer.observe(el);});
  }
  let raf;
  const main=document.getElementById("main") || document.querySelector("main");
  if (main) new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(observe);}).observe(main,{childList:true,subtree:true});
  function navigate(){
    measure();
    const [route,subject]=location.hash.slice(1).split("/");
    const next=location.pathname.includes("/shop/")?"shop":route || "home";
    if (next===page && id===subject) return;
    page=next;id=subject;seen.clear();track("page");
    if (page==="venue") track("venueViews",id);
    if (page==="show") track("showViews",id);
    observe();
  }
  addEventListener("hashchange",navigate);navigate();
  document.addEventListener("click",e=>{
    const a=e.target.closest("a,button");
    if(!a)return;
    const row=a.closest(rowSelector+",[data-venue-id],.grl-venue-card") || a.closest("li");
    const show=eventId(row), venue=venueId(row);
    if (a.matches('.grl-details-toggle[aria-expanded="false"]')) track("showViews",show || "");
    if (a.id==="grl-download-show") track("calendarAdds",show || "");
    if (a.matches(".grl-ticket-action")) track("ticketClicks",show || "");
    if (a.closest(".grl-sponsor")) track("sponsorClicks");
    if (a.matches("[data-checkout]") || a.hostname==="buy.stripe.com") track("checkoutClicks");
    if (venue && a.hostname && a.hostname!==location.hostname) {
      if (/\/maps\/|maps\.apple\.com/.test(a.href)) track("directions",venue);
      else if (/reservations/i.test(a.textContent)) track("reservations",venue);
      else if (/website|official site|venue site/i.test(a.textContent)) track("website",venue);
    }
  },true);
})();
