(() => {
  "use strict";
  if (
    !window.GRLGuide ||
    !window.GRLArchive ||
    !window.GRLSocial ||
    !Array.isArray(window.GRLPostIndex)
  )
    return;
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
    "party-like-kelly":"Kelly takes the mic to Main Street for street interviews, special events, and the occasional public service announcement.",
    "real-bartenders":"Meet the people behind the bar, one shift at a time.",
    "band-of-the-month":"Who should we put in the spotlight next? Send us a band profile and a song to start with.",
    "late-night-lauren":"Lauren Jackson checks in from the dance floor and the last stops of the night.",
    "garys-rock-run":"Follow Gary from stage to stage with his camera.",
    "melissa-on-main":"Catch the bands, the crowd, and the Main Street moments Melissa brings home."
  };
  const shot=(code,alt="",eager=false,grade="soft")=>`<img src="assets/dispatch/${code}.jpg" alt="${esc(alt)}" data-photo-grade="${esc(grade)}" ${eager?'fetchpriority="high"':'loading="lazy"'}>`;
  function cardsFor(ids, placement = "home") {
    return `<div class="channels ${ids.length === 2 ? "duo" : "four"}">${ids.map(id=>channel(id,placement)).join("")}</div>`;
  }
  function pitch(service, label, showId) {
    const program = service === "sponsorship" && programming.includes(showId) ? "/" + showId : "";
    return availableTracks().some(([id]) => id === service)
      ? `<a href="#inquiry/${service}${program}">${label} →</a>` : "";
  }
  const channel=(id, placement="home")=>{
    const count=placement==="tv"?window.GRLArchive.count(id):0;
    const s=series.find(show=>show.id===id);
    let art=s.art?seriesImage(s,placement):id==="party-like-kelly"?shot("DeXfdHstnIH","Kelly Wheeler at the lake"):id==="late-night-lauren"?shot("DeV2YqUtEEp","Late Night Lauren on GRL"):'<span class="electric-type">BAND<br>OF THE<br>MONTH<span>★</span></span>';
    const first = orderedGroups(social.programs?.[id]?.groups)[0]?.picks[0];
    const latest = first && (first.title || first.artist || tvCurated.get(first.code)?.title);
    const feature = latest && flagships.includes(id) ? `<span class="series-feature">Watch · ${esc(latest)}</span>` : "";
    return `<a class="channel ${id}" href="#series/${id}"><div class="screen">${art}</div><div class="channel-info"><h3>${s.name}</h3><p>${lineup[id]}</p>${feature}<b>${id==="band-of-the-month"?"Suggest a band":count?`Explore ${count} posts`:"See coverage"} <span aria-hidden="true">→</span></b></div></a>`;
  };
  // Link series artwork to the collection and the dated episode to its original.
  function featuredSeries(id) {
    const program = social.programs?.[id];
    const groups = orderedGroups(program?.groups);
    const episode = groups[0]?.picks[0];
    const reels = groups.flatMap(group => group.picks)
      .filter(item => item.title && item.image && tvPosts.get(item.code)?.[2] === "Video")
      .sort((a,b) => tvPosts.get(b.code)[1].localeCompare(tvPosts.get(a.code)[1]));
    const [pick, more] = reels;
    if (!pick) return channel(id, "tv");
    const [, date] = tvPosts.get(pick.code);
    const name = program.title.join(" ");
    const moreLink = more?.title && tvPosts.get(more.code)?.[2] === "Video"
      ? `<a class="tv-spotlight-more" href="https://www.instagram.com/reel/${esc(more.code)}/" target="_blank" rel="noopener noreferrer">Also watch ${esc(more.title)} ↗</a>` : "";
    // A more recent clip from the host is distinct from a full episode.
    const episodeLink = episode && episode !== pick && episode !== more &&
      episode.title && tvPosts.get(episode.code)?.[2] === "Video"
      ? `<a class="tv-spotlight-more" href="https://www.instagram.com/reel/${esc(episode.code)}/" target="_blank" rel="noopener noreferrer">Latest episode · ${esc(episode.title)} ↗</a>` : "";
    const posted = displayDate(date, {month:"short", day:"numeric", year:"numeric"});
    return `<article class="tv-spotlight" data-post="${esc(pick.code)}">
      <div class="tv-spotlight-art"><img src="assets/${esc(pick.image)}" alt="" width="640" height="1136" loading="lazy"></div>
      <div class="tv-spotlight-copy">
        <a class="tv-spotlight-name" href="#series/${id}">${esc(name)} →</a>
        <h3>${esc(pick.title)}</h3>
        <p>${esc(pick.note)}</p>
        <time datetime="${date}">Posted ${posted}</time>
        <a class="tv-spotlight-watch" href="https://www.instagram.com/reel/${esc(pick.code)}/" target="_blank" rel="noopener noreferrer"
          aria-label="Watch ${esc(pick.title)} on Instagram in a new tab">Watch reel ↗</a>
        ${episodeLink}${moreLink}
      </div>
    </article>`;
  }
  const featuredShows = () => `<div class="tv-spotlights">${flagships.map(featuredSeries).join("")}</div>`;
  const scheduleTitle = schedule => schedule.tonight.length || schedule.next.length ? "Next shows" : "Plan a night out";

  function home() {
    const schedule=window.GRLGuide.homeSchedule();
    homeClockKey=homeClockSignature(schedule);
    return `<div class="home-opening night-opening">
      ${window.GRLGuide.tonightView(schedule)}
      <section class="handbill" aria-labelledby="cover-title">
        <div class="wrap handbill-inner">
          <div class="handbill-copy">
            <h1 id="cover-title"><span>Grapevine</span> <span>Rocks <span class="brand-live">Live</span><span class="cover-star" aria-hidden="true">★</span></span></h1>
            <p>Your ultimate guide for live music in Grapevine, Texas</p>
            <div class="handbill-links"><a href="#guide">Live Music Guide →</a><a href="#tv">Watch GRL TV</a></div>
          </div>
          <div class="spread">
            <a href="https://www.instagram.com/reel/DgA-wErNvYo/" target="_blank" rel="noreferrer" aria-label="Watch The Alternatives at Tolbert’s on Instagram (opens in a new tab)">
              <div class="spread-frame"><img src="assets/dispatch/the-alternatives-tolberts-33s21-restored-v1.webp"
                   srcset="assets/dispatch/the-alternatives-tolberts-33s21-restored-v1-240.webp 240w,
                           assets/dispatch/the-alternatives-tolberts-33s21-restored-v1-480.webp 480w,
                           assets/dispatch/the-alternatives-tolberts-33s21-restored-v1-680.webp 680w,
                           assets/dispatch/the-alternatives-tolberts-33s21-restored-v1.webp 941w"
                   sizes="(max-width: 49rem) min(43vw, 14rem), min(23vw, 340px)"
                   width="941" height="1672" fetchpriority="high" alt="The Alternatives’ guitarists lean into a riff in front of the drum kit at Tolbert’s"></div>
              <span><b>The Alternatives</b><i data-social-slot aria-hidden="true"></i>Tolbert’s ↗</span>
            </a>
            <div class="singer-card">
              <a class="spread-frame" href="#artist/Cherry%20Bomb" aria-label="Cherry Bomb artist profile">
                <img src="assets/dispatch/cherry-bomb-lime-portrait-v1.webp"
                     srcset="assets/dispatch/cherry-bomb-lime-portrait-v1-600.webp 600w, assets/dispatch/cherry-bomb-lime-portrait-v1.webp 1122w"
                     sizes="(max-width: 49rem) min(57vw, 19rem), min(31vw, 454px)"
                     width="1122" height="1402" fetchpriority="high"
                     alt="Jennifer Bangs of Cherry Bomb smiles and raises a glass">
              </a>
              <a class="singer-reel" href="https://www.instagram.com/reel/Dc5eMZAljoj/" target="_blank" rel="noreferrer" aria-label="Watch GRL’s Cherry Bomb reel from Tolbert’s on Instagram (opens in a new tab)">
                <b>Cherry Bomb</b><i data-social-slot aria-hidden="true"></i>Tolbert’s reel ↗
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
    <section class="band setlist"><div class="wrap"><div class="scene-line"><h2 id="home-schedule-title">${scheduleTitle(schedule)}</h2><a href="#guide">Full guide →</a></div><div class="home-guide">${window.GRLGuide.homeRows(schedule)}</div>
      <nav class="show-tools" aria-label="Explore the schedule"><a href="#venues">Venue schedules</a><a href="#map">Venue map</a><a href="#shows-archive">Past shows</a><a href="#submit">Submit a show</a></nav></div>
    </section>
    <section class="transmission"><div class="wrap"><div class="scene-line"><h2>GRL TV</h2><a href="#tv">All series →</a></div>
      ${featuredShows()}
      ${cardsFor([...liveCoverage, ...originals])}
      <nav class="show-tools" aria-label="Explore GRL TV">${pitch("sponsorship","Sponsor GRL TV")}<a href="#crew">Meet the GRL Crew</a><a href="photos/">GRL in photos</a><a href="#archive">Post archive</a></nav></div></section>
    <div class="wrap email-slot">${window.GRLEmail.form("home")}</div>
    ${window.GRLScene.partnerStrip()}
    <section class="night-out"><div class="wrap"><a href="#local">Around town ↗</a><a href="shop/">GRL merch ↗</a><a href="#partners">Work with GRL ↗</a></div></section>`;
  }
  function television(){
    return `<div class="transmission tv-page"><div class="wrap">
      <div class="tv-headline"><h1>${tvBadge}</h1><p>Pull up a stool with The Real Bartenders of Grapevine or join Lauren Jackson on the dance floor.</p><a href="#crew">Meet the GRL Crew →</a></div>
      <div class="jump-links"><button type="button" data-jump="tv-originals">GRL Originals ↓</button><button type="button" data-jump="tv-live">Live From Grapevine ↓</button><a href="#archive">Post archive →</a>${pitch("sponsorship","Sponsor an episode or series")}</div>
      <section><h2 id="tv-originals" tabindex="-1">GRL Originals</h2>${featuredShows()}</section>
      <section><h2 id="tv-live" tabindex="-1">Live From Grapevine</h2>${cardsFor(liveCoverage,"tv")}</section>
      <section><h2>More GRL Originals</h2>${cardsFor(originals,"tv")}</section>
      <nav class="show-tools" aria-label="More from GRL"><a href="#archive">Search the archive</a><a href="#series/live-music-guide">Guide editions</a><a href="photos/">GRL in photos</a></nav>
    </div></div>`;
  }
  main.addEventListener("click", event => {
    const target = event.target.closest("[data-jump]")?.dataset.jump;
    if (!target) return;
    const heading = document.getElementById(target);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  });

  function crew(){
    const people=[
      ["Jaime Paxton","Founder","Jaime brings more than 20 years in television production and creative development to GRL. She puts the guide together and tells the stories behind Grapevine’s stages.",shot("DcsJi0btzxQ","Jaime Paxton"),"https://www.instagram.com/reel/DcsJi0btzxQ/","Meet Jaime"],
      ["Kelly Wheeler","Party Like Kelly","From a lakeside concert to a Halloween dispatch, Kelly takes the mic wherever Grapevine is celebrating.",shot("DeXfdHstnIH","Kelly Wheeler reporting from the lake"),"#series/party-like-kelly","Party Like Kelly"],
      ["Lauren Jackson","Late Night Lauren","Lauren’s first stops with GRL included Willhoite’s and Chill. Her beat starts when the lights go down.",shot("DeV2YqUtEEp","Lauren Jackson’s introduction on GRL"),"#series/late-night-lauren","Late Night Lauren"],
      ["Gary","Gary’s Rock Run","You may know Gary from the door at Tolbert’s. You’ve probably seen a show through his lens, too.",seriesImage(series.find(s=>s.id==="garys-rock-run"),"crew"),"#series/garys-rock-run","Gary’s Rock Run"],
      ["Melissa","Melissa on Main","Melissa takes us into the crowd, from Mission 5 at Willhoite’s to Ashmore at Tolbert’s.",seriesImage(series.find(s=>s.id==="melissa-on-main"),"crew"),"#series/melissa-on-main","Melissa on Main"],
      ["Chris McNosky","Web designer","Chris designed the GRL site so you can find tonight’s band, see the room, and get directions before the first song.",'<picture class="grl-pick crew-mark"><img loading="lazy" src="assets/grl-pick-neon.svg?v=f8786ff72a" alt="Grapevine Rocks Live"></picture>',"#guide","Explore the guide"]
    ];
    const shows=window.GRLGuide.getCatalog().shows;
    return `<div class="wrap crew-page"><div class="scene-line"><h1>Meet the GRL Crew</h1><a href="#tv">Watch GRL TV →</a></div>
      <div class="jump-links crew-index">${people.map(([name], i) => `<button type="button" data-jump="crew-${i}">${name.split(" ")[0]} ↓</button>`).join("")}</div><div class="crew-grid">${people.map(([name,role,bio,image,href,link],i)=>`<article id="crew-${i}" tabindex="-1"><div class="portrait portrait-${i}">${image}</div><div><span class="scene-label">${role}</span><h2>${name}</h2><p>${bio}</p><a href="${href}">${link} →</a></div></article>`).join("")}</div>
      ${["Gary","Melissa","Kelly","Lauren","Jaime","Chris"].map(crew=>window.GRLScene.rail({crew,shows,title:"From "+crew})).join("")}</div>`;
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
  function partnerPage(){
    const rooms = window.GRLGuide.getCatalog().venues.length;
    return `<div class="transmission work-intro"><div class="wrap"><h1>Work with GRL</h1>
      <p>People planning a night on Main Street want to know where to eat, who’s playing and where to go after the encore. Put your business on their route.</p>
      ${pitch("custom","Become a GRL Partner Venue")}
      <div class="shop-steps">${pitch("production","Plan a feature")}${pitch("sponsorship","Ask about sponsorship")}</div></div></div>
      ${audienceSnapshot()}
      <div class="wrap reach-strip">
        ${rooms ? `<a href="#venues"><strong>${rooms}</strong> venues in the guide</a>` : ""}
        <a href="#archive"><strong>${window.GRLPostIndex.length}</strong> posts in the GRL archive</a>
      </div>
      ${window.GRLScene.partnerStrip(false)}
      <section class="wrap work-examples"><h2>Original shows</h2>
        ${cardsFor(flagships)}
        <div class="business-outro"><h3>Sponsor an episode or a series</h3>
          <p>Choose a story that fits your business. Put your name behind one bartender’s interview, a night out with Lauren or a full run of episodes.</p>
          <div class="show-tools">${pitch("sponsorship","Talk about sponsorship")}<a href="#tv">Watch GRL TV →</a></div>
        </div>
        <h2>Get your business seen</h2>
        <div class="channels">
          <a class="channel" href="#guide"><div class="screen"><img src="${esc(window.GRLPhotos.venues["ajs-on-main"].src)}" loading="lazy" alt="AJ’s on Main"></div>
            <div class="channel-info"><h3>Venue partnerships</h3><p>Give regular sets and special events a home in the guide. Partner venues get priority placement, a partner badge and links to their schedules.</p><b>Explore the guide →</b></div></a>
          <a class="channel" href="#local"><div class="screen">${shot("Dd7zZY7NKOb","Guitar Joe at Grapevine Guitar Loft")}</div>
            <div class="channel-info"><h3>Local spotlights</h3><p>Show what goes on behind your counter. See how Guitar Joe takes us inside Grapevine Guitar Loft.</p><b>Meet Guitar Joe →</b></div></a>
          <a class="channel" href="https://www.instagram.com/reel/DfxKCfYNUvn/"><div class="screen">${shot("DfxKCfYNUvn","Mission 5 playing at Willhoite’s")}</div>
            <div class="channel-info"><h3>Video production</h3><p>Bring GRL to your opening, festival or live set. Watch Melissa catch Mission 5’s encore at Willhoite’s.</p><b data-social-slot>Watch the reel ↗</b></div></a>
        </div>
        <div class="business-outro"><h2>What’s coming up at your place?</h2>
          <p>Tell us the date, who you want to reach and what a good turnout looks like. We’ll plan coverage around your budget. Ask for current monthly views and audience figures for the channels you’re considering.</p>
          <div class="show-tools">${pitch("production","Plan a video")}${pitch("sponsorship","Ask about advertising")}<a href="#inquiry">Contact GRL →</a></div></div></section>`;
  }

  const tvPosts = new Map(window.GRLPostIndex.map(row => [row[0],row]));
  const tvCurated = new Map(social.episodes.map(e => [e.url.split("/").filter(Boolean).at(-1),e]));
  const roomLabels = {
    tolberts: "Tolbert’s", "ajs-on-main": "AJ’s on Main", willhoites: "Willhoite’s",
    "airport-cities-vfw": "VFW Post 10454", "grapevine-elks": "Elks Lodge",
    "chez-fabien": "Chez Fabien", piaf: "PIAF",
    "hop-and-sting": "Hop & Sting", "hotel-vin-lobby": "Hotel Vin", "third-rail": "Third Rail", chill: "Chill",
  };
  const partnerMarks = {tolberts:"tolberts.png",willhoites:"willhoites.png","ajs-on-main":"ajs-on-main.webp"};
  function tvArtwork(s) {
    const covers = {
      "party-like-kelly": ["dispatch/DeXfdHstnIH.jpg", "Kelly Wheeler with the GRL microphone at Lake Grapevine"],
      "late-night-lauren": ["dispatch/DeV2YqUtEEp.jpg", "Late Night Lauren opening reel artwork"],
      "live-music-guide": ["series/DeQ9vHUtQfw.webp", "GRL’s illustrated Friday, October 9 music guide"],
      "band-of-the-month": ["rock-run.webp", "Illustration of a microphone and lightning bolt"],
    };
    const extra = {
      "garys-rock-run": ["dispatch/the-alternatives-tolberts-33s21-restored-v1-480.webp", "The Alternatives at Tolbert’s"],
      "melissa-on-main": ["series/incognito-tolberts-v1.webp", "Incognito at Tolbert’s"],
      "party-like-kelly": ["series/DbjkgazNVc4.webp","Kelly in GRL’s first mini rock documentary"],
      "real-bartenders": ["series/DhZazeiNezO.jpg", "GRL’s James C. episode cover"],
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
    if (artist && catalog.artists.has(artist)) links.push(`<a href="#artist/${encodeURIComponent(artist)}">${pick.title?esc(artist):"Artist profile"}</a>`);
    return links.join("");
  }
  // Direct series visits start with the bundled catalog. Update just the profile
  // links as the live catalog arrives so an open video stays mounted.
  function syncSeriesLinks() {
    const id = main.querySelector(".tv-show")?.dataset.series;
    const groups = social.programs?.[id]?.groups;
    if (!groups) return;
    const catalog = tvCatalog();
    const picks = new Map(groups.flatMap(group => group.picks).map(p => [p.code,p]));
    for (const card of main.querySelectorAll(".tv-cut[data-post]")) {
      const target = card.querySelector(".tv-related");
      const html = tvLinks(picks.get(card.dataset.post), catalog);
      if (target.innerHTML !== html) target.innerHTML = html;
    }
  }
  function tvPick(pick, catalog) {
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
    const photo = pick.image ? "assets/"+pick.image : exact ? media.src : "";
    const mark = partnerMarks[venue];
    const thumb = photo ? `<img src="${esc(photo)}" alt="" loading="lazy">`
      : mark ? `<img class="tv-room-mark" src="assets/venue-marks/${mark}" alt="${esc(venueName)}" loading="lazy">`
      : venue ? `<img src="${esc(window.GRLPhotos.venues[venue]?.thumb || `assets/photos/thumbs/venues/${venue}.webp`)}" alt="${esc(venueName)}" loading="lazy">`
      : `<span class="tv-dateprint" aria-hidden="true">${esc(posted.slice(0,3))}<b>${esc(posted.match(/\d+/)[0])}</b></span>`;
    return `<article class="tv-cut${kind && kind!=="Video"?" tv-graphic":""}" data-post="${code}">
      <div class="tv-thumb">${thumb}</div>
      <div class="tv-info">
        <p class="tv-meta">${kind==="Video"||platform==="TikTok"?"Video":kind==="Carousel"?"Carousel":"Photo"} <span aria-hidden="true">/</span> Posted ${esc(posted)}</p>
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

  // Preserve editorial groupings (episodes, field coverage, nights out).
  // Use publication dates within each, without changing the source archive.
  function orderedGroups(groups = []) {
    const dateOf = item => tvPosts.get(item.code)?.[1] || tvCurated.get(item.code)?.date || "";
    return groups.map(group => ({...group,
      picks: [...group.picks].sort((a,b) => dateOf(b).localeCompare(dateOf(a)))
    }));
  }
  function tvSection(section, catalog, number) {
    const when = section.night ? displayDate(section.night,{weekday:"short",month:"short",day:"numeric",year:"numeric"}) : "";
    return `<section class="tv-collection" aria-labelledby="collection-${number}">
      <div class="tv-section-line"><h2 tabindex="-1" id="collection-${number}">${esc(section.name)}</h2>${when?`<time datetime="${section.night}">${when}</time>`:""}</div>
      <div class="tv-cuts">${section.picks.map(pick=>tvPick(pick,catalog)).join("")}</div>
    </section>`;
  }

  const tvBadge = `<span class="tv-bug"><picture class="grl-pick"><img src="assets/grl-pick-neon.svg?v=f8786ff72a" width="150" height="150" alt=""></picture>GRL <b>TV</b></span>`;
  function seriesView(id) {
    const s = series.find(item=>item.id===id);
    const program = social.programs?.[id];
    if (!s || !program) return missing();
    const guide = id==="live-music-guide", band = id==="band-of-the-month";
    const catalog = tvCatalog();
    const count = window.GRLArchive.count(id);
    const category = s.broadcast ? "Live From Grapevine" : guide ? "Guide editions" : "GRL Originals";
    const archive = count ? `<a href="#archive/${id}">Archive · ${count} posts <span aria-hidden="true">→</span></a>` : "";
    const action = band ? '<a href="#submit-band">Send a band profile →</a>' : guide ? '<a href="#guide">Current music guide →</a>' :
      `<button type="button" data-jump="collection-0">${s.broadcast?"See stops":"Browse videos"} ↓</button>`;
    const next = s.broadcast ? (id==="garys-rock-run"?"melissa-on-main":"garys-rock-run") : null;
    const related = next ? [next] : [...flagships,...originals].filter(n=>n!==id);
    return `<div class="tv-show wrap tv-${id}" data-series="${id}">
      <nav class="tv-trail" aria-label="Series navigation"><a class="trail" href="#tv">Back to GRL TV</a><a href="#crew">Meet the crew →</a></nav>
      <header class="tv-poster">
        <div class="tv-id"><a href="#tv" aria-label="All GRL TV series">${tvBadge}</a><span>${category}</span></div>
        <h1>${band?'<small>Grapevine Rocks Live: </small>':""}${program.title[0]} <em>${program.title[1]}</em></h1>
        ${tvArtwork(s)}
        <p>${esc(program.intro)}</p>
        <div class="tv-actions">${action}${archive}${guide || band ? "" : pitch("sponsorship","Sponsor an episode or series",id)}${guide?'<a href="#updates">Get the guide by email</a>':band?'<a href="#artists">Browse local artists →</a>':""}</div>
      </header>
      ${band?`<section class="tv-send"><h2>What to send</h2>
        <ol><li><b>The band</b> Name the act and link to its official site or social profile.</li>
        <li><b>The sound</b> Add a track or a live clip in the Listen link field. Tell us where you caught the band in the short bio.</li>
        <li><b>The photo</b> If you have permission, include a shot of the band and the photographer’s name.</li></ol>
        <p>Jaime reviews submissions before anything appears on GRL.</p></section>`:
        orderedGroups(program.groups).map((g,i)=>tvSection(g,catalog,i)).join("")}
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
      '<div class="wrap compact updates-grid"><section class="story calendar-card"><span class="meta">Public music calendar</span><h2>Keep the listings in your calendar app</h2><p>Subscribe once to receive calendar updates from the published guide, or download the current calendar file.</p><div class="calendar-actions">' +
      externalButton(
        "Subscribe in your calendar app",
        calendarLinks.subscribe,
        "ink",
      ) +
      '<a class="btn light" href="' +
      esc(calendarLinks.download) +
      '" download data-grl-calendar-download>Download calendar file</a></div><p class="meta">Show details can change. Open each listing’s source and check with the venue before heading out.</p></section><section class="story follow-card"><span class="meta">On social</span><h2>Follow Grapevine Rocks Live</h2><p>Instagram and Facebook carry the music guides, venue coverage and new GRL stories. Find GRL on every channel below.</p><p class="inline-links">' +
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
      '<div class="wrap compact about-copy"><section class="founder"><img src="assets/dispatch/DcsJi0btzxQ.jpg" alt="Jaime Paxton" loading="lazy"><h2 class="box-title">Meet Jaime</h2><p>After more than 20 years in television production and creative development, Jaime Paxton founded Grapevine Rocks Live in 2026. Her crew takes cameras from the stage to the bar and out onto Main Street. <a href="https://www.instagram.com/reel/DcsJi0btzxQ/" rel="external noopener">Watch Jaime introduce GRL</a>.</p><a href="#crew">Meet the GRL Crew →</a></section><section><h2 class="box-title">Find a show</h2><p>Browse the <a href="#guide">music guide</a> by date, artist, or venue, then open a listing for its published source. Times and lineups can change, so check with the venue before heading out.</p><a href="#updates">Get the guide by email →</a></section><section><h2 class="box-title">Corrections and submissions</h2><p>If a listing needs a correction, message GRL on <a href="https://ig.me/m/grapevinerockslive" rel="external noopener">Instagram</a> or <a href="https://m.me/GrapevineRocksLive" rel="external noopener">Facebook</a>. Musicians and venues can also <a href="#submit">submit a show</a> for the guide.</p></section><section><h2 class="box-title">About GRL</h2><p>Grapevine Rocks Live is a local entertainment media and marketing company. We publish the Live Music Guide, produce original shows and <a href="#partners">work with local businesses</a> across Grapevine.</p><p>' +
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
    ["guide/weekend", "the weekend guide"], ["shows-archive", "past shows"],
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
      query: filters.querySelector("#grl-filter-query").value,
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
    }
    window.GRLShop?.connect();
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
    const tonight = main.querySelector(".home-opening .grl-tonight");
    const next = main.querySelector(".home-guide");
    if (!tonight || !next) return;
    const schedule = window.GRLGuide.homeSchedule();
    // Keep the countdown current even when the lineup is unchanged or a link has focus.
    window.GRLGuide.refreshNextSet(tonight, schedule);
    const key = homeClockSignature(schedule);
    if (key === homeClockKey) return;
    const control = document.activeElement;
    if (control && (tonight.contains(control) || next.contains(control))) {
      if (deferredClockControl !== control) {
        deferredClockControl = control;
        control.addEventListener("blur", () => {
          if (deferredClockControl === control) deferredClockControl = undefined;
          window.setTimeout(refreshHomeClock, 0);
        }, { once: true });
      }
      return;
    }
    const template = document.createElement("template");
    template.innerHTML = window.GRLGuide.tonightView(schedule);
    const freshTonight = template.content.querySelector(".grl-tonight");
    if (!freshTonight) return;
    const lineupDate = expandedLineupDate();
    tonight.replaceWith(freshTonight);
    restoreLineup(lineupDate);
    const openRows = window.GRLGuide.openShows(next);
    main.querySelector("#home-schedule-title").textContent = scheduleTitle(schedule);
    next.innerHTML = window.GRLGuide.homeRows(schedule);
    window.GRLGuide.restoreOpenShows(openRows);
    homeClockKey = key;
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
  const scheduleRoute = () => /^(?:home|guide|venues?|artists?|saved|show|shows-archive|map)$/.test(location.hash.slice(1).split("/")[0] || "home");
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
    if (["guide","saved","show","venue","venues","artist","artists","shows-archive"].includes(route)) {
      const key = homeClockSignature(window.GRLGuide.homeSchedule());
      if (guideClockKey && guideClockKey !== key) refreshPublicGuide();
      guideClockKey = key;
    }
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
    if (route === "series") {
      if (event?.type === "grl:catalog-ready") syncSeriesLinks();
      return;
    }
    if (route === "tv" || route === "archive") return;
    if (event?.type === "grl:catalog-ready" && !scheduleRoute()) return;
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
