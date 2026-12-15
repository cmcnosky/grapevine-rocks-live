(() => {
  "use strict";
  const types = {
    booking: {
      short:"Book a band", title:"Ask about booking a band",
      help:"Tell GRL about your event. This goes to GRL, not directly to an artist. Sending it does not reserve a date.",
      permission:"GRL may contact me about this request.",
      fields:[["artist","Band or artist (optional)","text",140],["date","Event date","date"],["time","Start time (optional, Central)","time"],["place","Venue or city","text",140],["budget","Budget or range","text",60],["details","Anything else? (optional)","textarea",800]]
    },
    fillIn: {
      short:"Fill an opening", title:"Request a fill-in band",
      help:"For venue or promoter contacts. Include the start time and guaranteed pay. GRL does not guarantee a replacement.",
      permission:"I’m authorized to request a band for this opening and GRL may contact me.",
      fields:[["place","Venue and city","text",140],["date","Show date","date"],["time","Start time (Central)","time"],["budget","Guaranteed pay","text",60],["details","Style, set length, or equipment (optional)","textarea",800]]
    },
    bandOptIn: {
      short:"Join the band roster", title:"Opt in to fill-in openings",
      help:"GRL checks requests before adding artists to its private roster. Your contact details won’t be published.",
      permission:"I represent this band and agree GRL can contact me about fill-in shows.",
      fields:[["artist","Band or artist","text",140],["link","Official artist page","url",500],["style","Music style (optional)","text",120],["details","Availability or setup notes (optional)","textarea",800]]
    }
  };
  const $=id=>document.getElementById(id);
  const qs=new URL(location.href).searchParams;
  const opts=$("booking-types"), form=$("booking-form"), result=$("booking-result");
  const action=$("booking-send");
  const text=(id,value)=>{$(id).textContent=value;};
  const tx=(tag,value)=>{const el=document.createElement(tag);if(value)el.textContent=value;return el;};
  const fieldList=[["name","Your name","text",110],["email","Email","email",254]];
  const today = new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  let active;
  function select(kind){
    if(kind===active||action.disabled)return;
    active=kind;const t=types[kind];
    for(const b of opts.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.kind===kind));
    text("booking-form-title",t.title);text("booking-help",t.help);text("booking-permission",t.permission);
    text("booking-result",""); result.classList.remove("booking-error");
    form.reset();form.hidden=false;
    $("booking-fields").replaceChildren();
    for(const [key,label,type,max] of [...t.fields,...fieldList]){
      const wrap=tx("label"); if(type==="textarea")wrap.className="booking-wide";
      const input=tx(type==="textarea"?"textarea":"input");
      if(type!=="textarea")input.type=type;
      input.name=key;input.required=!label.includes("(optional");
      if(max)input.maxLength=max;
      if(type==="date")input.min=today;
      if(key==="name"||key==="email")input.autocomplete=key;
      if(key==="artist"&&kind==="booking")input.value=(qs.get("artist")||"").slice(0,140);
      wrap.append(tx("span",label),input);$("booking-fields").append(wrap);
    }
  }
  form.addEventListener("submit",async event=>{
    event.preventDefault();if(!active||action.disabled)return;
    const body=Object.fromEntries(new FormData(form));
    body.kind=active;body.permission=form.elements.namedItem("permission").checked;
    action.disabled=true;text("booking-result","Sending…");result.classList.remove("booking-error");
    try{
      const res=await fetch(window.GRLCommerceRequestsURL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),mode:"cors",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(14000)});
      const receipt=await res.json();
      if(res.status!==201||!receipt.id)throw new Error(receipt.error||"The request could not be confirmed.");
      form.reset(); text("booking-result","GRL received your request. Reference: "+receipt.id.slice(0,8).toUpperCase()+". Nothing has been booked or charged.");
      action.hidden=true;
      for(const input of form.querySelectorAll("input, textarea"))input.disabled=true;
    }catch(e){
      const network=e.name==="TimeoutError"||e.name==="AbortError"||e instanceof TypeError;
      text("booking-result",network?"Could not confirm receipt. Keep this page open and try again later.":e.message);
      result.classList.add("booking-error");
    }finally{ action.disabled=false; }
  });
  async function start(){
    const closed=$("booking-closed");
    try{
      const res=await fetch(window.GRLCommerceURL,{mode:"cors",credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(12000)});
      if(!res.ok)throw new Error();
      const settings=await res.json();
      const open=Object.keys(types).filter(kind=>settings.intake?.[kind]===true);
      if(!open.length){text("booking-status","GRL isn’t taking booking or fill-in requests online right now.");closed.hidden=false;return;}
      closed.hidden=true;
      text("booking-status","For private events, venue openings, and local bands.");
      for(const kind of open){
        const button=tx("button",types[kind].short);button.type="button";button.dataset.kind=kind;
        button.addEventListener("click",()=>{
          if(kind===active||action.disabled)return;
          select(kind);action.hidden=false;
          for(const input of form.querySelectorAll("input, textarea"))input.disabled=false;
        });
        opts.append(button);
      }
      opts.hidden=open.length<2;
      $("booking-panel").hidden=false;
      const preferred=qs.get("kind");select(open.includes(preferred)?preferred:open[0]);
    }catch{ text("booking-status","Request availability could not be checked. Try reloading later.");closed.hidden=false; }
  }
  start();
})();
