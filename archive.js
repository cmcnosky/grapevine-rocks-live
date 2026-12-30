(() => {
  "use strict";
  const posts = window.GRLPostIndex;
  // One entry per reel. Reuse the same frame across series without replacing
  // curated titles, venue links, groupings or dates.
  const clips=new Map((window.GRLTVPosts||[]).map(row=>[row.code,row]));
  const known=new Set(posts.map(row=>row[0]));
  const programs=window.GRLSocial.programs;
  for(const clip of clips.values()){
    if(!clip.series)continue;
    const {code,title,date,artist,venue,published}=clip;
    for(const {id,extra} of clip.series){
      const program=programs[id];
      if(!program||program.groups.some(group=>group.picks.some(p=>p.code===code)))continue;
      const flagship=id==="real-bartenders"||id==="late-night-lauren";
      const key=flagship&&extra?"Clips and previews":id==="band-of-the-month"?"Featured bands":"Latest coverage";
      let group=flagship&&!extra?program.groups[0]:program.groups.find(g=>g.name===key);
      if(!group){
        group={name:key,picks:[]};
        if(flagship)program.groups.push(group);
        else program.groups.unshift(group);
      }
      group.picks.push({code,title,artist,venue,published,note:clip.note,added:clip.added});
    }
    if(!known.has(code)){
      posts.push([code,date,"Video",venue==="tolberts"?"Tolbert’s":"Grapevine, Texas",clip.series.map(s=>programs[s.id].title.join(" "))]);
      known.add(code);
    }
  }
  posts.sort((a,b)=>b[1].localeCompare(a[1])||(clips.get(b[0])?.published||0)-(clips.get(a[0])?.published||0));
  for(const program of Object.values(programs)){
    for(const pick of program.groups.flatMap(g=>g.picks)){
      const frame=clips.get(pick.code);
      if(frame&&!pick.still)Object.assign(pick,{still:"series/tv/"+pick.code+".jpg",runtime:frame.runtime,y:frame.y});
    }
  }
  const esc = (s) =>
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
  const textKey = (s) =>
    s
      .trim()
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]/g, "");
  const formatDate = (iso, monthOnly = false) =>
    new Intl.DateTimeFormat(
      "en-US",
      monthOnly
        ? { month: "long", year: "numeric" }
        : { month: "short", day: "numeric", year: "numeric" },
    ).format(new Date(iso + "T12:00:00"));
  const months = [...new Set(posts.map((p) => p[1].slice(0, 7)))];
  const firstPostDate = posts.at(-1)?.[1],
    latestPostDate = posts[0]?.[1];
  const curated = new Map(
    window.GRLSocial.episodes.map((e) => [
      e.url.split("/").filter(Boolean).at(-1),
      e,
    ]),
  );
  const programTags = [
    "Live music guide",
    "Gary’s Rock Run",
    "Melissa On Main",
    "The Real Bartenders of Grapevine",
    "Late Night Lauren",
    "Carol of Lights",
    "Parade of Lights",
    "GrapeFest",
    "Concert on the Lake",
    "Music Bingo",
    "Live music",
    "Open jam",
    "Karaoke",
  ];
  const seriesTags = new Set(programTags);
  const contributorTags = new Set([
    "Gary",
    "Melissa",
    "Kelly Wheeler",
    "Lauren",
  ]);
  const archiveRange = (() => {
    if (!firstPostDate || !latestPostDate) return "";
    const first = new Date(firstPostDate + "T12:00:00"),
      latest = new Date(latestPostDate + "T12:00:00"),
      sameYear = first.getFullYear() === latest.getFullYear();
    return (
      new Intl.DateTimeFormat("en-US", {
        month: "long",
        ...(sameYear ? {} : { year: "numeric" }),
      }).format(first) +
      " through " +
      new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
      }).format(latest)
    );
  })();
  const displayPlace = (place) =>
    place === "Christmas Capital Of Texas"
      ? "Christmas Capital of Texas"
      : place;
  function postTitle(feature, kind, place, tags) {
    if (feature) return feature.title;
    const subjects = tags.filter(
        (tag) => !seriesTags.has(tag) && !contributorTags.has(tag),
      ),
      program = programTags.find((tag) => tags.includes(tag)),
      contributor = tags.find((tag) => contributorTags.has(tag)),
      location = displayPlace(place),
      addLocation =
        location &&
        location !== "Grapevine, Texas" &&
        location !== "Christmas Capital of Texas";
    if (subjects.length) {
      const lead =
        subjects.length > 1
          ? subjects[0] === "Carol of Lights" ||
            subjects[0] === "Concert on the Lake" ||
            subjects[0] === "GrapeFest"
            ? subjects[0] + ": " + subjects[1]
            : subjects.slice(0, 2).join(" & ")
          : subjects[0];
      return lead + (addLocation ? " at " + location : "");
    }
    if (program) return program + (addLocation ? " at " + location : "");
    if (contributor)
      return (
        "From " +
        contributor +
        (addLocation ? " at " + location : "")
      );
    if (location)
      return kind === "Video"
        ? "Live at " + location
        : kind === "Carousel"
          ? "Scenes from " + location
          : "From " + location;
    return kind === "Video" ? "GRL live video" : "GRL " + kind.toLowerCase();
  }
  const perPage = 16;
  const render = (badge = "GRL TV") =>
    `<div class="wrap compact tv-archive">
      <header class="tv-headline"><a class="archive-brand" href="#tv" aria-label="GRL TV">${badge}</a>
        <div><h1 data-social-label="instagram">Instagram archive</h1><p>${posts.length} GRL posts · ${archiveRange}</p></div>
      </header>
      <a class="trail" href="#tv">Back to GRL TV</a>` +
    '<form id="archive-filter" class="archive-controls"><label>Search archive<input type="search" name="q" enterkeyhint="search" list="grl-archive-topics" placeholder="Try Tolbert’s, Ashmore, or Melissa"><datalist id="grl-archive-topics">' +
    [...seriesTerms.values()].map(term=>'<option value="'+esc(term)+'"></option>').join("")+
    '</datalist></label><label>Month<select name="month"><option value="">All months</option>' +
    months
      .map(
        (m) =>
          '<option value="' +
          m +
          '">' +
          formatDate(m + "-01", true) +
          "</option>",
      )
      .join("") +
    '</select></label><label>Format<select name="format"><option value="">All formats</option><option>Video</option><option>Photo</option><option>Carousel</option></select></label><button class="btn light" type="reset">Clear filters</button></form><p class="archive-help">Search by performer, venue, or series. Each result opens the original post.</p><p class="meta" id="archive-count" aria-live="polite"></p><div id="archive-rows"></div><div class="pages"><button type="button" class="btn light" id="prev-posts">Previous</button><span id="page-of" aria-live="polite"></span><button type="button" class="btn light" id="next-posts">Next</button></div></div>';
  const seriesTerms = new Map([
    ["party-like-kelly", "Kelly Wheeler"], ["garys-rock-run", "Gary’s Rock Run"],
    ["melissa-on-main", "Melissa On Main"], ["late-night-lauren", "Late Night Lauren"],
    ["band-of-the-month", "Band of the Month"], ["live-music-guide", "Live music guide"], ["real-bartenders", "The Real Bartenders of Grapevine"],
  ]);
  // Keep curated features searchable even when the original post lacks a hashtag.
  const keys = new Map(posts.map(([code, date, kind, place, tags]) => [
    code, textKey([date, kind, place, ...tags, curated.get(code)?.title || ""].join(" ")),
  ]));
  for (const [id, program] of Object.entries(window.GRLSocial.programs || {})) {
    for (const { picks } of program.groups) {
      for (const pick of picks) {
        if (!keys.has(pick.code)) continue;
        const featureTitle = pick.title || pick.artist;
        if (featureTitle && !curated.has(pick.code)) curated.set(pick.code,{title:featureTitle});
        keys.set(pick.code, keys.get(pick.code) + " " +
          textKey([seriesTerms.get(id), pick.artist, pick.title].filter(Boolean).join(" ")));
      }
    }
  }
  function count(id) {
    const query = textKey(seriesTerms.get(id) || "");
    return query ? posts.filter(([code]) => keys.get(code).includes(query)).length : 0;
  }
  function bind(series) {
    const f = document.querySelector("#archive-filter");
    if (!f) return;
    const count = document.querySelector("#archive-count"),
      rows = document.querySelector("#archive-rows"),
      prev = document.querySelector("#prev-posts"),
      next = document.querySelector("#next-posts"),
      position = document.querySelector("#page-of");
    if (seriesTerms.has(series)) {
      f.elements.q.value = seriesTerms.get(series);
      const trail = f.previousElementSibling;
      trail.href = "#series/" + series;
      trail.textContent = "Back to " + (series === "party-like-kelly" ? "Party Like Kelly" : seriesTerms.get(series));
    }
    count.tabIndex = -1;
    let page = 0;
    function draw() {
      const q = textKey(f.elements.q.value),
        month = f.elements.month.value,
        format = f.elements.format.value;
      const selected = posts.filter(
        ([code, date, kind]) =>
          (!month || date.startsWith(month)) &&
          (!format || kind === format) &&
          (!q || keys.get(code).includes(q)),
      );
      const pages = Math.ceil(selected.length / perPage);
      page = Math.max(0, Math.min(page, pages - 1));
      const start = page * perPage,
        items = selected.slice(start, start + perPage);
      count.textContent = selected.length
        ? "Showing " +
          (start + 1) +
          "–" +
          (start + items.length) +
          " of " +
          selected.length +
          " posts"
        : "No posts match these filters.";
      rows.innerHTML =
        items
          .map(([code, date, kind, place, tags]) => {
            const e = curated.get(code),
              title = postTitle(e, kind, place, tags),
              route = kind === "Video" ? "reel" : "p";
            return (
              '<article class="archive-item"><p class="meta">' +
              formatDate(date) +
              '</p><div><h2><a href="https://www.instagram.com/' +
              route +
              "/" +
              encodeURIComponent(code) +
              '/" rel="external noopener">' +
              esc(title) +
              '<span aria-hidden="true"> ↗</span></a></h2><p>' +
              [kind, ...(place ? [displayPlace(place)] : []), ...tags.slice(0, 4)]
                .map(esc)
                .join(" · ") +
              "</p></div></article>"
            );
          })
          .join("") ||
        '<p class="notice">Try another name or month, or clear the filters to return to all posts.</p>';
      prev.disabled = page === 0;
      next.disabled = page + 1 >= pages;
      position.textContent = pages
        ? "Page " + (page + 1) + " of " + pages
        : "0 pages";
    }
    const focusResults = () => {
      count.focus({preventScroll:true});
      count.scrollIntoView({block:"start"});
    };
    f.addEventListener("submit", (e) => { e.preventDefault(); focusResults(); });
    function releaseSearch() {
      if (seriesTerms.has(series) && f.elements.q.value !== seriesTerms.get(series)) {
        history.replaceState(history.state, "", "#archive");
      }
    }
    for (const evt of ["input", "change"])
      f.addEventListener(evt, () => {
        releaseSearch();
        page = 0;
        draw();
      });
    f.addEventListener("reset", () => {
      setTimeout(() => {
        if (!f.isConnected) return;
        releaseSearch();
        f.elements.q.focus({preventScroll:true});
        page = 0;
        draw();
      }, 0);
    });
    const turn = (n) => {
      page += n;
      draw();
      focusResults();
    };
    prev.addEventListener("click", () => turn(-1));
    next.addEventListener("click", () => turn(1));
    draw();
  }
  window.GRLArchive = { render, bind, count };
})();
