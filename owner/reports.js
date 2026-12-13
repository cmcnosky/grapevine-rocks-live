(() => {
  const format = n => Number(n).toLocaleString("en-US");
  const safe = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const dateText = day => new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(day+"T12:00:00Z"));
  const period = key => new Intl.DateTimeFormat("en-US",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(key+"-01T12:00:00Z"));
  const before = key => {const d = new Date(key+"-01T12:00:00Z"); d.setUTCMonth(d.getUTCMonth()-1); return d.toISOString().slice(0,7);};
  const elapsed = n => [n>=3600?Math.floor(n/3600)+"h":"",n>=60?Math.floor(n%3600/60)+"m":"",n<3600?Math.round(n%60)+"s":""].filter(Boolean).join(" ");
  const quote = s => '"'+String(s).replace(/^[\s]*[+@\-=]/,"'$&").replace(/"/g,'""')+'"';
  const fields = {
    impressions:"Listing views",showViews:"Details opened",venueViews:"Venue profiles",directions:"Directions",
    website:"Website clicks",ticketClicks:"Ticket clicks",reservations:"Reservation clicks",calendarAdds:"Calendar clicks",
    shares:"Shares or copies",featuredViews:"Featured views",
  };
  const siteFields = {page:"Page views",activeSeconds:"Active time",sponsorViews:"Ad views",sponsorClicks:"Ad clicks",
    inquiryStart:"Inquiries started",inquirySent:"Inquiries sent",checkoutClicks:"Checkout clicks"};
  const sum = (rows,key)=>rows.reduce((n,r)=>n+(r.metric===key?r.total:0),0);

  window.GRLInstallReports = ({trigger,request,getCatalog,isSignedIn}) => {
    const modal=document.createElement("dialog");
    modal.className="grl-report";
    modal.setAttribute("aria-labelledby","grl-report-title");
    document.body.append(modal);
    let serial=0,report,exportRows,returnTo;
    const clear=()=>{serial++;report=null;exportRows=null;modal.replaceChildren();};
    addEventListener("grl-owner-session",e=>{if (!e.detail?.signedIn) {modal.close();clear();}});
    modal.addEventListener("close",()=>{clear();if(isSignedIn())returnTo?.focus();});
    const byId = id => modal.querySelector("#"+id);
    function display(){
      const month=byId("report-month").value, venue=byId("report-venue").value;
      const catalog=getCatalog();
      const venueName=catalog.venues.find(v=>v.id===venue)?.name || (venue || "All venues");
      const relevant=report.rows.filter(row=>!venue||row.venue===venue);
      const current=relevant.filter(row=>row.month===month);
      const previous=relevant.filter(row=>row.month===before(month));
      const fieldsUsed=venue?fields:{...siteFields,...fields};
      const formatKey=(k,val)=>k==="activeSeconds"?elapsed(val):format(val);
      exportRows=[["Venue","Metric",month,before(month)]];
      const cards=Object.entries(fieldsUsed).map(([key,label])=>{
        const value=sum(current,key);
        const compare=sum(previous,key);
        const hasBaseline=report.firstDay && report.firstDay.slice(0,7)<=before(month);
        exportRows.push([venueName,key==="activeSeconds"?"Active seconds":label,value,hasBaseline?compare:""]);
        return '<div><dt>'+label+'</dt><dd>'+formatKey(key,value)+'</dd>'+
          (hasBaseline?'<small>Previous month · '+formatKey(key,compare)+'</small>':'')+'</div>';
      }).join("");
      const entries=new Map();
      for (const row of current) {
        if(!["impressions","showViews","ticketClicks","shares","featuredViews","calendarAdds"].includes(row.metric))continue;
        if(!entries.has(row.subject))entries.set(row.subject,{});
        entries.get(row.subject)[row.metric]=row.total;
      }
      const head=["Show","Listing views","Details","Ticket clicks","Shares or copies","Featured views","Calendar clicks"];
      const ratings=Array.from(entries,([id,x])=>{
        const show=catalog.shows.find(item=>item.id===id);
        return [show?[show.date,show.title || show.artist].join(" · "):id,x.impressions||0,x.showViews||0,x.ticketClicks||0,x.shares||0,x.featuredViews||0,x.calendarAdds||0];
      }).sort((a,b)=>b[1]-a[1]||b[2]-a[2]);
      exportRows.push([],head,...ratings);
      const pages=current.filter(r=>r.metric==="page").map(r=>[r.subject,r.total,sum(current.filter(x=>x.subject===r.subject),"activeSeconds")]);
      if(!venue)exportRows.push([],["Page","Views","Active seconds"],...pages);
      const table=(titles,rows)=>'<div class="report-table" role="region" aria-label="'+titles[0]+' activity" tabindex="0"><table><thead><tr>'+titles.map(x=>'<th scope="col">'+safe(x)+'</th>').join("")+'</tr></thead><tbody>'+
        rows.map(row=>'<tr>'+row.map((x,i)=>i?'<td>'+safe(x)+'</td>':'<th scope="row">'+safe(x)+'</th>').join("")+'</tr>').join("")+'</tbody></table></div>';
      const payments=report.payments.filter(p=>new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(p.event_time*1000)).slice(0,7)===month);
      byId("report-body").innerHTML='<h3>'+safe(venueName)+' · '+period(month)+'</h3>'+
        (!current.length?'<p class="report-empty">No activity recorded for this selection.</p>':'')+
        (report.firstDay?'<p>Tracking began '+dateText(report.firstDay)+'. Latest activity on '+dateText(report.lastDay)+'.</p>':'')+
        '<dl>'+cards+'</dl>'+
        (ratings.length?'<h3>Show activity</h3>'+table(head,ratings):'')+
        (!venue&&pages.length?'<h3>Pages</h3>'+table(["Page","Views","Active time"],pages.map(([name,n,sec])=>[name,n,elapsed(sec)])):'')+
        '<p>Counts include repeat visits. A listing view means at least 20% of the listing was on screen. Details include inline opens and show pages. Clicks do not confirm bookings or sales.'+
        (!venue?' Active time counts focused browsing and pauses after one minute without input.':'')+' People who opt out are excluded.</p>'+
        (!venue?'<section class="report-billing"><h3>Payment activity</h3>'+
          (report.billingConnected?'<p>Signed notifications from Stripe, filtered from the latest 100 records.</p>':'<p>Stripe payment reporting is disconnected. Checkout clicks are counted separately.</p>')+
          (payments.length?table(["Date","Event","Amount"],payments.map(p=>[new Date(p.event_time*1000).toLocaleDateString("en-US",{timeZone:"America/Chicago"}),p.event_type,p.amount==null?"—":format(p.amount/100)+" "+(p.currency || "").toUpperCase()])):'')+'</section>':'');
    }
    function download(){
      if(!isSignedIn() || !exportRows)return;
      const file=new Blob(["\ufeff"+exportRows.map(row=>row.map(quote).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
      const a=document.createElement("a");a.download="GRL-"+(byId("report-venue").value||"guide")+"-"+byId("report-month").value+".csv";
      a.href=URL.createObjectURL(file);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
    }
    async function open(button){
      if(!isSignedIn())return;
      returnTo=button;
      const generation=++serial;
      modal.innerHTML='<header><h2 id="grl-report-title">Guide reports</h2><button id="report-close" type="button">Close ×</button></header><section class="report-inside"><p role="status">Loading reports…</p></section>';
      byId("report-close").onclick=()=>modal.close();
      if(!modal.open)modal.showModal();
      const area=modal.querySelector(".report-inside");
      try {
        const payload=await request("/reports");
        if(!modal.open || generation!==serial || !isSignedIn())return;
        report=payload;
        const months=[report.today.slice(0,7)];
        for(let i=0;i<12;i++)months.push(before(months.at(-1)));
        const venues=[...getCatalog().venues].sort((a,b)=>a.name.localeCompare(b.name));
        area.innerHTML='<div class="report-controls"><label>Month<select id="report-month">'+months.map(m=>'<option value="'+m+'">'+period(m)+'</option>').join("")+'</select></label>'+
          '<label>Venue<select id="report-venue"><option value="">All venues</option>'+venues.map(v=>'<option value="'+safe(v.id)+'">'+safe(v.name)+'</option>').join("")+'</select></label>'+
          '<button type="button" id="report-download">Export CSV</button><button type="button" id="report-print">Print / PDF</button></div><div id="report-body"></div>';
        byId("report-month").onchange=byId("report-venue").onchange=display;
        byId("report-download").onclick=download;
        byId("report-print").onclick=()=>window.print();
        display();
      } catch {
        if(generation!==serial || !modal.open)return;
        area.innerHTML='<p role="alert">Couldn’t load reports. Check your connection or sign in again.</p><button type="button">Retry</button>';
        area.querySelector("button").onclick=()=>open(button);
      }
    }
    document.addEventListener("click",event=>{
      const button=event.target.closest("#owner-reports-trigger");
      if(button) open(button);
    });
  };
})();
