(() => {
  "use strict";
  const esc = s => String(s || "").replace(/[<>&"']/g, ch => ({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&#39;"})[ch]);
  const key = name => String(name || "").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]/g,"");
  const order = ["tolberts","ajs-on-main","willhoites"];
  const locations = {
    tolberts:"Tolbert’s", "ajs-on-main":"AJ’s on Main", willhoites:"Willhoite’s",
    "third-rail":"Third Rail", "hop-and-sting":"Hop and Sting Brewing Co.", "airport-cities-vfw":"Airport Cities VFW",
    "rock-and-brews":"Rock & Brews Grapevine", napolis:"Napoli’s Italian Kitchen & Market", "bohemian-bull":"Bohemian Bull",
    "grapevine-elks":"Grapevine Elks Lodge", "hotel-vin-lobby":"Hotel Vin", "chez-fabien":"Chez Fabien",
    "glass-cactus":"Glass Cactus", piaf:"PIAF Kitchen + Wine + Bar", chill:"Chill",
    "grape-vine-springs":"Grape Vine Springs Winery", "palace-theatre":"Palace Theatre",
    "randjs-bar-and-grill":"R&J’s Bar & Grill"
  };
  function compareVenues(a,b) {
    const rank = v => order.includes(v.id) ? order.indexOf(v.id) : v.id === "chill" ? 300 : 100;
    return rank(a)-rank(b) || a.name.localeCompare(b.name);
  }
  const partners = () => window.GRLGuide.getCatalog().venues.filter(v=>v.partner===true).sort(compareVenues);
  // Match the venue itself, even if the partner list changes order.
  const venueMarks = new Map([
    ["tolberts", "tolberts.png"],
    ["ajs-on-main", "ajs-on-main.webp"],
    ["willhoites", "willhoites.png"]
  ]);
  // Keep a readable name until the local mark loads, including on failed requests.
  document.addEventListener("load", event => {
    if (event.target.matches?.(".scene-trio .venue-mark")) event.target.classList.add("ready");
  }, true);
  function partnerStrip(invite=true) {
    const list=partners();
    if(!list.length) return "";
    return `<section class="scene-partners wrap"><div class="scene-line"><h2>GRL Partner Venues</h2><a href="#venues">All venues →</a></div>
      <div class="scene-trio">${list.map(v=>{
        const image = window.GRLManagedPhoto?.("venues",v) || window.GRLPhotos?.venues?.[v.id];
        const mark = venueMarks.get(v.id);
        const name = esc(locations[v.id] || v.name);
        return `<a href="#venue/${encodeURIComponent(v.id)}" data-venue="${esc(v.id)}">
          ${image ? `<img loading="lazy" alt="" src="${esc(image.src)}">` : ""}
          <strong>
            <span class="venue-star" aria-hidden="true">★</span>
            ${mark ? `<img class="venue-mark" loading="lazy" alt="" src="assets/venue-marks/${mark}">` : ""}
            <span class="venue-label">${name}</span>
            <span class="venue-arrow" aria-hidden="true">↗</span>
          </strong>
        </a>`;
      }).join("")}</div>${invite?'<a class="venue-invite" href="#inquiry/custom">Become a GRL Partner Venue →</a>':""}</section>`;
  }
  const ig = (code,type) => "https://www.instagram.com/"+(type==="Video"?"reel":"p")+"/"+code+"/";
  const art = new Set([
    "Df9K4tntCbB","DfxKCfYNUvn","Dfe3TRmRSaD","DfL5ELdtF7W",
    "Ddx96fltdrc","DfrCmZYtM9J","Dffyvx8toDE","De7diGvtT4Q",
    "De6BpFxxIuU","Df9QrXalj_6"
  ]);
  const nonPerformers = new Set([
    "Gary","Melissa","Kelly Wheeler","Lauren","Elexis","Jaime Paxton","Gary’s Rock Run",
    "Melissa On Main","Late Night Lauren","The Real Bartenders of Grapevine",
    "Live music guide","Live music","Music Bingo","Karaoke","Open jam","Carol of Lights",
    "Parade of Lights","GrapeFest"
  ]);
  const photoMap = new Map();
  const railGrades = new Map();
  for(const [name,photo] of Object.entries(window.GRLPhotos?.artists||{})){
    const code = photo.source?.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel)\/([\w-]+)/)?.[1];
    railGrades.set(photo.thumb || photo.src,photo.grade);
    if(code) photoMap.set(code,{...photo,name});
  }
  function rail({venue,artist,crew,shows=[],title="From the GRL archive"}) {
    const items=new Map();
    function add(url,label,detail,image) {
      let parsed;
      try {parsed=new URL(url)} catch {return}
      if(parsed.protocol!=="https:" || parsed.username || parsed.password || !label)return;
      const id = parsed.hostname.endsWith("instagram.com") ? parsed.pathname.match(/\/(?:p|reel)\/([\w-]+)/)?.[1] : null;
      const idx=id||url;
      const known=items.get(idx);
      items.set(idx,{url,label,detail,image:known?.image||image});
    }
    const matchArtist = n=> Boolean(artist && key(n)===key(artist));
    const crewAliases = {
      gary:["gary","garysrockrun"],
      melissa:["melissa","melissaonmain"],
      kelly:["kellywheeler"],
      lauren:["lauren","latenightlauren"],
      jaime:["jaime","jaimepaxton"],
      elexis:["elexis","elexisrice"],
      chris:["chrismcnosky"],
    };
    const wordKey = n=>String(n||"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
    const matchCrew = n=> {
      if(!crew)return false;
      const crewKey=key(crew), valueKey=key(n), aliases=crewAliases[crewKey]||[crewKey];
      if(aliases.includes(valueKey))return true;
      if(crewKey==="chris")return false;
      const words=" "+wordKey(n)+" ", needle=crewKey==="kelly"?"kelly":wordKey(crew);
      return Boolean(needle && words.includes(" "+needle+" "));
    };
    for(const show of shows) {
      if(!show.coverageUrl || !(show.venueId===venue || matchArtist(show.artist) || matchCrew(show.coverageCredit)))continue;
      add(show.coverageUrl,show.coverageTitle||show.title,[show.date,show.coverageCredit].filter(Boolean).join(" · "));
    }
    const direct = [...items.values()];
    const directIds = new Set(items.keys());
    items.clear();
    for(const [code,date,type,place,people] of window.GRLPostIndex){
      const photo = photoMap.get(code);
      if(!((venue&&key(locations[venue])===key(place))||people.some(matchArtist)||matchArtist(photo?.name)||people.some(matchCrew)||matchCrew(photo?.credit)))continue;
      const exactArtist = people.find(matchArtist);
      const performer = exactArtist || people.find(name=>!nonPerformers.has(name));
      const contributor = people.find(matchCrew);
      const label = performer || photo?.name || contributor || place;
      if(!directIds.has(code) && !items.has(code))add(ig(code,type),label,[type,place!==label?place:"",contributor,date].filter(Boolean).join(" · "),photo?.thumb || photo?.src || (art.has(code)?"assets/dispatch/"+code+".jpg":null));
    }
    if(!items.size && !direct.length)return "";
    const priority = new Set(direct.map(item=>item.url));
    const archive=[...items.values()].filter(item=>!priority.has(item.url)).sort((a,b)=>Number(!!b.image)-Number(!!a.image));
    const chosen=[...direct,...archive].slice(0,6);
    return `<section class="dispatch"><div class="scene-line"><h2>${esc(title)}</h2><a href="#archive">Post archive →</a></div>
      <div class="dispatch-grid">${chosen.map(({url,label,detail,image})=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${image?`<img loading="lazy" data-photo-grade="${esc(railGrades.get(image)||'band-soft')}" src="${esc(image)}" alt="">`:""}<span><b data-social-slot>${esc(label)} ↗</b><small>${esc(detail)}</small></span></a>`).join("")}</div></section>`;
  }
  window.GRLScene={rail,partnerStrip,compareVenues};
})();
