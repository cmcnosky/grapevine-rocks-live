(() => {
  "use strict";
  if (
    !window.GRLGuide ||
    !window.GRLArchive ||
    !window.GRLSocial ||
    !Array.isArray(window.GRLPostIndex)
  )
    return;
  // Align new headings with the masthead on the document timeline. Keep
  // animation local so a pulse never restyles the whole list of shows.
  function syncLiveGlow(element) {
    for (const pulse of element.getAnimations?.() || []) {
      if (pulse.animationName === "grl-live" && pulse.playState === "running")
        pulse.startTime = 0;
    }
  }
  document.addEventListener("animationstart", (event) => {
    if (event.animationName === "grl-live") syncLiveGlow(event.target);
  });
  document.querySelectorAll(".ed-name, .ed-live").forEach(syncLiveGlow);

  const main = document.getElementById("main");
  const nav = document.getElementById("primary");
  const menu = document.querySelector(".menu-toggle");
  const social = window.GRLSocial;
  const contact = Object.freeze({
    instagramMessage: "https://ig.me/m/grapevinerockslive",
    facebookMessage: "https://m.me/GrapevineRocksLive",
    chamber:
      "https://business.grapevinechamber.org/list/member/grapevine-rocks-live-15383",
  });
  const series = [
    { id: "party-like-kelly", name: "Party Like Kelly", art: null, label: "GRL Originals" },
    {
      id: "garys-rock-run",
      name: "Gary’s Rock Run",
      // GRL interview DcHfKxExSq5 — cover, 00:34.50, and 00:27.40. Concert footage DbNA6WHtFmB.
      art: { file: "series/gary-horns-v2", alt: "Gary flashing the horns on stage at Tolbert’s", grade: "host-neutral" },
      portrait: { file: "series/gary-at-the-door-v2", alt: "Gary laughing at the host stand at Tolbert’s", grade: "host-neutral" },
      broadcast: {
        host: { file: "series/gary-on-stage-v2", alt: "Gary on stage at Tolbert’s", grade: "host-stage-neutral" },
        band: { file: "photos/artists/the-alternatives", alt: "The Alternatives performing at Tolbert’s", width: 1012, height: 1800, grade: "stage-clear" },
      },
      label: "Live From Grapevine",
    },
    {
      id: "melissa-on-main",
      name: "Melissa on Main",
      // GRL photo DfvBNDqtCbh and profile DfX5C0ItDbp at 00:08.20 and 00:13.25.
      // Incognito at Tolbert’s, Dg4OYoKNBLS at 01:34.00.
      art: { file: "series/melissa-toast-v4", alt: "Melissa raising a glass in her Grapevine Rocks Live shirt", width: 1248, height: 1664, grade: "portrait-neutral" },
      portrait: { file: "series/melissa-portrait-v4", alt: "Melissa smiling against a floral backdrop", grade: "portrait-neutral" },
      broadcast: {
        host: { file: "series/melissa-on-location-v4", alt: "Melissa out in Grapevine", grade: "portrait-stage-neutral" },
        band: { file: "series/incognito-tolberts-v1", alt: "Incognito on stage at Tolbert’s", width: 716, height: 1272, grade: "stage-clear" },
      },
      label: "Live From Grapevine",
    },
    {
      id: "real-bartenders",
      name: "The Real Bartenders of Grapevine",
      // Grapevine Rocks Live official premiere reel De-TDy1N-Iy, 02:17.00.
      art: {
        file: "series/real-bartenders-v1", width: 720, height: 432, grade: "grl-bar",
        alt: "Donaven Richie of Willhoite’s in the premiere of The Real Bartenders of Grapevine",
      },
      label: "GRL Originals",
    },
    {
      id: "live-music-guide",
      name: "Live Music Guide",
      art: null,
      label: "Two editions a week",
    },
    {
      id: "late-night-lauren",
      name: "Late Night Lauren",
      art: null,
      label: "GRL Originals",
    },
    {
      id: "band-of-the-month",
      name: "Grapevine Rocks Live: Band of the Month",
      art: null,
      label: "Music feature",
    },
  ];
  const businesses = [
    {
      id: "guitar-loft",
      name: "Grapevine Guitar Loft",
      kind: "Music shop",
      address: "1641 W. Northwest Hwy",
      text: "Head upstairs at the Grapevine Antique Market for acoustic and electric guitars, ukuleles, and accessories.",
      url: "https://www.guitarasaur.com/",
      video: [
        "Shop video on YouTube",
        "https://www.youtube.com/watch?v=_GDRWvdhpC8",
      ],
    },
    {
      id: "vetro",
      name: "Vetro Glassblowing Studio & Fine Art Gallery",
      kind: "Arts & makers",
      address: "701 S. Main St., Suite 103",
      text: "A working glass studio and gallery on South Main. Its Help Create events invite visitors to assist a glass artist with a piece of their own.",
      url: "https://vetroartglass.com/",
    },
    {
      id: "antique-market",
      name: "Grapevine Antique Market",
      kind: "Records & antiques",
      address: "1641 W. Northwest Hwy",
      text: "Record bins, antiques, and collectibles share a roof with a guitar shop and Coco’s Tea Room.",
      url: "https://www.grapevineantiquemarket.com/",
    },
  ];
  const esc = (s = "") =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const external = (label, url) =>
    '<a href="' + esc(url) + '" rel="external noopener">' + esc(label) + "</a>";
  const button = (label, to, style = "") =>
    '<a class="btn ' + (to === "#guide" ? "grl-music-guide-button " : "") + style + '" href="' + to + '">' + label + "</a>";
  const externalButton = (label, url, style = "") =>
    '<a class="btn ' +
    style +
    '" href="' +
    esc(url) +
    '" rel="external noopener">' +
    esc(label) +
    "</a>";
  const header = (k, title, sub, color = "") =>
    '<section class="pagehead ' +
    color +
    '"><div class="wrap"><p class="kicker">' +
    k +
    '</p><h1 class="big-title">' +
    title +
    "</h1>" +
    (sub ? '<p class="sub">' + sub + "</p>" : "") +
    "</div></section>";
  function seriesImage(s, placement = "series") {
    const photo = ({ file, alt, width = 720, height = 1280, grade }, role) =>
      '<img class="' + s.id + '-' + role + '" src="assets/' + esc(file) + '.webp" width="' +
      width + '" height="' + height + '" alt="' + esc(alt) + '" decoding="async"' +
      (placement === "series" ? "" : ' loading="lazy"') +
      (grade ? ' data-photo-grade="' + esc(grade) + '"' : '') + '>';
    if (placement === "tv" && s.broadcast) {
      return photo(s.broadcast.host, "host") +
        '<span class="stage-cut">' + photo(s.broadcast.band, "band") + '</span>';
    }
    if (placement === "crew") return photo(s.portrait, "portrait");
    return photo(s.art, "cover");
  }
  const profileLinks = () =>
    window.GRLProfileIcons
      ? '<span class="grl-social-icons">' + window.GRLProfileIcons(social.profiles) + "</span>"
      : social.profiles.map((p) => external(p.label, p.url)).join(" · ");
  const displayDate = (value, options) =>
    new Intl.DateTimeFormat("en-US", options).format(
      new Date(value + "T12:00:00"),
    );
  function reader(e) {
    if (
      e.platform !== "Instagram" ||
      !/^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/?$/.test(e.url)
    )
      return "";
    return (
      `<details class="post-reader"><summary><span class="tv-open" data-social-label="instagram">${e.kind==="Video"?"Watch":"View post"}</span><span class="tv-close">× Close</span><span class="tv-sr"> ${esc(e.title)} on Instagram</span></summary><div data-embed="` +
      esc(e.url.replace(/\/$/, "") + "/embed/") +
      '" data-caption="' +
      esc(e.title) +
      '"></div><small>If you’re asked to sign in, use the original post link.</small></details>'
    );
  }
  function bindReaders() {
    main.querySelectorAll(".post-reader").forEach((box) =>
      box.addEventListener("toggle", () => {
        const host = box.querySelector("[data-embed]");
        if (!box.open) {
          host.replaceChildren();
          return;
        }
        if (host.firstChild) return;
        const frame = document.createElement("iframe");
        frame.src = host.dataset.embed;
        frame.title = "Instagram post: " + host.dataset.caption;
        frame.allowFullscreen = true;
        frame.setAttribute(
          "allow",
          "encrypted-media; fullscreen; picture-in-picture",
        );
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        host.append(frame);
      }),
    );
  }
  // A tab can remain open across a show's start, end, or Grapevine midnight.
  let guideClockTimer, homeClockKey = "", deferredClockControl;
  function homeClockSignature(schedule) {
    return JSON.stringify([
      schedule.local.date,
      window.GRLGuide.catalogStatus().revision,
      schedule.tonight.map(show => show.id),
      window.GRLGuide.playingNow().map(show => show.id),
    ]);
  }
  const flagships = ["real-bartenders", "late-night-lauren"];
  const liveCoverage = ["garys-rock-run", "melissa-on-main"];
  const originals = ["party-like-kelly", "band-of-the-month"];
  const programming = [...flagships, ...liveCoverage, ...originals];
  const lineup = {
    "party-like-kelly":"Kelly takes the mic to Main Street for interviews and special events.",
    "real-bartenders":"Meet the people behind the bar, one shift at a time.",
    "band-of-the-month":"Who should we put in the spotlight next? Send us a band profile and a song to start with.",
    "late-night-lauren":"Lauren Jackson checks in from the dance floor and the last stops of the night.",
    "garys-rock-run":"Follow Gary from stage to stage with his camera.",
    "melissa-on-main":"Catch the bands and the crowd on Main Street with Melissa."
  };
  const shot=(code,alt="",eager=false,grade="soft")=>`<img src="assets/dispatch/${code}.jpg" alt="${esc(alt)}" data-photo-grade="${esc(grade)}" ${eager?'fetchpriority="high"':'loading="lazy"'}>`;
  function cardsFor(ids) {
    return `<div class="channels ${ids.length === 2 ? "duo" : "four"}">${ids.map(channel).join("")}</div>`;
  }
  function pitch(service, label, showId) {
    const program = service === "sponsorship" && programming.includes(showId) ? "/" + showId : "";
    return availableTracks().some(([id]) => id === service)
      ? `<a href="#inquiry/${service}${program}">${label} →</a>` : "";
  }
  function seriesCover(id){
    const band=desk().band||"The Halftones";
    const images={
      "garys-rock-run":"series/gary-horns-v2.webp",
      "melissa-on-main":"series/melissa-toast-v4.webp",
      "party-like-kelly":"dispatch/DeXfdHstnIH.jpg",
      "band-of-the-month":window.GRLPhotos?.artists?.[band]?.thumb?.replace(/^assets\//,""),
    };
    return {id,image:images[id],y:{"garys-rock-run":31,"melissa-on-main":25,"party-like-kelly":42}[id]};
  }
  const channel=id=>{
    const count=window.GRLArchive.count(id);
    const s=series.find(show=>show.id===id);
    const band=id==="band-of-the-month";
    const latest=orderedGroups([{picks:social.programs[id].groups.flatMap(g=>g.picks)}])[0].picks[0];
    const cover=band&&latest?.still?{id,image:latest.still,y:latest.y}:seriesCover(id);
    const name=band?"Band of the Month":s.name;
    const line=band?(latest?.title||(desk().band||"The Halftones")+" · "+(desk().bandMonth||"January 2027")):lineup[id];
    const label=!band&&(latest?.title||latest?.artist);
    return '<a class="channel '+id+'" href="#series/'+id+'"><div class="screen tv-cover">'+
      coverArt(cover,false)+'</div><div class="channel-info"><h3>'+esc(name)+'</h3><p>'+esc(line)+'</p>'+
      (label?'<span class="tv-latest">Latest · '+esc(label)+'</span>':'')+
      '<b>'+(count?"Explore "+count+" posts":"Explore the series")+' <span aria-hidden="true">→</span></b></div></a>';
  };
  // Keep the lettering separate from the reel so it's sharp at any pixel density.
  // Both lockups use the same 640 x 360 stage with the face on the right.
  function showLettering(id) {
    const art = {
      "real-bartenders":
      `<g transform="rotate(-5 170 143)" text-anchor="middle">
        <path fill="#ffd15a" d="M36 78h45v3H36z M259 78h45v3h-45z M50 87h31v2H50z M259 87h31v2h-31z"/>
        <text x="170" y="96" textLength="153" lengthAdjust="spacingAndGlyphs" class="tv-block" font-size="44" letter-spacing="2" fill="#fff4da">THE REAL</text>
        <text x="170" y="166" textLength="294" lengthAdjust="spacingAndGlyphs" class="tv-block" font-size="88" fill="#ffd150">BARTENDERS</text>
        <text x="170" y="211" textLength="219" lengthAdjust="spacingAndGlyphs" class="tv-script" font-size="48" fill="#fff4da">of Grapevine</text>
        <path fill="#ffd15a" d="m40 183 3 9 10 .4-8 6 3 9-8-5.7-8 5.7 3-9-8-6 10-.4z m260 0 3 9 10 .4-8 6 3 9-8-5.7-8 5.7 3-9-8-6 10-.4z"/>
      </g>`,
      "late-night-lauren":
      `<g transform="rotate(-6 173 151)" text-anchor="middle">
        <path fill="#ff76b5" d="m40 64 3.5 17L59 85l-15.5 4-3.5 17-4-17-15-4 15-4z M297 40l5 25 20 5-20 5-5 25-5-25-20-5 20-5z"/>
        <text x="173" y="106" textLength="218" lengthAdjust="spacingAndGlyphs" class="tv-serif" font-size="37" letter-spacing="3" fill="#fff2fa">LATE NIGHT</text>
        <g class="tv-neon" fill="#ff74b5">
          <text x="168" y="199" textLength="286" lengthAdjust="spacingAndGlyphs" class="tv-script" font-size="122">Lauren</text>
          <path d="M43 224Q157 193 291 219Q167 208 44 231Z"/>
        </g>
        <path fill="#fff3e7" d="m284 83 2 8 8 2-8 2-2 8-2-8-8-2 8-2zM299 192l3 15 14 3-14 3-3 15-3-15-14-3 14-3z"/>
      </g>`,
      "garys-rock-run":`<g transform="rotate(-7 172 155)" text-anchor="middle">
        <path fill="#ff8936" d="M21 84h43v5H21zm12 10h31v3H33zM279 84h42v5h-42zm0 10h30v3h-30z"/>
        <text x="168" y="108" class="tv-script" font-size="87" textLength="190" lengthAdjust="spacingAndGlyphs" fill="#fff4d9">Gary’s</text>
        <g class="tv-block" fill="#ff993f" font-size="124">
          <text x="164" y="207" textLength="269" lengthAdjust="spacingAndGlyphs">ROCK</text>
          <text x="204" y="286" textLength="191" lengthAdjust="spacingAndGlyphs" font-size="92" fill="#fff4d9">RUN</text>
        </g>
        <path fill="#ff993f" d="M50 216h48l-27 31h29l-75 53 23-42H23z"/>
      </g>`,
      "melissa-on-main":`<g transform="rotate(-6 161 155)" text-anchor="middle">
        <path fill="#77f5df" d="m65 47 5 18 18 5-18 4-5 19-5-19-19-4 19-5zM270 61l4 12 12 4-12 3-4 14-4-14-13-3 13-4z"/>
        <text x="157" y="170" class="tv-script" font-size="107" textLength="279" lengthAdjust="spacingAndGlyphs" fill="#73f7e2">Melissa</text>
        <path d="M33 193Q160 170 297 191Q163 181 33 202Z" fill="#76f7df"/>
        <text x="164" y="251" class="tv-block" font-size="67" letter-spacing="4" textLength="228" lengthAdjust="spacingAndGlyphs" fill="#fff6df">ON MAIN</text>
      </g>`,
      "elexis":`<g transform="rotate(-5 160 164)" text-anchor="middle">
        <text x="160" y="111" class="tv-block" font-size="56" letter-spacing="2" fill="#ffbb72">THROUGH</text>
        <text x="160" y="208" class="tv-script" font-size="113" textLength="263" lengthAdjust="spacingAndGlyphs" fill="#ff93be">Elexis’s</text>
        <text x="160" y="283" class="tv-block" font-size="79" letter-spacing="5" fill="#fff6df">LENS</text>
      </g>`,
      "party-like-kelly":`<g transform="rotate(-7 162 150)" text-anchor="middle">
        <path fill="#ffc551" d="M246 38h6v26h-6zM267 69l13-24 6 4-14 23zM284 80l22-11 3 6-23 11z"/>
        <text x="154" y="114" class="tv-block" font-size="63" textLength="232" lengthAdjust="spacingAndGlyphs" fill="#fff4df" letter-spacing="2">PARTY LIKE</text>
        <text x="166" y="251" class="tv-script" font-size="167" textLength="242" lengthAdjust="spacingAndGlyphs" fill="#dc9bff">Kelly</text>
      </g>`,
      "band-of-the-month":`<g transform="rotate(-4 156 131)" class="tv-block" text-anchor="middle">
        <text x="160" y="117" font-size="108" textLength="253" lengthAdjust="spacingAndGlyphs" fill="#d8ff67">BAND</text>
        <path d="M35 138h57v5H35zm190 0h60v5h-60z" fill="#d8ff67"/>
        <text x="160" y="158" font-size="43" textLength="113" lengthAdjust="spacingAndGlyphs" fill="#fff9dc" letter-spacing="2">OF THE</text>
        <text x="160" y="241" font-size="95" textLength="263" lengthAdjust="spacingAndGlyphs" fill="#d8ff67">MONTH</text>
      </g>`,
    }[id]||"";
    return `<svg class="tv-lettering" viewBox="0 0 640 360" aria-hidden="true" focusable="false">${art}</svg>`;
  }
  // Link series artwork to the collection and the dated episode to its original.
  function featuredSeries(id) {
    const program = social.programs?.[id];
    const groups = orderedGroups(program?.groups);
    // The first collection is the episode archive. A later field clip or
    // missing thumbnail should never displace a published full episode.
    const playable = item => item.title && tvPosts.get(item.code)?.[2] === "Video";
    const reels = groups.flatMap(group => group.picks).filter(playable);
    const manual=desk().episodes?.[id];
    const saved=manual?.title&&reel(manual.url,manual.title);
    const newest = items => orderedGroups([{picks:items.filter(playable)}])[0].picks[0];
    const pick = newest(groups[0]?.picks||[]) || newest(reels);
    if (!pick) return channel(id);
    const name = program.title.join(" ");
    const title=saved?manual.title:pick.title;
    const link=saved?manual.url:"https://www.instagram.com/reel/"+pick.code+"/";
    const code=link.split("/").filter(Boolean).at(-1);
    // An editor can replace the episode. Don't borrow a guest or runtime from a different reel.
    const clip=groups.flatMap(group=>group.picks).find(item=>item.code===code);
    const cover={id,name,image:clip?.still,runtime:clip?.runtime,y:clip?.y};
    return '<article class="ed-video '+id+'" data-post="'+esc(code)+'">'+reel(link,title,cover)+'<div><a class="ed-kicker ed-episode-name" href="#series/'+id+'">'+esc(name)+'</a>'+
      '<h3>'+esc(title)+'</h3><a href="#series/'+id+'">All episodes</a></div></article>';
  }
  const featuredShows = () => `<div class="tv-spotlights">${flagships.map(featuredSeries).join("")}</div>`;
  const edition=()=>window.GRLGuide.getCatalog().edition;
  const desk=()=>edition().editorial||{};
  let firstLoaded=false;
  window.GRLGuide.ready.then(()=>{firstLoaded=true;const panel=main.querySelector(".home-guide");if(panel?.querySelector("[role=status]"))panel.innerHTML=frontRows()});
  let frontMode="tonight",frontExpanded=false;
  function feature(date){
    const custom=desk();
    if(custom.featureTitle && (!custom.through || custom.through>=date) && /^#(?:show|venue|series|guide|artist|tv|events|map|partners)(?:\/[\w%.-]+)?$/.test(custom.featureLink))
      return [custom.featureLabel||"This week",custom.featureTitle,custom.featureLink];
    if(date>="2026-12-28"&&date<="2026-12-31")return ["December 31","New Year’s Eve on Main","#guide/2026-12-31"];
    if(date<="2027-01-31")return ["Band of the Month · January",custom.band||"The Halftones","#series/band-of-the-month"];
    return ["GRL Originals","The Real Bartenders of Grapevine","#series/real-bartenders"];
  }
  function frontRows(){
    if(window.GRLGuide.catalogStatus().source==="embedded"&&!firstLoaded)return '<p role="status">Loading show times…</p>';
    const data=window.GRLGuide.editorialRows(frontMode,frontExpanded?Infinity:6);
    const label=frontMode==="tonight"?"tonight":frontMode==="week"?"this week":"this weekend";
    return '<div class="ed-list">'+(data.html||'<p>No more shows listed '+label+'. <a href="#guide/all">Browse upcoming dates</a></p>'+data.fallback)+'</div>'+
      (frontExpanded||data.hasMore?'<button type="button" class="ed-more" data-more-shows aria-expanded="'+frontExpanded+'">'+(frontExpanded?"Show fewer":"See all "+data.count+" shows "+label)+'</button>':"");
  }
  function frontHeader(schedule){
    const date=schedule.local.date;
    return '<p class="ed-kicker"><time datetime="'+date+'">'+displayDate(date,{weekday:"short",month:"short",day:"numeric"})+'</time> <span>Grapevine, TX</span></p>'+
      '<h1><span class="ed-live">Live</span> <em>music</em></h1><div class="ed-tabs" role="group" aria-label="Show dates">'+
      [["tonight","Tonight"],["week","This week"],["weekend","This weekend"]].map(([key,label])=>'<button type="button" aria-pressed="'+(frontMode===key)+'" data-front-mode="'+key+'">'+label+'</button>').join("")+'</div>';
  }
  function leadPhoto(schedule){
    const [label,title,href]=feature(schedule.local.date);
    const photo=window.GRLSpotlight(schedule.local.date);
    const name=esc(photo.artist);
    const hasProfile=window.GRLGuide.getShows().some(show=>show.artist===photo.artist);
    const target=hasProfile ? "#artist/"+encodeURIComponent(photo.artist) : photo.source;
    const action=hasProfile ? "Artist profile" : "Photo source";
    return '<figure class="ed-lead" data-day="'+esc(schedule.local.date)+'"><a class="ed-shot stage-shot" data-artist="'+name+'" href="'+esc(target)+'" aria-label="'+name+' · '+action+'" title="'+name+' · '+esc(photo.credit)+'">'+
      '<img src="'+esc(photo.src)+'" width="'+photo.width+'" height="'+photo.height+'" alt="'+esc(photo.alt)+'" fetchpriority="high">'+
      '<span>'+name+' <i>· '+action+'</i> →</span></a><figcaption><a href="'+esc(href)+'"><small>'+esc(label)+'</small><strong>'+esc(title)+'</strong><span aria-hidden="true">↗</span></a></figcaption></figure>';
  }
  main.addEventListener("click",e=>{
    const choice=e.target.closest("[data-front-mode]"),more=e.target.closest("[data-more-shows]");
    if(!choice&&!more)return;
    if(choice){
      frontMode=choice.dataset.frontMode;frontExpanded=false;
      main.querySelectorAll("[data-front-mode]").forEach(b=>b.setAttribute("aria-pressed",b===choice));
    }else frontExpanded=!frontExpanded;
    const target=main.querySelector(".home-guide");
    const shown=target.querySelectorAll(".bill-day").length;
    target.innerHTML=frontRows();
    window.GRLGuide.refreshTimeStates();
    if(more){
      const focus=frontExpanded ? target.querySelectorAll(".bill-day h2")[shown] : main.querySelector("[data-front-mode][aria-pressed=true]");
      if(focus){focus.tabIndex=frontExpanded?-1:0;focus.focus({preventScroll:true});focus.scrollIntoView({block:"start"});}
    }
  });
  function home() {
    const schedule=window.GRLGuide.homeSchedule();
    homeClockKey=homeClockSignature(schedule);
    return '<div class="wrap ed-opening"><section class="ed-bill"><header>'+frontHeader(schedule)+'</header><div class="home-guide" aria-live="polite">'+frontRows()+'</div><nav class="ed-quick"><a class="ed-guide-link" href="#guide">Full guide →</a><a href="#map">Venue map</a><a href="#submit">Submit a show</a></nav></section>'+leadPhoto(schedule)+'</div>'+window.GRLGuide.homeSponsor()+
      '<section class="transmission"><div class="wrap"><div class="scene-line"><h2>GRL TV</h2><a href="#tv">All series</a></div>'+featuredShows()+cardsFor([...liveCoverage,...originals])+'</div></section>'+
      '<section class="wrap ed-dispatch" data-dispatch hidden></section>'+window.GRLScene.partnerStrip()+
      '<div class="wrap email-slot">'+window.GRLEmail.form("home")+'</div>'+
      '<nav class="ed-footer wrap"><a href="#local">Around town</a><a href="shop/">GRL merch</a><a href="#partners">Work with GRL</a></nav>';
  }

  // The recent feed is separate from the GRL TV and YouTube library.
  const socialSites=new Map(social.profiles.filter(p=>["Instagram","Facebook","TikTok"].includes(p.label)).map(({label,url})=>
    [label,new URL(url).hostname.replace(/^www\./,"")]));
  function isSocialPost(post){
    try{
      const u=new URL(post.url);
      return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&
        socialSites.get(post.platform)===u.hostname.replace(/^www\./,"");
    }catch{return false}
  }
  let stream=[],moreFeed=false,readingFeed,feedLimit=9;
  const postDate = new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"America/Chicago"});
  function socialStories(list) {
    // Pair simultaneous cross-posts only. Keep each original URL, even if a
    // caption is reused on the same channel or at a later show.
    const stories=[], latest=new Map(), urls=new Set();
    for (const post of list) {
      if(urls.has(post.url))continue;
      urls.add(post.url);
      const key=(post.label||"").trim().replace(/\s+/g," ").toLowerCase();
      const group=latest.get(key);
      if(key && group && post.published>0 && group[0].published-post.published<21600 &&
         group.every(other=>other.platform!==post.platform)){
        group.push(post);
      }else{
        const story=[post];
        latest.set(key,story);
        stories.push(story);
      }
    }
    return stories;
  }
  function socialStory(posts) {
    const first=posts[0];
    const headline=esc(first.label||"View GRL on "+first.platform+" ↗");
    const when=new Date(Number(first.published)*1000);
    const stamp=first.published>0 && !Number.isNaN(+when) ?
      '<time datetime="'+when.toISOString()+'">'+postDate.format(when)+'</time>' : "";
    const links=posts.map(p=>'<a href="'+esc(p.url)+'" target="_blank" rel="noreferrer"'+
      ' aria-label="Open on '+esc(p.platform)+': '+headline+'"><small data-social-slot>'+esc(p.platform)+
      '</small></a>').join("");
    return '<article class="ed-story">'+links+stamp+'<strong>'+headline+'</strong></article>';
  }
  function socialPage(){
    feedLimit=9;
    return '<div class="wrap ed-social-page"><div class="scene-line"><h1>Recent Posts</h1><a href="#archive">Post archive</a></div>'+
      '<div class="ed-social-controls"><label>Search posts<input type="search" id="ed-search" placeholder="Search…"></label>'+
      '<label>Network<select id="ed-network"><option value="">All networks</option>'+
      [...socialSites.keys()].map(n=>'<option>'+esc(n)+'</option>').join("")+
      '</select></label></div><section data-dispatch="all" aria-label="Recent social posts"><p role="status">Loading the latest posts…</p></section>'+
      '<div class="ed-quick"><a href="#tv">GRL TV</a><a href="#guide">Live Music Guide</a></div></div>';
  }
  function setFeed(requested=false){
    const section=main.querySelector("[data-dispatch]");
    if(!section||(!requested&&section.contains(document.activeElement)))return;
    const all=section.dataset.dispatch==="all";
    const filter=document.getElementById("ed-network")?.value;
    const query=document.getElementById("ed-search")?.value.trim().toLowerCase()||"";
    const list=stream.filter(p=>(!filter||filter===p.platform)&&
      (!query||(p.label||"").toLowerCase().includes(query))).sort((a,b)=>b.published-a.published);
    if(!list.length){
      if(all&&stream.length){section.lastView=null;section.innerHTML='<p role="status">No recent posts match. Try another network or search term.</p>';}
      return;
    }
    const stories=socialStories(list);
    const records=stories.slice(0,all?feedLimit:moreFeed?9:3);
    const more=stories.length-records.length;
    const html=(all?'':'<div class="scene-line"><h2>Recent Posts</h2><a href="#social">Search recent posts →</a></div>')+
      '<div class="ed-wire">'+records.map(socialStory).join("")+'</div>'+
      (all ? (more?'<button type="button" class="ed-more" data-next-posts>Show '+Math.min(9,more)+' more posts ↓</button>':'') :
        (moreFeed||more?'<button type="button" class="ed-more" data-more-feed aria-expanded="'+moreFeed+'">'+(moreFeed?"Show fewer posts":"More posts")+'</button>':""));
    if(section.lastView!==html){section.innerHTML=html;section.lastView=html}
    section.hidden=false;
  }
  function syncFeed(){
    if(document.hidden||!main.querySelector("[data-dispatch]"))return;
    setFeed();if(readingFeed)return;
    readingFeed=fetch(new URL("dispatch.json",window.GRL_CATALOG_URL),{credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(12000)})
      .then(r=>r.ok?r.json():null).then(data=>{if(Array.isArray(data?.posts)){stream=data.posts.filter(isSocialPost);setFeed()}}).catch(()=>{}).finally(()=>{
        readingFeed=null;
        const el=main.querySelector('[data-dispatch="all"]');
        if(el&&!stream.length)el.innerHTML='<p>Recent posts are unavailable. <a href="#archive">Browse the GRL archive</a> or <button type="button" class="ed-more" data-reload-feed>retry</button>.</p>';
      });
  }
  main.addEventListener("input", e => {
    if(!e.target.matches("#ed-network,#ed-search"))return;
    feedLimit=9;
    setFeed(true);
  });
  main.addEventListener("click",e=>{
    if(e.target.closest("[data-next-posts],[data-more-feed]")){
      const all=e.target.closest("[data-next-posts]");
      const addedAt=all?feedLimit:moreFeed?0:3;
      if(all)feedLimit+=9;
      else moreFeed=!moreFeed;
      setFeed(true);
      const first=main.querySelectorAll(".ed-story")[addedAt]?.querySelector("a");
      first?.focus({preventScroll:true});
      first?.scrollIntoView({block:"nearest"});
    }
    if(e.target.closest("[data-reload-feed]")){e.target.blur();syncFeed()}
  });
  setInterval(syncFeed,120000);document.addEventListener("visibilitychange",syncFeed);window.addEventListener("online",syncFeed);
  function reel(url,title,cover,action="Play video"){
    if(!/^https:\/\/www\.instagram\.com\/(?:p|reel)\/[\w-]{5,24}\/?$/.test(url))return "";
    const label=cover?cover.name+" · "+title:title;
    const face=cover?coverArt(cover,true):"▶ "+esc(action);
    return `<button type="button" data-reel="${esc(url)}" data-caption="${esc(title)}" class="ed-play${cover?" has-art tv-cover":""}" aria-label="Play ${esc(label)}">${face}</button>`;
  }
  function coverArt(cover,playable){
    const align=Number.isFinite(cover.y)?' style="--frame-y:'+cover.y+'%"':"";
    const photo=cover.image?`<img class="tv-still" src="assets/${esc(cover.image)}"${align} alt="" loading="lazy" decoding="async">`:"";
    const play=playable?`<span class="tv-playmark" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20"/><path d="M16 11.5 29 20 16 28.5Z" fill="#101012"/></svg>${esc(cover.runtime||"Play")}</span>`:"";
    return photo+showLettering(cover.id)+play;
  }
  // Keep the centered title and play control usable if a still fails to load.
  main.addEventListener("error",e=>{
    if(e.target.matches?.(".tv-cover img.tv-still"))e.target.remove();
  },true);
  main.addEventListener("click",e=>{
    const btn=e.target.closest("[data-reel]");
    if(!btn)return;
    const dialog=document.createElement("dialog");
    dialog.className="ed-player";dialog.setAttribute("aria-label",btn.dataset.caption);
    dialog.innerHTML='<form method="dialog"><strong>'+esc(btn.dataset.caption)+'</strong><button>Close</button></form><iframe allowfullscreen allow="fullscreen; encrypted-media; picture-in-picture" title="'+esc(btn.dataset.caption)+'" src="'+esc(btn.dataset.reel.replace(/\/$/,""))+'/embed/"></iframe><a rel="noreferrer" href="'+esc(btn.dataset.reel)+'" target="_blank">Open on Instagram</a>';
    document.body.append(dialog);dialog.addEventListener("close",()=>{dialog.remove();btn.focus({preventScroll:true})},{once:true});dialog.showModal();
  });
  function spotlight(){
    const d=desk();
    const name=d.band||"The Halftones";
    const bandPosts=social.programs["band-of-the-month"].groups.flatMap(g=>g.picks);
    if(bandPosts.length&&(!d.bandUrl||bandPosts.some(p=>d.bandUrl.split("/").includes(p.code))))return "";
    return '<section class="ed-spot"><p class="ed-kicker">'+esc(d.bandMonth||"January 2027")+' · Band of the Month</p><h2>'+esc(name)+'</h2>'+(reel(d.bandUrl||"",name)||'<p>First up in our monthly series on the bands playing Grapevine.</p>')+'</section>';
  }
  function packagePage(){
    const d=desk();
    const figures=d.monthlyViews>0&&d.monthlyReach>0&&d.period?
      '<section class="ed-metrics"><h2>'+esc(d.period)+'</h2><p><b>'+Number(d.monthlyViews).toLocaleString("en-US")+'</b> monthly views</p><p><b>'+Number(d.monthlyReach).toLocaleString("en-US")+'</b> accounts reached</p></section>':
      '<p><a href="#inquiry/sponsorship">Request monthly views, reach and audience details</a></p>';
    return '<div class="wrap ed-business"><p class="ed-kicker">Grapevine, Texas</p><h1>Work with GRL</h1><p>Reach people choosing a show, a dinner spot or a night out on Main Street.</p>'+figures+
      '<div class="ed-services">'+[
        ["custom","Venue partnerships","Highlight your stage, weekly lineup and special events in the music guide."],
        ["sponsorship","Advertising & sponsorships","Sponsor one episode, back a series or introduce your business to the people following GRL."],
        ["production","Custom content production","Bring the crew to your business for an interview, a short video or on-location event coverage."]
      ].map(([id,title,copy])=>'<article><h2>'+title+'</h2><p>'+copy+'</p>'+pitch(id,"Contact GRL")+'</article>').join("")+'</div>'+
      audienceSnapshot()+'<h2>Original programming</h2>'+featuredShows()+'<p><a href="#local">Local business spotlights</a> · <a href="#inquiry">Tell us about your business</a></p></div>'+window.GRLScene.partnerStrip(false);
  }
  function television(){
    return `<div class="transmission tv-page"><div class="wrap">
      <div class="tv-headline"><h1>${tvBadge}</h1><p>Pull up a stool with The Real Bartenders of Grapevine or join Lauren Jackson on the dance floor.</p><a href="#crew">Meet the GRL Crew →</a></div>
      <div class="jump-links"><button type="button" data-jump="tv-originals">GRL Originals ↓</button><button type="button" data-jump="tv-live">Live From Grapevine ↓</button></div>
      <section><h2 id="tv-originals" tabindex="-1">GRL Originals</h2>${featuredShows()}</section>
      <section><h2 id="tv-live" tabindex="-1">Live From Grapevine</h2>${cardsFor(liveCoverage)}</section>
      <section><h2>More GRL Originals</h2>${cardsFor(originals)}</section>
      <section class="ed-dispatch" data-dispatch hidden></section><nav class="show-tools" aria-label="More from GRL">${pitch("sponsorship","Sponsor an episode or series")}<a href="#archive">Search the archive</a><a href="#series/live-music-guide">Guide editions</a><a href="photos/">GRL in photos</a></nav>
    </div></div>`;
  }
  main.addEventListener("click", event => {
    const target = event.target.closest("[data-jump]")?.dataset.jump;
    if (!target) return;
    const heading = document.getElementById(target);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  });

  const team = {
    jaime:{name:"Jaime Paxton",role:"Founder",title:"Meet Jaime",intro:"DcsJi0btzxQ",photo:"dispatch/DcsJi0btzxQ.jpg",
      bio:"Jaime brings more than 20 years in television production and creative development to Grapevine. She puts the music guide together and tells the stories behind Grapevine’s stages.",tag:"It started with the bands.",link:"Jaime’s story"},
    kelly:{name:"Kelly Wheeler",role:"Party Like Kelly",series:"party-like-kelly",intro:"DbjkgazNVc4",photo:"dispatch/DeXfdHstnIH.jpg",
      bio:"A four-band show on the lake. A parade on Main. An ugly sweater contest at Willhoite’s. Kelly’s there with a microphone.",tag:"Meet the people who make the party.",link:"Party Like Kelly"},
    lauren:{name:"Lauren Jackson",role:"Late Night Lauren",series:"late-night-lauren",intro:"DeV2YqUtEEp",photo:"series/lauren-main-street-DhRZGXNt2tD.jpg",
      bio:"Lauren’s first night with the GRL mic took her from Willhoite’s to Chill. Now she puts the people in the crowd on camera, too.",tag:"The crowd gets the mic.",link:"Late Night Lauren"},
    gary:{name:"Gary",role:"Gary’s Rock Run",series:"garys-rock-run",intro:"DcHfKxExSq5",
      bio:"Gary welcomes you at the door at Tolbert’s. On a Rock Run, he takes his camera from stage to stage so you can catch the bands you missed.",tag:"From the front door to the front row.",link:"Gary’s Rock Run"},
    melissa:{name:"Melissa Bass",role:"Melissa on Main",series:"melissa-on-main",intro:"DfX5C0ItDbp",
      bio:"Melissa was cheering for Grapevine bands long before she started filming them. Follow her from the patio at AJ’s to the dance floor at Tolbert’s.",tag:"Four stops. One Saturday on Main.",link:"Melissa on Main"},
    elexis:{name:"Elexis Rice",role:"Live music coverage",photo:"series/tv/DheQi5KNTVV.jpg",caption:"Blues at the Bull · Filmed by Elexis",
      bio:"At Bohemian Bull, Elexis caught Marcy Rodsky with the Mister Fantastic Blues Band. At Tolbert’s, she filmed Incognito from the dance floor while Melissa covered the stage.",tag:"The view from the dance floor.",link:"Through Elexis’s lens"},
    chris:{name:"Chris McNosky",role:"Web designer",photo:"grl-pick-neon.svg",caption:"Grapevine Rocks Live",
      bio:"Chris designed the GRL site so you can find tonight’s band, save a show and get directions to the next stop, all from your phone.",tag:"Pick a show. Plan your night.",link:"Explore the site"}
  };
  const personFor=id=>Object.keys(team).find(k=>team[k].series===id);
  const teamPath=key=>team[key].series?"#series/"+team[key].series:"#crew/"+key;
  function crewImage(key){
    const p=team[key];
    if(!p.photo)return seriesImage(series.find(s=>s.id===p.series),"crew");
    const alt=p.caption?"":p.name;
    return '<img loading="lazy" alt="'+esc(alt)+'" src="assets/'+p.photo+'">'+(p.caption?'<span class="crew-credit">'+esc(p.caption)+'</span>':"");
  }
  function crew(id){
    if(id&&Object.hasOwn(team,id))return team[id].series?seriesView(team[id].series):crewProfile(id);
    const keys=Object.keys(team);
    const shows=window.GRLGuide.getCatalog().shows;
    const rails=keys.map(k=>{
      const crew=team[k].name.split(" ")[0];
      return window.GRLScene.rail({crew,shows,title:"From "+crew});
    }).join("");
    return `<div class="wrap crew-page"><div class="scene-line"><h1>Meet the GRL Crew</h1><a href="#tv">Watch GRL TV →</a></div>
      <nav aria-label="Find a crew member" class="jump-links crew-index">${keys.map((key,i)=>`<button type="button" data-jump="crew-${i}">${team[key].name.split(" ")[0]}</button>`).join("")}</nav>
      <div class="crew-grid team-grid">${keys.map((key,i)=>{
        const p=team[key];
        return `<article data-member="${key}" id="crew-${i}" tabindex="-1">
          <a class="portrait team-face-${i}" href="${teamPath(key)}" aria-label="${esc(p.link)}">${crewImage(key)}</a>
          <div class="team-copy"><span class="scene-label">${p.role}</span><h2>${p.name}</h2><p>${p.bio}</p>
          <div class="crew-actions"><a class="crew-primary" href="${teamPath(key)}">${p.link} →</a>${p.intro?reel("https://www.instagram.com/reel/"+p.intro+"/","Meet "+p.name,null,"Meet "+p.name.split(" ")[0]):""}</div>
          <div class="crew-latest" data-crew-recent="${key}" hidden></div></div></article>`;
      }).join("")}</div>
      ${rails?`<details class="crew-library"><summary>More from the crew archive</summary>${rails}</details>`:""}
      <section class="ed-thanks"><h2>Behind the coverage</h2><p>Thanks to the musicians, venues and regular contributors who send in set times, photos and last-minute changes.</p><a href="#social">Search recent posts →</a> · <a href="#archive">Browse the archive →</a></section></div>`;
  }
  const crewStops=[
    {code:"DheQi5KNTVV",title:"Blues at the Bull",artist:"Mister Fantastic Blues Band",venue:"bohemian-bull",note:"Elexis catches Marcy Rodsky on a Sunday night at Bohemian Bull."},
    {code:"DhckgOotrXd",artist:"90 Proof Country",venue:"tolberts",note:"Two cameras in the crowd with Elexis and Melissa."},
    {code:"Dg4OYoKNBLS",artist:"Incognito",venue:"tolberts",note:"Melissa covers the stage while Elexis catches the dance floor."}
  ].map(p=>{
    const f=window.GRLTVPosts?.find(c=>c.code===p.code);
    return f?{...p,still:"series/tv/"+f.code+".jpg",runtime:f.runtime,y:f.y}:p;
  });
  function crewProfile(key){
    const p=team[key],founder=key==="jaime",music=key==="elexis";

    const tools=founder?[["guide","Live Music Guide","Find a show by date, artist or venue."],["tv","GRL TV","Watch The Real Bartenders of Grapevine and Late Night Lauren."],["partners","Work with GRL","Talk with the team about telling your story."]]:
      [["guide","Find a show","Filter by date or venue and tap the star to save a show."],["saved","Saved shows","Keep your picks together on this device."],["map","Venue map","Find the room and open directions."]];
    return `<div class="tv-show wrap crew-feature" data-member="${key}">
      <nav class="tv-trail"><a href="#crew" class="trail">Meet the crew</a><a href="#tv">GRL TV →</a></nav>
      <header class="tv-poster"><div class="tv-id"><a href="#crew">${tvBadge.replace("<b>TV</b>","<b>Crew</b>")}</a><span>${p.role}</span></div>
        <h1>${p.name.split(" ")[0]} <em>${p.name.split(" ")[1]}</em></h1><div class="tv-art tv-solo"><div class="tv-print primary">${crewImage(key)}</div></div>
        <p><strong class="gary-tagline">${p.tag}</strong>${p.bio}</p>
        <div class="tv-actions">${founder?reel("https://www.instagram.com/reel/"+p.intro+"/","Meet Jaime",null,"Meet Jaime"):music?'<button type="button" data-jump="crew-films">Watch clips ↓</button>':'<a href="#guide">Live Music Guide →</a>'}
        ${founder?'<a href="#about">About GRL →</a>':music?'<a href="#series/melissa-on-main">Melissa on Main →</a>':'<a href="#inquiry">Contact GRL →</a>'}</div></header>
      ${crewStream(key)}
      ${music?`<section><div class="tv-section-line"><h2 tabindex="-1" id="crew-films">Through Elexis’s lens</h2></div>
        <div class="tv-cuts">${crewStops.map(p=>tvPick(p,tvCatalog(),"elexis")).join("")}</div></section>${crewRooms(key)}`:
        `<nav class="crew-tools" aria-label="Explore GRL">${tools.map(([path,title,copy])=>`<a href="#${path}"><b>${title} →</b><span>${copy}</span></a>`).join("")}</nav>
        ${founder?'<section class="ed-dispatch" data-dispatch hidden></section>':'<section class="crew-now"><div class="tv-section-line"><h2>Coming up</h2><a href="#guide">Full guide →</a></div><div class="gary-dates" data-rooms="chris">${crewDates(key)}</div></section>'}`}
      <div class="tv-social"><strong>Like, share, follow &amp; rock on!</strong>${profileLinks()}</div></div>`;
  }
  function audienceSnapshot() {
    const { date, followers } = social.audience || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date) return "";
    const rows = social.profiles.filter(({label}) =>
      Number.isSafeInteger(followers?.[label]) && followers[label] >= 0);
    if (!rows.length) return "";
    return `<section class="wrap grl-audience" aria-labelledby="grl-followers">
      <div><h2 id="grl-followers">Social followers</h2>
        <p>Public profiles on <time datetime="${date}">${displayDate(date,{month:"long",day:"numeric",year:"numeric"})}</time>.
        People may follow GRL on more than one platform.</p></div>
      <ul>${rows.map(({label,url})=>`<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">
        <strong>${followers[label].toLocaleString("en-US")}</strong><span data-social-slot>${esc(label)} ↗</span></a></li>`).join("")}</ul>
    </section>`;
  }
  function partnerPage(){return packagePage()}
  const tvPosts = new Map(window.GRLPostIndex.map(row => [row[0],row]));
  const tvCurated = new Map(social.episodes.map(e => [e.url.split("/").filter(Boolean).at(-1),e]));
  const roomLabels = {
    tolberts: "Tolbert’s", "ajs-on-main": "AJ’s on Main", willhoites: "Willhoite’s", "bohemian-bull":"Bohemian Bull",
    "airport-cities-vfw": "VFW Post 10454", "grapevine-elks": "Elks Lodge",
    "chez-fabien": "Chez Fabien", piaf: "PIAF",
    "hop-and-sting": "Hop & Sting", "hotel-vin-lobby": "Hotel Vin", "third-rail": "Third Rail", chill: "Chill",
  };
  const partnerMarks = {tolberts:"tolberts.png",willhoites:"willhoites.png","ajs-on-main":"ajs-on-main.webp"};
  function tvArtwork(s) {
    const covers = {
      "party-like-kelly": ["dispatch/DeXfdHstnIH.jpg", "Kelly Wheeler with the GRL microphone at Lake Grapevine"],
      "late-night-lauren": ["series/lauren-main-street-DhRZGXNt2tD.jpg", "Lauren Jackson with her GRL microphone on Main Street"],
      "live-music-guide": ["series/DeQ9vHUtQfw.webp", "GRL’s illustrated Friday, October 9 music guide"],
      "band-of-the-month": ["rock-run.webp", "Illustration of a microphone and lightning bolt"],
    };
    const extra = {
      "garys-rock-run": ["dispatch/the-alternatives-tolberts-33s21-restored-v1-480.webp", "The Alternatives at Tolbert’s"],
      "melissa-on-main": ["series/incognito-tolberts-v1.webp", "Incognito at Tolbert’s"],
      "party-like-kelly": ["series/DbjkgazNVc4.webp","Kelly in GRL’s first mini rock documentary"],
      "real-bartenders": ["series/james-chez-fabien-DhZazeiNezO.jpg", "James C. behind the bar at Chez Fabien"],
      "late-night-lauren": ["series/Dhdkr1gtEaL.jpg", "Sylvester Jones Jr. at PIAF"],
    };
    const photo = ([file, alt]) => `<img src="assets/${file}" alt="${esc(alt)}" decoding="async">`;
    return `<div class="tv-art${extra[s.id]?"":" tv-solo"}">
      ${extra[s.id]?`<div class="tv-print secondary">${photo(extra[s.id])}</div>`:""}
      <div class="tv-print primary">${s.art?seriesImage(s):photo(covers[s.id])}</div></div>`;
  }

  function tvCatalog() {
    const {venues,shows} = window.GRLGuide.getCatalog();
    return {venues:new Set(venues.map(v=>v.id)), artists:new Set(shows.map(show=>show.artist))};
  }
  function tvLinks(pick, catalog) {
    const {venue, also, artist} = pick;
    const rooms = [venue,also,pick.additional].filter(id=>id && catalog.venues.has(id));
    const links = rooms.map(id=>`<a href="#venue/${id}">${esc(roomLabels[id])}</a>`);
    if (artist && catalog.artists.has(artist)) links.push(`<a href="#artist/${encodeURIComponent(artist)}">${pick.title&&pick.title!==artist?esc(artist):"Artist profile"}</a>`);
    return links.join("");
  }
  // Direct series visits start with the bundled catalog. Update just the profile
  // links as the live catalog arrives so an open video stays mounted.
  function syncSeriesLinks() {
    const id = main.querySelector(".tv-show")?.dataset.series;
    const groups = social.programs?.[id]?.groups;
    if (!groups) return;
    const catalog = tvCatalog();
    if(personFor(id))updateCrewRooms();
    const picks = new Map(groups.flatMap(group => group.picks).map(p => [p.code,p]));
    for (const card of main.querySelectorAll(".tv-cut[data-post]")) {
      const target = card.querySelector(".tv-related");
      if(!picks.has(card.dataset.post))continue;
      const html = tvLinks(picks.get(card.dataset.post), catalog);
      if (target.innerHTML !== html) target.innerHTML = html;
    }
  }
  function tvPick(pick, catalog, id) {
    const { code, artist, venue } = pick;
    const original = tvCurated.get(code);
    const [, date, kind] = tvPosts.get(code) || [];
    if (!date && !original) return "";
    const title = pick.title || artist || original?.title || "GRL on Instagram";
    const note = pick.note || original?.description;
    const platform = original?.platform || "Instagram";
    const url = original?.url || `https://www.instagram.com/${kind==="Video"?"reel":"p"}/${code}/`;
    const posted = date ? displayDate(date,{month:"short",day:"numeric",year:"numeric"}) : original.date;
    const venueName = roomLabels[venue];
    const media = artist && window.GRLShowMedia?.artists?.[artist.toLowerCase().replace(/\./g,"")]?.photo;
    const exact = media?.source?.includes("/"+code+"/");
    const photo = pick.still || pick.image ? "assets/"+(pick.still || pick.image) : exact ? media.src : "";
    const mark = partnerMarks[venue];
    const thumb = photo ? `<img src="${esc(photo)}" alt="" loading="lazy">`
      : mark ? `<img class="tv-room-mark" src="assets/venue-marks/${mark}" alt="${esc(venueName)}" loading="lazy">`
      : venue ? `<img src="${esc(window.GRLPhotos?.venues?.[venue]?.thumb || `assets/photos/thumbs/venues/${venue}.webp`)}" alt="${esc(venueName)}" loading="lazy">`
      : `<span class="tv-dateprint" aria-hidden="true">${esc(posted.slice(0,3))}<b>${esc(posted.match(/\d+/)[0])}</b></span>`;
    const video=id!=="live-music-guide" && (kind==="Video"||platform==="TikTok");
    const art={id,image:pick.still||pick.image||seriesCover(id).image,runtime:pick.runtime,y:pick.y};
    const poster=video?coverArt(art,true):"";
    const button=platform==="TikTok"?
      `<a class="tv-cover" aria-label="Watch ${esc(title)} on TikTok" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${poster}</a>`:
      `<button type="button" class="tv-cover" data-tv-open aria-label="Watch ${esc(title)}" aria-expanded="false">${poster}</button>`;
    return `<article class="tv-cut ${id}${video?" has-poster":""}${kind && kind!=="Video"?" tv-graphic":""}" data-post="${code}">
      <div class="tv-thumb">${video?button:thumb}</div>
      <div class="tv-info">
        <p class="tv-meta">${kind==="Video"||platform==="TikTok"?"Video":kind==="Carousel"?"Carousel":"Photo"} <span aria-hidden="true">/</span> ${pick.added?"Added":"Posted"} ${esc(posted)}</p>
        <h3>${esc(title)}</h3>
        <div class="tv-related">${tvLinks(pick,catalog)}</div>
      </div>
      ${note?`<p class="tv-note">${esc(note)}</p>`:""}
      <div class="tv-play">
        ${reader({platform,url,title,kind})}
        <a class="tv-original" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(title)} on ${platform} in a new tab">${platform} <span aria-hidden="true">↗</span></a>
      </div>
    </article>`;
  }

  main.addEventListener("click",e=>{
    const cover=e.target.closest("[data-tv-open]");
    if(cover)cover.closest(".tv-cut").querySelector("summary")?.click();
  });
  main.addEventListener("toggle",e=>{
    if(!e.target.matches(".tv-cut .post-reader"))return;
    const button=e.target.closest(".tv-cut").querySelector("[data-tv-open]");
    button?.setAttribute("aria-expanded",String(e.target.open));
    if(e.target.open&&button===document.activeElement)requestAnimationFrame(()=>e.target.scrollIntoView({block:"nearest"}));
  },true);

  // Preserve editorial groupings (episodes, field coverage, nights out).
  // Use publication dates within each, without changing the source archive.
  function orderedGroups(groups = []) {
    const dateOf = item => {
      const iso=tvPosts.get(item.code)?.[1];
      if(iso)return iso;
      // TikTok entries in the legacy collection have English display dates.
      const value=Date.parse(tvCurated.get(item.code)?.date+" 12:00 UTC");
      return Number.isFinite(value)?new Date(value).toISOString().slice(0,10):"";
    };
    return groups.map(group => group.sequence ? group : ({...group,
      picks: [...group.picks].sort((a,b) => dateOf(b).localeCompare(dateOf(a))||(b.published||0)-(a.published||0))
    }));
  }
  function garyLinks(){
    if(!window.GRLGary)return "";
    const links=Object.values(window.GRLGary.accounts).map(({name,url})=>
      `<a href="${url}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`).join("");
    return `<aside class="gary-follow" aria-label="Gary’s social posts">
      <nav aria-label="Follow Gary"><strong>Follow Gary</strong>${links}</nav>
      </aside>`;
  }

  let garyChecked=0, garySaved=[];
  async function refreshGary(){
    const target=main.querySelector(".gary-follow .gary-posts");
    if(!target||!window.GRLGary||document.hidden)return;
    function paint(){
      const shown=new Set(social.programs["garys-rock-run"].groups.flatMap(g=>g.picks.map(p=>p.code)));
      const rows=garySaved.filter(p=>p.source!=="instagram"||!shown.has(p.code));
      const stamp=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",year:"numeric"});
      const html=rows.slice(0,24).map(p=>
        `<a href="${esc(window.GRLGary.link(p))}" target="_blank" rel="noopener noreferrer"><span data-social-slot>${esc(window.GRLGary.accounts[p.source].name)} · ${stamp.format(p.published*1000)}</span><b>${esc(p.title)} ↗</b></a>`);
      const next=html.slice(0,2).join("")+(html.length>2?`<details><summary>More from Gary</summary>${html.slice(2).join("")}</details>`:"");
      if(target._garyHTML===next||target.contains(document.activeElement)||target.querySelector("details[open]"))return;
      target._garyHTML=next;
      target.innerHTML=next;
      const section=target.closest("section");
      section.hidden=!next;
      const hero=main.querySelector(".tv-garys-rock-run .gary-follow");
      if(rows[0]?.published>Date.now()/1000-7*86400&&hero&&hero!==section)hero.after(section);
    }
    paint();
    if(Date.now()-garyChecked<60000)return;
    garyChecked=Date.now();
    try{
      const res=await fetch("gary-posts.json",{cache:"no-cache",signal:AbortSignal.timeout(9000)});
      if(!res.ok)throw Error();
      const rows=window.GRLGary.merge([],await res.json());
      if(rows.length)garySaved=rows;
      if(target.isConnected)paint();
      else if(main.querySelector(".gary-follow .gary-posts"))refreshGary();
    }catch{ /* Keep the last working links and the three direct profiles. */ }
  }

  function filmedNight(section,catalog,key){
    const when=displayDate(section.night,{weekday:"short",month:"short",day:"numeric",year:"numeric"});
    const stops=section.picks.map((pick,i)=>{
      const {artist,code,still,y,runtime,venue}=pick;
      const url="https://www.instagram.com/reel/"+code+"/";
      return `<article class="tv-cut gary-stop" data-post="${code}">
        <button type="button" class="gary-scene" data-tv-open aria-label="Watch ${esc(artist)} at ${esc(roomLabels[venue])}" aria-expanded="false">
          <img src="assets/${esc(still)}" loading="lazy" alt="" style="object-position:50% ${y}%">
          <span>0${i+1}</span><b>▶ &nbsp;${runtime}</b>
        </button>
        <h3>${esc(artist)}</h3><div class="tv-related">${tvLinks(pick,catalog)}</div>
        <div class="tv-play">${reader({platform:"Instagram",url,title:artist,kind:"Video"})}
        <a class="tv-original" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(artist)} on Instagram">Instagram ↗</a></div>
      </article>`;
    });
    return `<section aria-labelledby="${key}-night">
      <div class="tv-section-line"><h2 tabindex="-1" id="${key}-night">${section.name}</h2><time datetime="${section.night}">${when}</time></div>
      <div class="gary-stops">${stops.join("")}</div></section>`;
  }
  function crewHandle(key){
    const handle=window.GRLCrew?.accounts[key];
    const first=team[key].name.split(" ")[0];
    return handle?`<nav class="team-follow" aria-label="Follow ${first}"><strong>${team[key].name}</strong>
      <a href="https://www.instagram.com/${handle}/" target="_blank" rel="noopener noreferrer">@${handle} ↗</a><a href="#social">GRL posts →</a></nav>`:"";
  }
  function crewStream(key){
    const first=team[key].name.split(" ")[0];
    return `<section class="team-news" hidden><div class="tv-section-line"><h2>More with ${first}</h2></div><div class="gary-posts" data-crew-posts="${key}"></div></section>`;
  }
  let crewRows=[],crewCheck=0,crewLoading=false;
  function showCredits(){
    const source=window.GRLCrew;
    if(!source)return;
    for(const target of main.querySelectorAll("[data-crew-posts],[data-crew-recent]")){
      if(target.contains(document.activeElement)||target.querySelector("details[open]"))continue;
      const card=target.hasAttribute("data-crew-recent");
      const key=target.dataset.crewPosts||target.dataset.crewRecent;
      const shown=card?[]:[...main.querySelectorAll(".tv-cut[data-post]")].map(a=>a.dataset.post);
      if(!card&&team[key].intro)shown.push(team[key].intro);
      const posts=source.stories(crewRows,key,shown);
      const links=posts.slice(0,card?1:12).map(row=>{
        const network=source.platform(row.url);
        const code=network==="Instagram"&&row.url.split("/").filter(Boolean).at(-1);
        const pick=(key==="elexis"?crewStops:social.programs[team[key].series]?.groups.flatMap(g=>g.picks))?.find(p=>p.code===code);
        const text=pick?.title||pick?.artist||row.title;
        const where=pick?.venue&&roomLabels[pick.venue];
        const date=code?(new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",year:"numeric"})).format(row.published*1000):"";
        return `<a href="${esc(row.url)}" target="_blank" rel="noopener noreferrer"><span data-social-slot>${network}${date?" · "+date:""}</span><b>${esc(text)}${where?" · "+esc(where):""} ↗</b></a>`;
      });
      const html=links.slice(0,2).join("")+(links.length>2?`<details><summary>More posts</summary>${links.slice(2).join("")}</details>`:"");
      if(html===target._view)continue;
      target._view=html;
      target.innerHTML=html;
      (card?target:target.closest("section")).hidden=!html;
    }
  }
  async function refreshCredits(){
    if(!window.GRLCrew||document.hidden||!main.querySelector("[data-crew-posts],[data-crew-recent]"))return;
    showCredits();
    if(crewLoading||Date.now()-crewCheck<55000)return;
    crewLoading=true;
    crewCheck=Date.now();
    try{
      const res=await fetch("crew-posts.json",{cache:"no-cache",signal:AbortSignal.timeout(10000)});
      if(!res.ok)throw Error();
      const next=window.GRLCrew.merge([],await res.json());
      if(next.length){crewRows=next;showCredits()}
    }catch{ /* Curated coverage and the most recent successful read remain on screen. */ }
    finally{crewLoading=false}
  }
  function crewDates(key){
    const places=new Set();
    const groups=social.programs[team[key].series]?.groups||[];
    const first=key==="melissa"&&groups.find(g=>g.sequence);
    const picks=key==="elexis"?crewStops:[...(first?.picks||[]),...groups.flatMap(g=>g.picks)];
    for(const p of picks)for(const id of [p.venue,p.also,p.additional])if(id&&roomLabels[id])places.add(id);
    const upcoming=id=>window.GRLGuide.upcomingForVenue(id).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0];
    const venues=key==="chris"?window.GRLGuide.getVenues():[...places].map(id=>({id,name:roomLabels[id]}));
    const items=venues.map(v=>({...v,next:upcoming(v.id)}));
    const rows=key==="chris"?items.filter(v=>v.next)
      .sort((a,b)=>(a.next.date+a.next.time).localeCompare(b.next.date+b.next.time)).slice(0,3):items;
    return rows.map(({id,name,next})=>{
      const act=next?.artist||next?.title;
      return `<div><a href="#venue/${encodeURIComponent(id)}">${esc(name)} →</a>${next?
        `<a href="#show/${encodeURIComponent(next.id)}"><time datetime="${esc(next.date)}">${displayDate(next.date,{month:"short",day:"numeric"})}</time> ${esc(act)}</a>`:
        `<span>See venue profile</span>`}</div>`;
    }).join("")||'<a href="#venues">Browse venue schedules →</a>';
  }
  function crewRooms(key){
    const title=key==="gary"?"Where Gary’s been":key==="melissa"?"Melissa’s stops":key==="lauren"?"Lauren’s nights out":key==="kelly"?"Where Kelly’s been":"Through the crowd";
    return `<section aria-labelledby="${key}-venues"><div class="tv-section-line"><h2 id="${key}-venues" tabindex="-1">${key==="elexis"?"Where to catch the music":title}</h2><span class="gary-next">Next shows</span></div>
      <div class="gary-dates" data-rooms="${key}">${crewDates(key)}</div></section>
      ${key==="gary"?'<section class="gary-follow" hidden aria-labelledby="gary-originals"><div class="tv-section-line"><h2 id="gary-originals">From Gary’s pages</h2></div><div class="gary-posts"></div></section>':""}`;
  }
  function updateCrewRooms(){
    const list=main.querySelector("[data-rooms]");
    if(!list||list.contains(document.activeElement))return;
    const html=crewDates(list.dataset.rooms);
    if(list._shown!==html){list.innerHTML=html;list._shown=html}
  }
  main.addEventListener("click",event=>{
    const control=event.target.closest("[data-intro]");
    if(!control)return;
    const details=main.querySelector('.tv-cut[data-post="'+control.dataset.intro+'"] .post-reader');
    if(!details)return;
    details.open=true;
    details.querySelector("summary").focus({preventScroll:true});
    details.scrollIntoView({block:"start"});
  });

  function tvSection(section, catalog, number,id) {
    if (section.sequence && personFor(id)) return filmedNight(section,catalog,personFor(id));
    const when = section.night ? displayDate(section.night,{weekday:"short",month:"short",day:"numeric",year:"numeric"}) : "";
    return `<section class="tv-collection" aria-labelledby="collection-${number}">
      <div class="tv-section-line"><h2 tabindex="-1" id="collection-${number}">${esc(section.name)}</h2>${when?`<time datetime="${section.night}">${when}</time>`:""}</div>
      ${id==="garys-rock-run"&&section.name==="At Tolbert’s"?
        '<p class="gary-history">Before Gary caught these sets on Main Street, Stevie Ray Vaughan, Jimmie Vaughan and Lou Ann Barton played the original Tolbert’s in Dallas. The Grapevine location opened in 2006. <a href="https://360westmagazine.com/tolberts-a-texas-tale/" target="_blank" rel="noopener noreferrer">Kathleen Tolbert Ryan tells the story ↗</a></p>':""}
      <div class="tv-cuts">${section.picks.map(pick=>tvPick(pick,catalog,id)).join("")}</div>
    </section>`;
  }

  const tvBadge = `<span class="tv-bug"><picture class="grl-pick"><img src="assets/grl-pick-neon.svg?v=f8786ff72a" width="150" height="150" alt=""></picture>GRL <b>TV</b></span>`;
  function seriesView(id) {
    const s = series.find(item=>item.id===id);
    const program = social.programs?.[id];
    const gary = id==="garys-rock-run",key=personFor(id),host=team[key];
    if (!s || !program) return missing();
    const guide = id==="live-music-guide", band = id==="band-of-the-month";
    const manual=desk().episodes?.[id];
    const pinned=manual?.url?.split("/").filter(Boolean).at(-1);
    const unlisted=manual?.title&&!program.groups.some(g=>g.picks.some(p=>p.code===pinned));
    const catalog = tvCatalog();
    const count = window.GRLArchive.count(id);
    const category = s.broadcast ? "Live From Grapevine" : guide ? "Guide editions" : "GRL Originals";
    const archive = count ? `<a href="#archive/${id}">Archive · ${count} posts <span aria-hidden="true">→</span></a>` : "";
    const action = gary||key==="melissa" ? `<button type="button" data-jump="${key}-night">${gary?"One night":"Saturday on Main"} ↓</button>` : band ? '<a href="#submit-band">Send a band profile →</a>' : guide ? '<a href="#guide">Current music guide →</a>' :
      `<button type="button" data-jump="collection-0">${s.broadcast?"See stops":"Browse videos"} ↓</button>`;
    const next = s.broadcast ? (id==="garys-rock-run"?"melissa-on-main":"garys-rock-run") : null;
    const related = next ? [next] : [...flagships,...originals].filter(n=>n!==id);
    return `<div class="tv-show wrap tv-${id}" data-series="${id}">
      <nav class="tv-trail" aria-label="Series navigation"><a class="trail" href="#tv">Back to GRL TV</a><a href="#crew">Meet the crew →</a></nav>
      <header class="tv-poster">
        <div class="tv-id"><a href="#tv" aria-label="All GRL TV series">${tvBadge}</a><span>${category}</span></div>
        <h1>${band?'<small>Grapevine Rocks Live: </small>':""}${program.title[0]} <em>${program.title[1]}</em></h1>
        ${tvArtwork(s)}
        <p>${host?`<strong class="gary-tagline">${host.tag}</strong>`:""}${esc(program.intro)}</p>
        <div class="tv-actions">${action}${host?`<button type="button" data-intro="${host.intro}" ${gary?"data-meet-gary":""}>Meet ${host.name.split(" ")[0]} ▸</button><button type="button" data-jump="${key}-venues">Venues ↓</button>`:""}${archive}${guide || band ? "" : pitch("sponsorship","Sponsor an episode or series",id)}${guide?'<a href="#updates">Get the guide by email</a>':band?'<a href="#artists">Browse local artists →</a>':""}</div>
      </header>
      ${gary?garyLinks():""}
      ${band?spotlight():""}
      ${unlisted?'<section class="ed-spot"><h2>'+esc(manual.title)+'</h2>'+reel(manual.url,manual.title)+'</section>':""}
      ${host&&!gary?crewHandle(key):""}
      ${orderedGroups(program.groups).map((g,i)=>tvSection(g,catalog,i,id)+(host&&(g.sequence||(!gary&&key!=="melissa"&&i===0))?crewRooms(key):"")+(i===0&&host&&!gary?crewStream(key):"")).join("")}
      ${band?`<section class="tv-send"><h2>What to send</h2>
        <ol><li><b>The band</b> Name the act and link to its official site or social profile.</li>
        <li><b>The sound</b> Add a track or a live clip in the Listen link field. Tell us where you caught the band in the short bio.</li>
        <li><b>The photo</b> If you have permission, include a shot of the band and the photographer’s name.</li></ol>
        <p>Jaime reviews submissions before anything appears on GRL.</p></section>`:
        ""}
      <nav class="tv-more" aria-label="Explore more GRL TV"><h2>${next?"Also live from Grapevine":"More GRL TV"}</h2>
        ${related.map(other=>`<a href="#series/${other}">${esc(series.find(o=>o.id===other).name.replace("Grapevine Rocks Live: ",""))} →</a>`).join("")}
        <a href="#tv">All series →</a>${archive}
      </nav>
      <div class="tv-social"><strong>Like, share, follow &amp; rock on!</strong>${profileLinks()}</div>
    </div>`;
  }

  const businessMap = b => external("Directions ↗",
    "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(b.address + ", Grapevine, TX"));
  function local() {
    return (
      header(
        "Around Grapevine",
        "Around town",
        "Before the first set, head upstairs for a guitar, dig for records downstairs, or make a stop on South Main.",
        "org",
      ) +
      '<div class="wrap compact"><p class="directory-note">Start at 1641 W. Northwest Highway. You can visit two local shops without moving the car.</p>' +
      '<a class="local-spotlight" href="https://www.instagram.com/p/Dd7zZY7NKOb/"><img src="assets/dispatch/Dd7zZY7NKOb.jpg" alt="Guitar Joe holding a gold electric guitar at Grapevine Guitar Loft"><div><span>GRL on location</span><h2>Meet Guitar Joe</h2><p>Upstairs at Grapevine Guitar Loft, Joe fixes guitars and plays them, too. The GRL crew has trusted him with their own instruments for years.</p><b data-social-slot>Watch on Instagram ↗</b></div></a>' +
      [businesses[0], businesses[2], businesses[1]]
        .map(
          (b) =>
            '<article class="story"><span class="meta">' +
            b.kind +
            " · " +
            b.address +
            '</span><h2><a href="#business/' +
            b.id +
            '">' +
            b.name +
            "</a></h2><p>" +
            b.text +
            '</p><div class="shop-steps"><a href="#business/' + b.id + '">Visit details →</a>' + businessMap(b) + '</div></article>',
        )
        .join("") +
      `<section class="business-outro"><h2>Run a local business?</h2><p>No stage required. Invite us into your shop, restaurant or studio for a spotlight, plan a promotional video or advertise alongside a GRL series.</p>
        <div class="show-tools">${pitch("production","Plan a spotlight")}${pitch("sponsorship","Advertise with GRL")}<a href="#partners">Work with GRL →</a></div></section></div>`
    );
  }
  function business(id) {
    const b = businesses.find((b) => b.id === id);
    if (!b) return missing();
    const neighbor = businesses.find(item => item.address === b.address && item !== b);
    return (
      header(
        "Local business · " + b.kind,
        b.name,
        b.address + ", Grapevine, TX",
        "org",
      ) +
      '<div class="wrap compact stack"><a class="trail" href="#local">All local businesses</a><article class="story shop-stop"><p class="sub">' +
      b.text +
      '</p><p class="inline-links">' +
      businessMap(b) + external("Official business website", b.url) +
      (b.video ? external(b.video[0], b.video[1]) : "") +
      (b.id === "guitar-loft"
        ? external(
            "GRL’s Guitar Joe feature on Instagram",
            "https://www.instagram.com/p/Dd7zZY7NKOb/",
          )
        : "") +
      '</p></article><nav class="shop-steps" aria-label="Plan your visit">' +
      (neighbor ? '<a href="#business/' + neighbor.id + '">Same address · ' + neighbor.name + ' →</a>' : "") +
      '<a href="#guide/tonight">Tonight’s shows →</a><a href="#map">Venue map →</a></nav></div>'
    );
  }
  function events() {
    return header("Around town", "Community events", "Plan a Grapevine night out, from the first stop to the last set.", "org") +
      '<div class="wrap compact updates-grid"><article class="story"><h2>What’s happening in Grapevine?</h2><p>Find festivals, family events, and seasonal celebrations on the city’s calendar. Check with the organizer for hours and tickets.</p>' +
      external("Grapevine events calendar ↗", "https://www.grapevinetexasusa.com/events/") +
      '</article><article class="story"><h2>Make a night of it</h2><p>Find a set near your plans, then see which venues are within walking distance.</p><div class="actions"><a href="#guide/tonight">Tonight’s shows</a> · <a href="#guide/weekend">This weekend</a> · <a href="#map">Venue map</a></div></article></div>';
  }
  function partners() {
    return partnerPage();
  }
  function availableTracks() {
    const settings = window.GRLStorefront;
    const choices = [
      ["custom", "Custom venue arrangement"],
      ["production", "One-time production project"],
      ["sponsorship", "Advertising or sponsorship"],
    ];
    const records = Array.isArray(settings?.services) ? settings.services : [];
    return choices.flatMap(([id, label]) => {
      const match = records.find(item => item.id === id);
      if (match?.active === false || (id === "custom" && settings?.partnerships?.customQuote === false)) return [];
      return [[id, match?.name || label]];
    });
  }
  const profileUrl = (label) =>
    social.profiles.find((profile) => profile.label === label)?.url || "";
  function contactDestinations() {
    return (
      '<div class="contact-actions">' +
      externalButton("Message GRL on Instagram", contact.instagramMessage) +
      externalButton("Message GRL on Facebook", contact.facebookMessage, "light") +
      '</div><nav class="contact-sources" aria-label="More ways to reach GRL">' +
      external("Follow GRL on Instagram", profileUrl("Instagram")) +
      external("Visit the GRL Facebook page", profileUrl("Facebook")) +
      external("Email GRL via Grapevine Chamber ↗", contact.chamber) +
      "</nav>"
    );
  }
  function sponsorshipSeries() {
    const [, service, id] = location.hash.split("/");
    return service === "sponsorship" && programming.includes(id) ? id : "";
  }
  function inquiry(id) {
    const tracks = availableTracks();
    const requested = ["custom", "sponsorship", "production"].includes(id);
    const accepting = !requested || tracks.some(([key]) => key === id);
    return `<div class="grl-connect"><div class="wrap">
      <a href="#partners" class="trail">← Work with GRL</a>
      <h1>Start a conversation</h1>
      <div class="grl-connect-layout">
        ${tracks.length && accepting ? `<form id="inquiry-form">
          <label>What are you interested in?
            <select id="service" name="service">${tracks.map(([key,label]) => `<option value="${key}" ${id===key ? "selected" : ""}>${esc(label)}</option>`).join("")}</select>
          </label>
          ${tracks.some(([key]) => key === "sponsorship") ? `<div id="sponsor-interest" class="grl-contact-pair" hidden>
            <label>Which show?
              <select id="sponsor-show">
                <option value="">Open to suggestions</option>
                ${programming.map(slug => {
                  const name = series.find(show => show.id === slug).name.replace("Grapevine Rocks Live: ", "");
                  return `<option value="${esc(name)}" ${sponsorshipSeries() === slug ? "selected" : ""}>${esc(name)}</option>`;
                }).join("")}
              </select>
            </label>
            <label>How often?
              <select id="sponsor-scope"><option value="">Let’s discuss</option><option>One episode</option><option>Entire series</option></select>
            </label>
          </div>` : ""}
          <div class="grl-contact-pair">
            <label>Your name<input type="text" name="name" autocomplete="name" maxlength="110" required></label>
            <label>Email<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
          </div>
          <label>Venue, business, or organization<input name="place" autocomplete="organization" maxlength="140" required></label>
          <label>What do you have in mind?<textarea name="details" id="project" maxlength="900" rows="4" placeholder="Tell us about your audience, timing, or a particular show." required></textarea></label>
          <input type="text" hidden name="contactWebsite" tabindex="-1" autocomplete="off" aria-label="Leave blank">
          <label class="grl-consent"><input type="checkbox" name="permission" required> GRL can email me about this request.</label>
          <button class="btn" type="submit">Send inquiry →</button>
          <div id="inquiry-status" role="status" tabindex="-1"></div>
        </form>` : '<p>For this request, please contact GRL directly using the links here.</p>'}
        <aside><h2>Prefer a message?</h2><p>Reach GRL directly on social media. You can also send photos or a media kit there.</p>${contactDestinations()}</aside>
      </div></div></div>`;
  }
  function submissionURL(configured) {
    try {
      const target = new URL(configured);
      const catalog = new URL(window.GRL_CATALOG_URL);
      return target.protocol === "https:" && target.origin === catalog.origin && !target.username && !target.password
        ? target.href : "";
    } catch (_) { return ""; }
  }
  const showSubmissionURL = () => submissionURL(window.GRLVenueSubmissionURL);
  const bandSubmissionURL = () => submissionURL(window.GRLBandSubmissionURL);
  const maxBandPhotoBytes = 300 * 1024;
  const maxBandPhotoInput = 15 * 1024 * 1024;

  function submitShow(id) {
    const directIntake = Boolean(showSubmissionURL());
    return (
      header(
        "Music guide",
        id ? "Report a change" : "Submit a show",
        id ? "Send a correction or cancellation for GRL to verify." : "Bands and venues can send a show, a time change, or a cancellation for GRL to review.",
        "rose",
      ) +
      '<div class="wrap compact"><a href="#guide" class="trail grl-music-guide-button">Back to the music guide</a><div class="content-form contact-composer"><div><p class="notice">GRL reviews each show before listing it. Include an official link if you have one.</p><form id="show-submit-form"><div class="field-pair"><div><label for="show-artist">Artist or event</label><input id="show-artist" name="artist" type="text" maxlength="120" placeholder="Artist or event name" required></div><div><label for="show-venue">Venue</label><input id="show-venue" name="venue" type="text" maxlength="120" placeholder="Venue name" required></div></div><div class="composer-fields"><label for="show-date">Date<input id="show-date" name="date" type="date" required></label><label for="show-time">Start time (Central)<input id="show-time" name="time" type="time" required></label><label for="show-end-time">End time (optional)<input id="show-end-time" name="endTime" type="time"></label></div><label for="show-source">Official event or artist link <span>(optional)</span></label><input id="show-source" name="source" type="url" maxlength="500" inputmode="url" placeholder="https://"><label for="show-notes">Useful details <span>(optional)</span></label><textarea id="show-notes" name="notes" maxlength="800" placeholder="Cover, age policy, ticket details or a schedule note."></textarea><button class="btn" type="submit">' + (directIntake ? "Submit to GRL" : "Prepare submission") +
      '</button>' + (directIntake ? '<button type="button" class="grl-text-button" id="show-message-fallback">Prepare a direct message instead</button><p id="show-intake-status" role="status" aria-live="polite"></p>' : '') +
      '</form></div><aside class="contact-panel" aria-labelledby="show-contact-title"><h2 class="box-title" id="show-contact-title">Contact GRL</h2><p>Already have a show poster or complete listing? Send it directly to GRL.</p>' +
      contactDestinations() +
      '<section class="composer-output" aria-labelledby="show-draft-title" hidden><h2 class="box-title" id="show-draft-title">Your submission message</h2><p>Copy the event outline, then choose a messaging link to send it to GRL.</p><textarea id="show-draft" readonly rows="12" aria-label="Prepared show submission"></textarea><div class="contact-actions"><button class="btn ink copy-message" id="copy-show" type="button">Copy show details</button></div><p class="composer-status" id="show-status" role="status" aria-live="polite"></p></section></aside></div></div>'
    );
  }
  function bandSubmission(id) {
    const endpoint = bandSubmissionURL();
    let artist = "";
    try { artist = decodeURIComponent(id || "").trim().slice(0, 140); } catch (_) {}
    return (
      header("Music guide", "Update a band profile", "Send Jaime the photo, links, and bio you’d like GRL to use.", "rose") +
      '<div class="wrap compact"><a href="#guide" class="trail grl-music-guide-button">Back to the music guide</a>' +
      '<div class="content-form contact-composer grl-band-form"><div>' +
      (endpoint ? '<p class="notice" id="band-form-note">Jaime reviews every submission. Nothing goes live automatically.</p>' +
        '<form id="band-submit-form" aria-describedby="band-form-note">' +
        '<div class="field-pair"><div><label for="band-artist">Artist or band name</label><input id="band-artist" name="artist" type="text" required maxlength="140" value="' + esc(artist) + '">' +
        '</div><div><label for="band-official">Official band link</label><input id="band-official" name="officialUrl" type="url" required maxlength="500" inputmode="url" placeholder="https://" aria-describedby="band-official-help"></div></div><p id="band-official-help" class="grl-band-help">Your website, official artist page, or public band account.</p>' +
        '<label for="band-bio">Short bio <span>(optional)</span></label><textarea id="band-bio" name="bio" maxlength="900" rows="4"></textarea>' +
        '<div class="field-pair"><div><label for="band-listen">Listen link <span>(optional)</span></label><input id="band-listen" name="listenUrl" type="url" maxlength="500" inputmode="url" placeholder="https://">' +
        '</div><div><label for="band-site">Website link <span>(optional)</span></label><input id="band-site" name="siteUrl" type="url" maxlength="500" inputmode="url" placeholder="https://"></div></div>' +
        '<fieldset class="grl-band-photo-fields"><legend>Band photo <span>(optional)</span></legend>' +
        '<p id="band-photo-rules" class="grl-band-help">Use a photo you’re allowed to share. Upload one image or give a link.</p>' +
        '<label for="band-photo-url">Direct image link</label><input id="band-photo-url" name="photoUrl" type="url" maxlength="500" inputmode="url" placeholder="https://" aria-describedby="band-photo-rules">' +
        '<label for="band-photo-file">Or upload an image</label><input id="band-photo-file" name="photoUpload" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" aria-describedby="band-photo-limit"><p id="band-photo-limit" class="grl-band-help">JPG, PNG, or WebP up to 15 MB. Your browser resizes large photos before sending a copy.</p>' +
        '<div class="field-pair"><div><label for="band-photo-alt">Brief image description</label><input id="band-photo-alt" name="photoAlt" type="text" maxlength="180" placeholder="For visitors who can’t see the image">' +
        '</div><div><label for="band-photo-credit">Photo credit</label><input id="band-photo-credit" name="photoCredit" type="text" maxlength="120" placeholder="Photographer or rights holder"></div></div><label class="choice grl-band-photo-permission"><input name="photoPermission" type="checkbox"> <span>I own this photo or have permission for GRL to publish it.</span></label></fieldset>' +
        '<button class="btn" type="submit">Send for review</button><p class="composer-status" id="band-submit-status" role="status" aria-live="polite"></p></form>'
        : '<p class="notice">Online submissions are unavailable. Send your band name, bio, links and a photo you’re allowed to share to GRL directly.</p>') +
      '</div><aside class="contact-panel" aria-labelledby="band-contact-title"><h2 id="band-contact-title" class="box-title">Contact GRL</h2><p>Reach GRL directly about your band profile or an existing submission.</p>' +
      contactDestinations() + '</aside></div></div>'
    );
  }

  async function bandPhotoPayload(file) {
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png = [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a].every((byte, i) => bytes[i] === byte);
    const webp = [0x52,0x49,0x46,0x46,0x57,0x45,0x42,0x50]
      .every((byte, i) => bytes[i + (i >= 4 ? 4 : 0)] === byte);
    const mime = jpeg ? "image/jpeg" : png ? "image/png" : webp ? "image/webp" : "";
    if (!mime || (file.type && file.type.toLowerCase() !== mime)) throw new Error("Choose a JPG, PNG or WebP image.");
    let prepared = file;
    let image;
    try {
      image = await createImageBitmap(file);
      if (file.size > maxBandPhotoBytes || Math.max(image.width, image.height) > 2400) {
        // Preserve the full frame. Bound the canvas and the service payload independently.
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        for (const edge of [1800, 1400, 1080, 800]) {
          const scale = Math.min(1, edge / Math.max(image.width, image.height));
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const type = mime === "image/jpeg" ? "image/jpeg" : "image/webp";
          prepared = await new Promise(resolve => canvas.toBlob(resolve, type, edge > 1400 ? .87 : .81));
          if (prepared && prepared.size <= maxBandPhotoBytes) break;
        }
      }
    } catch (_) {
      throw new Error("We couldn’t read that photo. Try another JPG, PNG, or WebP, or use a direct link.");
    } finally {
      image?.close();
    }
    if (!prepared || prepared.size > maxBandPhotoBytes) throw new Error("Try a smaller photo or paste a direct image link.");
    const data = new Uint8Array(await prepared.arrayBuffer());
    let binary = "";
    for (let cursor = 0; cursor < data.length; cursor += 0x8000)
      binary += String.fromCharCode(...data.subarray(cursor, cursor + 0x8000));
    return { mime: prepared.type || mime, base64: btoa(binary) };
  }

  function bindBandSubmission() {
    const endpoint = bandSubmissionURL();
    const form = document.getElementById("band-submit-form");
    if (!endpoint || !form) return;
    const submit = form.querySelector('button[type="submit"]');
    const status = document.getElementById("band-submit-status");
    const photoFile = form.elements.photoUpload;
    const permission = form.elements.photoPermission;
    const value = (data, key) => String(data.get(key) || "").trim();
    const fields = ["artist", "officialUrl", "bio", "listenUrl", "siteUrl", "photoUrl", "photoAlt", "photoCredit"];
    const links = ["officialUrl", "listenUrl", "siteUrl", "photoUrl"];
    let pending = false;
    let sent = false;
    function resetValidation() {
      [...fields.map(key => form.elements[key]), photoFile, permission].forEach(field => field.setCustomValidity(""));
      if (sent) {
        sent = false;
        submit.disabled = false;
        status.textContent = "";
      }
    }
    form.addEventListener("input", resetValidation);
    form.addEventListener("change", resetValidation);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (pending || sent) return;
      const data = new FormData(form);
      const payload = Object.fromEntries(fields.map(key => [key, value(data, key)]));
      const file = photoFile.files?.[0];
      if (!payload.artist) form.elements.artist.setCustomValidity("Enter an artist or band name.");
      for (const key of links) {
        if (!payload[key]) continue;
        try {
          const url = new URL(payload[key]);
          if (url.username || url.password || url.protocol !== "https:") throw new Error();
        } catch (_) {
          form.elements[key].setCustomValidity(key === "photoUrl" ? "Use a direct https:// image link." : "Use a full web link beginning with https://.");
        }
      }
      if (file && payload.photoUrl) photoFile.setCustomValidity("Upload a photo or enter an image link, not both.");
      if (file && !file.size) photoFile.setCustomValidity("Choose an image file that isn’t empty.");
      if (file && file.size > maxBandPhotoInput) photoFile.setCustomValidity("Choose a photo up to 15 MB or use a direct link.");
      if (file || payload.photoUrl) {
        if (!payload.photoAlt) form.elements.photoAlt.setCustomValidity("Add a brief image description.");
        if (!payload.photoCredit) form.elements.photoCredit.setCustomValidity("Enter the photographer or rights holder.");
        if (!permission.checked) permission.setCustomValidity("Confirm you have permission to publish this photo.");
        else payload.photoPermission = true;
      }
      if (!form.reportValidity()) return;
      if (!file && !fields.slice(2).some(key => payload[key])) {
        status.textContent = "Add at least one profile update, such as a bio, link or photo.";
        return;
      }
      pending = true;
      submit.disabled = true;
      form.setAttribute("aria-busy", "true");
      const lock = fields.map(key => form.elements[key]).concat(photoFile, permission);
      lock.forEach(input => { input.disabled = true; });
      status.textContent = file ? "Preparing your photo…" : "Sending your profile to Jaime…";
      try {
        if (file) {
          try {
            payload.photoUpload = await bandPhotoPayload(file);
            status.textContent = "Sending your profile to Jaime…";
          } catch (error) {
            status.textContent = error.message;
            return;
          }
        }
        const response = await fetch(endpoint, {
          method: "POST",
          credentials: "omit",
          redirect: "error",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
          ...(typeof AbortSignal.timeout === "function" ? { signal: AbortSignal.timeout(15000) } : {}),
        });
        if (response.status !== 201) {
          status.textContent = response.status === 429 ? "Too many attempts. Try again later or contact GRL directly."
            : "Couldn’t confirm receipt. Your details are still here. Try again or contact GRL directly.";
          return;
        }
        const confirmation = await response.json();
        if (typeof confirmation?.id !== "string" || !confirmation.id.trim()) throw new Error("Missing confirmation");
        sent = true;
        form.removeAttribute("data-draft");
        status.textContent = "Received for review. Jaime must approve your update before anything appears on GRL.";
      } catch (_) {
        status.textContent = "Couldn’t confirm receipt. Your details are still here. Try again or contact GRL directly.";
      } finally {
        pending = false;
        submit.disabled = sent;
        lock.forEach(input => { input.disabled = false; });
        form.removeAttribute("aria-busy");
      }
    });
  }

  function bindComposer(formId, draftId, statusId, copyId, makeDraft, options = {}) {
    const form = document.getElementById(formId);
    if (!form) return;
    const draft = document.getElementById(draftId),
      status = document.getElementById(statusId),
      copy = document.getElementById(copyId),
      output = draft.closest(".composer-output");
    let preparedState = "";
    const state = () => new URLSearchParams(new FormData(form)).toString();
    const valid = () => {
      for (const field of form.querySelectorAll("[required]")) {
        field.setCustomValidity("");
        if (!String(field.value).trim())
          field.setCustomValidity("Please complete this field.");
      }
      options.validate?.(form);
      return form.reportValidity();
    };
    const invalidate = (event) => {
      if (typeof event?.target?.setCustomValidity === "function")
        event.target.setCustomValidity("");
      if (!preparedState) return;
      preparedState = "";
      draft.value = "";
      output.hidden = true;
      status.textContent = "";
    };
    for (const eventName of ["input", "change"])
      form.addEventListener(eventName, invalidate);
    function prepare() {
      if (!valid()) return;
      draft.value = makeDraft(new FormData(form));
      preparedState = state();
      output.hidden = false;
      draft.focus();
      draft.select();
      status.textContent =
        "Your message is ready. Copy it, then choose a GRL message route.";
    }
    if (options.submit) {
      const intakeStatus = document.getElementById("show-intake-status");
      const submit = form.querySelector('button[type="submit"]');
      let submittedState = "";
      let pending = false;
      form.addEventListener("input", () => {
        if (!pending && submittedState && submittedState !== state()) {
          submit.disabled = false;
          intakeStatus.textContent = "";
        }
      });
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (pending || !valid() || state() === submittedState) return;
        const snapshot = state();
        const data = new FormData(form);
        const unlock = lockFields(form);
        pending = true;
        submit.disabled = true;
        form.setAttribute("aria-busy", "true");
        intakeStatus.textContent = "Sending your show for review…";
        try {
          await options.submit(data);
          form.removeAttribute("data-draft");
          submittedState = snapshot;
          intakeStatus.textContent = "Received. GRL will review the details before making any changes.";
        } catch (_) {
          intakeStatus.textContent = "Couldn’t confirm receipt. Try again or prepare a direct message instead.";
        } finally {
          pending = false;
          unlock();
          submit.disabled = Boolean(submittedState && state() === submittedState);
          form.removeAttribute("aria-busy");
        }
      });
      document.getElementById("show-message-fallback").addEventListener("click", prepare);
    } else {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        prepare();
      });
    }
    copy.addEventListener("click", async () => {
      if (!valid() || !preparedState || preparedState !== state()) {
        invalidate();
        form.querySelector('button[type="submit"]').focus();
        return;
      }
      try {
        if (!navigator.clipboard || !window.isSecureContext)
          throw new Error("Clipboard access unavailable");
        await navigator.clipboard.writeText(draft.value);
        status.textContent = "Message copied. Choose a messaging link to send it to GRL.";
      } catch (_error) {
        draft.focus();
        draft.select();
        status.textContent =
          "The message is selected. Use Copy from your browser or press Command+C or Ctrl+C.";
      }
    });
  }
  // Keep the confirmation tied to the exact answers that were sent.
  function lockFields(form) {
    const fields = Array.from(form.querySelectorAll("input:enabled, select:enabled, textarea:enabled, button[type=button]:enabled"));
    fields.forEach(field => { field.disabled = true; });
    return () => fields.forEach(field => { field.disabled = false; });
  }

  function bindInquiry() {
    const form = document.getElementById("inquiry-form");
    if (!form) return;
    const button = form.querySelector("button");
    form.addEventListener("input",()=>{form.dataset.touched = "true";});
    const status = form.querySelector("#inquiry-status");
    const sponsor = form.querySelector("#sponsor-interest");
    const project = form.querySelector("#project");
    // Keep the existing inquiry format. A switch to another service drops
    // sponsorship context without truncating any text the visitor typed.
    const sponsorContext = () => {
      if (!sponsor) return "";
      sponsor.hidden = form.elements.service.value !== "sponsorship";
      const items = sponsor.hidden ? [] : Array.from(sponsor.querySelectorAll("select"), field => field.value).filter(Boolean);
      const prefix = items.length ? items.join(" · ") + "\n" : "";
      const available = 900 - prefix.length;
      project.maxLength = available;
      project.setCustomValidity(project.value.length > available ? `Shorten your note to ${available} characters for this choice.` : "");
      return prefix;
    };
    sponsorContext();
    form.addEventListener("input", sponsorContext);
    form.addEventListener("change", sponsorContext);
    let requestId = crypto.randomUUID();
    // Reuse the key on a retry, but never associate new answers with the old receipt.
    form.addEventListener("input", () => { requestId = crypto.randomUUID(); });
    form.addEventListener("input", () => window.GRLTrack?.("inquiryStart", "inquiry"), {once:true});
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (button.disabled) return;
      const data = Object.fromEntries(new FormData(form));
      data.permission = Boolean(data.permission);
      data.details = sponsorContext() + data.details;
      if (!form.reportValidity()) return;
      const unlock = lockFields(form);
      form.setAttribute("aria-busy", "true");
      button.disabled = true;
      status.textContent = "Sending…";
      try {
        const result = await fetch(window.GRLCommerceRequestsURL, {
          method:"POST", credentials:"omit", headers:{"Content-Type":"application/json"},redirect:"error",
          body:JSON.stringify({...data,kind:"inquiry",requestId}),
          ...(typeof AbortSignal.timeout === "function" ? {signal:AbortSignal.timeout(15000)} : {})
        });
        const receipt = await result.json();
        if (!result.ok || receipt.status !== "received") {
          status.textContent = [422,429].includes(result.status) && receipt.error ? receipt.error : "We couldn’t confirm delivery. Please retry or message GRL directly.";
          button.disabled = false;
          return;
        }
        window.GRLTrack?.("inquirySent", "inquiry");
        form.removeAttribute("data-draft");
        form.reset();
        form.replaceChildren(status);
        status.innerHTML = '<h2>Inquiry received</h2><p>GRL has your message and email address.</p><a href="#partners">Back to partnerships</a>';
        if (status.isConnected) status.focus();
      } catch {
        status.textContent = "We couldn’t confirm delivery. Your answers are still here. Please retry or message GRL directly.";
        button.disabled = false;
      } finally {
        unlock();
        form.removeAttribute("aria-busy");
      }
    });
  }
  function bindShowSubmission(showId) {
    if (!document.getElementById("show-submit-form")) return;
    const endpoint = showSubmissionURL();
    const form = document.getElementById("show-submit-form");
    const place = form.elements.venue;
    // Keep the reference in the private submission note, separate from public show data.
    const changeTag = type => "Show change requested. [" + (type === "cancel" ? "cancel" : "edit") + " " + showId + "] ";
    let correcting = false;
    const notice = form.previousElementSibling;
    if (showId) {
      form.hidden = true;
      notice.textContent = "Finding this show…";
      window.GRLGuide.ready.then(() => {
        if (!form.isConnected) return;
        const show = window.GRLGuide.getShows().find(entry => entry.id === showId);
        const venue = show && window.GRLGuide.getVenues().find(entry => entry.id === show.venueId);
        const link = document.createElement("a");
        if (!venue || show.date < today || /cancel+ed/i.test(show.status || "")) {
          notice.textContent = "This listing is no longer open for changes. ";
          link.href = "#guide";
          link.textContent = "Return to the guide";
          notice.append(link);
          return;
        }
        correcting = true;
        for (const [key, value] of Object.entries({artist:show.artist || show.title, venue:venue.name, date:show.date, time:show.time, endTime:show.endTime})) {
          form.elements[key].value = value || "";
          form.elements[key].readOnly = true;
        }
        const notes = form.elements.notes;
        notes.required = true;
        notes.maxLength = 800 - changeTag("cancel").length;
        const kind = document.createElement("select");
        kind.name = "requestType";
        kind.id = "show-request-type";
        kind.append(new Option("Time or other details", "edit"), new Option("Show cancelled", "cancel"));
        const label = document.createElement("label");
        label.htmlFor = kind.id;
        label.textContent = "What changed?";
        const describe = () => {
          notes.labels[0].textContent = kind.value === "cancel" ? "How can GRL verify the cancellation?" : "Corrected details";
          notes.placeholder = kind.value === "cancel" ? "Who confirmed it? Add an official link below if available." : "Enter the new time, lineup, or other correction.";
        };
        kind.addEventListener("change", describe);
        describe();
        form.classList.add("report-change");
        form.prepend(label, kind, form.querySelector('[for="show-notes"]'), notes);
        const when = displayDate(show.date, {weekday:"short", month:"short", day:"numeric"}) + " · " + eventTime(show.time) + " Central";
        link.href = "#show/" + encodeURIComponent(showId);
        link.textContent = show.title || show.artist;
        notice.replaceChildren(link, document.createElement("br"), venue.name, document.createElement("br"), when);
        possibleMatch.replaceChildren();
        form.hidden = false;
      });
    }
    const choices = document.createElement("datalist");
    choices.id = "show-venue-list";
    form.appendChild(choices);
    place.setAttribute("list", choices.id);
    place.placeholder = "Select or type a venue";
    const dateFormat = new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"});
    const today = dateFormat.format(new Date());
    form.elements.date.min = today;
    form.elements.date.max = dateFormat.format(new Date(Date.parse(today+"T12:00:00Z")+366*86400000));
    const possibleMatch = document.createElement("div");
    possibleMatch.className = "grl-submission-match";
    possibleMatch.setAttribute("role","status");
    form.querySelector(".composer-fields").after(possibleMatch);
    const normalize = s => String(s || "").trim().toLowerCase().replace(/[^a-z0-9]/g,"");
    function checkShow() {
      if (correcting) return;
      const data = Object.fromEntries(new FormData(form));
      const venue = window.GRLGuide.getVenues().find(v => normalize(v.name)===normalize(data.venue));
      const match = venue && data.date && window.GRLGuide.getShows().find(show =>
        show.venueId === venue.id && show.date === data.date &&
        ((data.time && show.time === data.time) || (data.artist && normalize(show.artist || show.title) === normalize(data.artist))));
      possibleMatch.replaceChildren();
      if (!match) return;
      const link = document.createElement("a");
      link.href="#show/"+encodeURIComponent(match.id);
      link.textContent=match.title || match.artist;
      link.target="_blank";
      link.rel="noopener";
      const correction = document.createElement("a");
      correction.href = "#submit/" + encodeURIComponent(match.id);
      correction.textContent = "Report a change or cancellation";
      possibleMatch.append("Already listed on this date — ",link,". ",correction);
    }
    function populateVenues() {
      if (!form.isConnected) return;
      choices.replaceChildren(...window.GRLGuide.getVenues().map(v=>new Option(v.name,v.name)));
      checkShow();
    }
    populateVenues();
    window.GRLGuide.ready?.then(populateVenues);
    form.addEventListener("change",checkShow);
    const value = (data, key) => String(data.get(key) || "").trim();
    const eventTime = (raw) => {
      const [hours, minutes] = raw.split(":").map(Number);
      return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" })
        .format(new Date(2000, 0, 1, hours, minutes));
    };
    bindComposer(
      "show-submit-form",
      "show-draft",
      "show-status",
      "copy-show",
      (data) => {
        const source = value(data, "source"),
          notes = value(data, "notes"),
          endTime = value(data, "endTime"),
          date = displayDate(value(data, "date"), {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          });
        return [
          "Hi Grapevine Rocks Live,",
          "",
          correcting ? (value(data, "requestType") === "cancel" ? "I’d like to report a cancellation." : "I’d like to report a change to this show.") : "I’d like to submit this show for the music guide.",
          "Artist or event: " + value(data, "artist"),
          "Venue: " + value(data, "venue"),
          "Date: " + date,
          "Start time: " + eventTime(value(data, "time")) + " Central",
          ...(endTime ? ["End time: " + eventTime(endTime) + " Central"] : []),
          ...(source ? ["Official link: " + source] : []),
          ...(notes ? ["Details: " + notes] : []),
          "",
          "Thanks for reviewing it.",
        ].join("\n");
      },
      {
        validate: form => {
          const input = form.elements.source;
          const text = input.value.trim();
          let valid = !text;
          if (text) {
            try { const url=new URL(text); valid = url.protocol === "https:" && !url.username && !url.password; } catch (_) {}
          }
          input.setCustomValidity(valid ? "" : "Use a full link beginning with https://.");
        },
        submit: endpoint ? async data => {
          const response = await fetch(endpoint, {
            method: "POST",
            credentials: "omit",
            redirect: "error",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              venueName: value(data, "venue"),
              artist: value(data, "artist"),
              date: value(data, "date"),
              time: value(data, "time"),
              endTime: value(data, "endTime"),
              sourceURL: value(data, "source"),
              notes: (correcting ? changeTag(value(data, "requestType")) : "") + value(data, "notes"),
            }),
            ...(typeof AbortSignal.timeout === "function" ? { signal: AbortSignal.timeout(12000) } : {}),
          });
          if (response.status !== 201 || !(await response.json())?.id)
            throw new Error("The submission could not be confirmed.");
        } : null,
      },
    );
  }
  function updates() {
    const calendarLinks = window.GRLGuide.calendarLinks();
    return (
      header(
        "Stay close to the music",
        "Follow the guide",
        "Get the weekday and weekend guides by email, add shows to your calendar, or follow GRL on social.",
        "org",
      ) +
      '<div class="wrap email-slot">' + window.GRLEmail.form("updates") + '</div>'+
      '<div class="wrap compact updates-grid"><section class="story calendar-card"><span class="meta">Public music calendar</span><h2>Keep the listings in your calendar app</h2><p>Subscribe for newly published shows, time changes and cancellations.</p><div class="calendar-actions">' +
      externalButton(
        "Subscribe in your calendar app",
        calendarLinks.subscribe,
        "ink",
      ) +
      (calendarLinks.download ? '<a class="btn light" href="' + esc(calendarLinks.download) +
        '" download data-grl-calendar-download>Download full calendar including past shows</a>' : '') + '</div><p class="meta">Show details can change. Open each listing’s source and check with the venue before heading out.</p></section><section class="story follow-card"><span class="meta">On social</span><h2>Follow Grapevine Rocks Live</h2><p>Instagram and Facebook carry the music guides, venue coverage and new GRL stories. Find GRL on every channel below.</p><p class="inline-links">' +
      profileLinks() +
      '</p><p><a class="grl-music-guide-button" href="#guide">Browse the published music guide</a></p></section></div>'
    );
  }
  function about() {
    return (
      header(
        "Grapevine, Texas",
        "About Grapevine Rocks Live",
        "Local entertainment, original shows and marketing in Grapevine, Texas.",
      ) +
      '<div class="wrap compact about-copy"><section class="founder"><img src="assets/dispatch/DcsJi0btzxQ.jpg" alt="Jaime Paxton" loading="lazy"><h2 class="box-title">Meet Jaime</h2><p>After more than 20 years in television production and creative development, Jaime Paxton founded Grapevine Rocks Live. Her crew takes cameras from the stage to the bar and out onto Main Street. <a href="https://www.instagram.com/reel/DcsJi0btzxQ/" rel="external noopener">Watch Jaime introduce GRL</a>.</p><a href="#crew">Meet the GRL Crew →</a></section><section><h2 class="box-title">Find a show</h2><p>Browse the <a href="#guide">music guide</a> by date, artist, or venue, then open a listing for its published source. Times and lineups can change, so check with the venue before heading out.</p><a href="#updates">Get the guide by email →</a></section><section><h2 class="box-title">Corrections and submissions</h2><p>If a listing needs a correction, message GRL on <a href="https://ig.me/m/grapevinerockslive" rel="external noopener">Instagram</a> or <a href="https://m.me/GrapevineRocksLive" rel="external noopener">Facebook</a>. Musicians and venues can also <a href="#submit">submit a show</a> for the guide.</p></section><section><h2 class="box-title">About GRL</h2><p>Grapevine Rocks Live is a local entertainment media and marketing company. We publish the Live Music Guide, produce original shows and <a href="#partners">work with local businesses</a> across Grapevine.</p><p>' +
      external(
        "Grapevine Chamber listing",
        "https://business.grapevinechamber.org/list/member/grapevine-rocks-live-15383",
      ) +
      "</p></section>" +
      (social.profiles.length
        ? '<section><h2 class="box-title">GRL on social</h2><p>' +
          profileLinks() +
          "</p></section>"
        : "") +
      '<section><h2 class="box-title">Follow the guide</h2><p><a href="#updates">Add the music calendar</a>, follow GRL on social or <a href="#partners">tell GRL about a venue, business or project</a>.</p></section></div>'
    );
  }
  function missing() {
    return (
      header(
        "Navigation",
        "Page not found",
        "Try the music guide or browse the GRL TV lineup.",
      ) +
      '<div class="wrap compact">' +
      button("Open the guide", "#guide") +
      "</div>"
    );
  }
  const routes = {
    home,
    crew,
    events,
    archive: () => window.GRLArchive.render(tvBadge),
    tv: television,
    social: socialPage,
    series: seriesView,
    local,
    business,
    partners,
    inquiry,
    submit: submitShow,
    "submit-band": bandSubmission,
    updates,
    about,
  };
  function syncSavedCount() {
    const { shows, venues, artists } = window.GRLGuide.favorites();
    const total = shows.length + venues.length + artists.length;
    document.querySelectorAll(".saved-total").forEach(counter => {
      counter.textContent = " " + total;
      counter.hidden = !total;
    });
  }
  syncSavedCount();
  window.addEventListener("grl:favorites-change", syncSavedCount);
  window.addEventListener("storage", syncSavedCount);
  const footerToggle = document.querySelector(".foot-more");
  if (footerToggle) {
    footerToggle.hidden = false;
    footerToggle.addEventListener("click", () => {
      const expand = footerToggle.getAttribute("aria-expanded") !== "true";
      footerToggle.setAttribute("aria-expanded", String(expand));
      footerToggle.textContent = expand ? "Fewer links −" : "More links +";
    });
  }
  document.querySelector(".return-top").addEventListener("click", () => {
    document.querySelector(".mast .brand").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  function closeMenu() {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }
  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      closeMenu();
      menu.focus();
    }
  });
  function dismissMenu(event) {
    if (nav.classList.contains("open") && !nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
  }
  document.addEventListener("pointerdown", dismissMenu);
  document.addEventListener("focusin", dismissMenu);
  document.querySelector(".skip").addEventListener("click", (e) => {
    e.preventDefault();
    main.focus();
    main.scrollIntoView();
  });
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) closeMenu();
  });
  // Keep the visitor's place on the originating history entry. Show URLs stay shareable.
  const returnNames = new Map([
    ["home", "home"], ["guide", "the music guide"], ["guide/now", "live shows"],
    ["guide/tonight", "tonight’s lineup"], ["guide/tomorrow", "tomorrow’s lineup"],
    ["guide/all", "all dates"], ["guide/weekend", "the weekend guide"], ["shows-archive", "past shows"],
    ["artists", "artists"], ["venues", "venues"], ["map", "the venue map"],
    ["tv", "GRL TV"], ["local", "local businesses"], ["crew", "the crew"],
    ["partners", "partnerships"], ["show", "show details"],
    ["artist", "artist profile"], ["venue", "venue schedule"], ["saved", "saved music"],
  ]);
  const detailLinks = 'a[href^="#show/"], a[href^="#artist/"], a[href^="#venue/"], a[href^="#business/"], a[href^="#series/"]';
  // Keep an expanded lineup only when returning to the same night.
  function expandedLineupDate() {
    const lineup = main.querySelector(".grl-tonight");
    if (lineup?.querySelector('[data-grl-tonight-toggle][aria-expanded="true"]')) {
      return lineup.querySelector(".grl-tonight-date time")?.dateTime;
    }
  }
  function restoreLineup(date) {
    if (!date) return;
    const lineup = main.querySelector(".grl-tonight");
    if (lineup?.querySelector(".grl-tonight-date time")?.dateTime === date) {
      window.GRLGuide.setTonightExpanded(lineup.querySelector("[data-grl-tonight-toggle]"), true);
    }
  }

  let openingShow = null;
  main.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey) return;
    const link = event.target.closest("a");
    if (!link || link.target || link.hasAttribute("download")) return;
    if (link.matches("[data-return-to-list]") && history.state?.grlOrigin && history.length > 1) {
      event.preventDefault();
      history.back();
      return;
    }
    if (!link.matches(detailLinks) || link.hash === location.hash) return;
    const path = location.hash.slice(1) || "home";
    const name = link.closest(".grl-tonight") ? "tonight’s lineup" :
      series.find(item=>path==="series/"+item.id)?.name || returnNames.get(path) || returnNames.get(path.split("/")[0]);
    if (!name) return;
    const listing = {
      from: location.hash, to: link.hash,
      linkClass: link.className, offset: link.getBoundingClientRect().top,
      expandedEventIds: window.GRLGuide.openShows(main),
      lineupDate: expandedLineupDate(),
      filterExpanded: main.querySelector("#grl-filter-toggle:not([hidden])")?.getAttribute("aria-expanded") === "true",
    };
    const filters = main.querySelector("#grl-guide-filters");
    if (filters) listing.filters = {
      query: main.querySelector("#grl-filter-query").value,
      date: filters.querySelector("#grl-filter-date").value,
      venue: filters.querySelector("#grl-filter-venue").value,
    };
    history.replaceState({ ...history.state, grlListing: listing }, "");
    openingShow = { from: listing.from, to: listing.to, name };
  });

  function restoreListingPosition(listing) {
    const links = Array.from(main.querySelectorAll(detailLinks))
      .filter(link => link.hash === listing.to && link.getClientRects().length);
    const link = links.find(a => a.className === listing.linkClass) || links[0];
    if (!link) return;
    const rect = link.getBoundingClientRect();
    const offset = Math.max(12, Math.min(listing.offset, innerHeight - rect.height - 12));
    window.scrollBy(0, rect.top - offset);
    link.focus({ preventScroll: true });
  }

  // Keep at most one unsent form per type during in-tab navigation. No storage or URL fields.
  const drafts = new Map();
  const formRoutes = new Set(["inquiry", "submit", "submit-band"]);
  let mountedForm = "";
  main.addEventListener("input", event => {
    if (mountedForm && event.target.form) event.target.form.dataset.draft = "true";
  });
  function render(options = {}) {
    closeMenu();
    if (mountedForm && main.querySelector("form[data-draft], form[aria-busy=true]")) {
      const fragment = document.createDocumentFragment();
      fragment.append(...main.childNodes);
      drafts.set(mountedForm.split("/")[0], { key: mountedForm, fragment });
    }
    mountedForm = "";
    let [route, id = ""] = location.hash.slice(1).split("/");
    route = route || "home";
    const legacyRoutes = { newsletter: "updates", desk: "guide" },
      legacyRoute = Object.hasOwn(legacyRoutes, route)
        ? legacyRoutes[route]
        : "";
    if (legacyRoute) {
      route = legacyRoute;
      id = "";
      history.replaceState(
        null,
        "",
        location.pathname + location.search + "#" + legacyRoute,
      );
    }
    if (route === "artist" || route === "submit-band") {
      try { if (decodeURIComponent(id).length > 140) id = ""; } catch (_) { id = ""; }
    } else if (!/^[\w-]+$/.test(id) && id) id = "";
    const families = {
        show: "guide",
        artist: "artists",
        "submit-band": "guide",
        "shows-archive": "guide",
        venue: "venues",
        series: "tv",
        archive: "tv",
        business: "local",
        inquiry: "partners",
      },
      family = Object.hasOwn(families, route) ? families[route] : route;
    document.querySelectorAll(".mast nav a").forEach((a) => {
      if (a.hash === "#" + family) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (!window.GRLGuide.handles(route)) {
      const openRows = route === "home" && options.preserveFocus ? window.GRLGuide.openShows(main) : [];
      const lineupDate = options.listing?.lineupDate || (options.preserveFocus && expandedLineupDate());
      if (formRoutes.has(route)) mountedForm = route + "/" + id + (route === "inquiry" ? "/" + sponsorshipSeries() : "");
      const draft = drafts.get(route);
      if (draft && draft.key === mountedForm && draft.fragment.querySelector("form[data-draft], form[aria-busy=true]")) {
        main.replaceChildren(draft.fragment);
        drafts.delete(route);
      } else {
        main.innerHTML = Object.hasOwn(routes, route) ? routes[route](id) : missing();
        if (route === "home") restoreLineup(lineupDate);
        window.GRLGuide.restoreOpenShows(options.listing?.expandedEventIds || openRows);
        bindInquiry();
        bindShowSubmission(id);
        bindBandSubmission();
        bindReaders();
        if (main.querySelector(".tv-garys-rock-run")) refreshGary();
        refreshCredits();
        window.GRLArchive.bind(id);
      }
    } else {
      window.GRLGuide.render(route, id, { focus: !options.preserveFocus, listing: options.listing });
    }
    const origin = history.state?.grlOrigin;
    const back = ["show", "artist", "venue", "business", "series"].includes(route) &&
      main.querySelector(".grl-page > .grl-back-link, .compact a.trail, .tv-trail a.trail");
    if (back && origin?.to === location.hash && (!origin.from || origin.from.startsWith("#"))) {
      back.href = origin.from || "#home";
      back.textContent = "Back to " + origin.name;
      back.dataset.returnToList = "";
      const other=back.closest(".tv-trail")?.querySelector('a[href="#crew"]:not(.trail)');
      if(other && other.hash===back.hash){
        other.href="#tv";other.textContent="All GRL TV →";
      }
    }
    window.GRLShop?.connect();
    syncFeed();
    const heading = main.querySelector("h1"),
      title = (heading?.innerText || heading?.textContent || "Music guide")
        .replace(/\s+/g, " ")
        .trim();
    document.title =
      route === "home"
        ? "Grapevine Rocks Live | Music Guide"
        : title + " | Grapevine Rocks Live";
    document.getElementById("site-announcer").textContent =
      route === "home" ? "Grapevine Rocks Live home" : title;
    if (!options.preserveScroll) window.scrollTo(0, 0);
    scheduleGuideClock();
    catalogNote.hidden = !stale || !scheduleRoute();
    guideClockKey = homeClockSignature(window.GRLGuide.homeSchedule());
  }
  // Align all schedule views to the next minute even if the page opened mid-minute.
  function scheduleGuideClock() {
    window.clearTimeout(guideClockTimer);
    if (document.hidden || !scheduleRoute()) return;
    guideClockTimer = window.setTimeout(() => {
      scheduleGuideClock();
      updateOpenGuide();
    }, 60020 - Date.now() % 60000);
  }
  function refreshHomeClock() {
    const route = location.hash.slice(1);
    if (document.hidden || (route && route !== "home")) return;
    const panel=main.querySelector(".home-guide");
    if(!panel)return;
    const schedule=window.GRLGuide.homeSchedule(),key=homeClockSignature(schedule);
    if(key===homeClockKey)return;
    const lead=main.querySelector(".ed-lead");
    // A focused schedule control should not hold yesterday's photo in place.
    if(lead.dataset.day!==schedule.local.date) lead.outerHTML=leadPhoto(schedule);
    if(panel.contains(document.activeElement))return;
    const expanded=window.GRLGuide.openShows(panel);
    panel.innerHTML=frontRows();
    main.querySelector(".ed-bill header").innerHTML=frontHeader(schedule);
    window.GRLGuide.restoreOpenShows(expanded);
    homeClockKey=key;
  }
  // A tab left open through a cancellation, a set ending, or midnight must catch up.
  const catalogNote = document.createElement("div");
  catalogNote.className = "grl-catalog-note";
  catalogNote.hidden = true;
  catalogNote.setAttribute("role", "status");
  const noteCopy = document.createElement("span");
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "Retry";
  catalogNote.append(noteCopy, retry);
  main.before(catalogNote);
  let stale = false, guideClockKey = "";
  const scheduleRoute = () => Boolean(main.querySelector("[data-rooms],[data-crew-posts],[data-crew-recent]")) || /^(?:home|guide|venues?|artists?|saved|show|shows-archive|map|updates)$/.test(location.hash.slice(1).split("/")[0] || "home");
  function showCatalogStatus(result) {
    stale = Boolean(result.stale);
    noteCopy.textContent = result.source === "embedded" ? "The latest guide is unavailable. Check with the venue before heading out." : "Showing the last available schedule. Recent changes may be missing.";
    catalogNote.hidden = !stale || !scheduleRoute();
  }
  async function updateOpenGuide(force = false) {
    if (document.hidden || !scheduleRoute()) return;
    window.GRLGuide.refreshTimeStates();
    refreshHomeClock();
    const route = location.hash.slice(1).split("/")[0];
    if (route === "map") window.GRLCityMap.refreshSchedule();
    if (["guide","saved","show","venue","venues","artist","artists","shows-archive","updates"].includes(route)) {
      const key = homeClockSignature(window.GRLGuide.homeSchedule());
      if (guideClockKey && guideClockKey !== key) refreshPublicGuide();
      guideClockKey = key;
    }
    if (route==="series"||route==="crew") { updateCrewRooms(); refreshCredits(); refreshGary(); }
    await window.GRLGuide.refresh(force);
  }
  retry.addEventListener("click", async () => {
    retry.disabled = true;
    try { await updateOpenGuide(true); } finally { retry.disabled = false; }
  });
  window.addEventListener("grl:catalog-status", event => showCatalogStatus(event.detail));
  window.GRLGuide.ready.then(showCatalogStatus);
  document.addEventListener("visibilitychange", () => { scheduleGuideClock(); if (!document.hidden) updateOpenGuide(true); });
  window.addEventListener("online", () => updateOpenGuide(true));
  window.addEventListener("hashchange", event => {
    const previous = new URL(event.oldURL).hash;
    if (openingShow?.to === location.hash && openingShow.from === previous) {
      history.replaceState({ ...history.state, grlOrigin: openingShow }, "");
    }
    openingShow = null;
    const saved = history.state?.grlListing;
    const listing = saved?.to === previous && saved.from === location.hash ? saved : null;
    render({ listing });
    main.focus({ preventScroll: true });
    if (listing) restoreListingPosition(listing);
    updateOpenGuide();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) { scheduleGuideClock(); updateOpenGuide(true); }
  });
  function refreshPublicGuide(event) {
    const hash = location.hash;
    const route = hash.slice(1).split("/")[0];
    if ((route==="series"||route==="crew") && main.querySelector(".post-reader[open], [data-crew-posts] details[open]")) {
      syncSeriesLinks();updateCrewRooms();return;
    }
    if (route === "series" && !["band-of-the-month","late-night-lauren","real-bartenders"].includes(hash.split("/")[1])) {
      if (event?.type === "grl:catalog-ready") syncSeriesLinks();
      return;
    }
    if (route === "archive") return;
    if (event?.type === "grl:catalog-ready" && !scheduleRoute() && !["tv","series","partners","crew","local"].includes(route)) return;
    // Keep navigation focus and form drafts intact when the music catalog refreshes.
    if (["inquiry", "submit-band", "submit"].includes(route)) return;
    const email = main.querySelector(".grl-email");
    const keepEmail = email && (email.contains(document.activeElement) || email.querySelector(".grl-email-success,.grl-email-removed,input:checked") ||
      Array.from(email.querySelectorAll("input[type=email]")).some(el => el.value));
    const active = document.activeElement;
    const control =
      active &&
      main.contains(active) &&
      active.closest(
        'a, button, input, select, textarea, [contenteditable="true"]',
      );
    const refresh = () => {
      if (hash !== location.hash) return;
      const restoreId =
        active && main.contains(active) && active.id ? active.id : "";
      render({ preserveFocus: true, preserveScroll: true });
      if (keepEmail && email) main.querySelector(".grl-email")?.replaceWith(email);
      if (restoreId) document.getElementById(restoreId)?.focus({ preventScroll: true });
      document.getElementById("site-announcer").textContent =
        "Music guide updated";
    };
    if (control && !control.matches(".grl-details-toggle")) control.addEventListener("blur", () => {
      window.setTimeout(() => { if (control.isConnected && hash === location.hash) refreshPublicGuide(event); }, 0);
    }, { once: true });
    else refresh();
  }
  window.GRLManagedPhoto = (kind, record) => {
    const photos = window.GRLStorefront?.photos;
    if (!photos || !record) return null;
    const key = kind === "venues" ? record.id : String(record.artist || record.title || "").toLowerCase().normalize("NFKD").replace(/\p{M}/gu,"").replace(/&/g,"and").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    const photo = photos[key];
    return photo?.url?.startsWith("https://") ? {src:photo.url, alt:photo.alt, credit:photo.credit} : null;
  };
  window.addEventListener("grl:storefront-ready", () => {
    const route = location.hash.slice(1).split("/")[0];
    if (route === "partners" || route === "inquiry") {
      if (!main.contains(document.activeElement) && !main.querySelector("[data-touched]")) render({preserveFocus:true,preserveScroll:true});
    } else if (Object.keys(window.GRLStorefront?.photos || {}).length) refreshPublicGuide();
  });
  window.addEventListener("grl:catalog-ready", refreshPublicGuide);
  window.addEventListener("grl:monetization-ready", refreshPublicGuide);
  render();
  document.documentElement.classList.add("site-ready");
})();
