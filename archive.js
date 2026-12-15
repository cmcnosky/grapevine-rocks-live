(() => {
  "use strict";
  const posts = window.GRLPostIndex;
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
  const render = () =>
    '<section class="pagehead lav"><div class="wrap"><p class="kicker">From GRL on Instagram</p><h1 class="big-title">Instagram archive</h1><p class="sub">Browse ' +
    posts.length +
    " posts from Grapevine Rocks Live, from " +
    archiveRange +
    '.</p></div></section><div class="wrap compact"><a class="trail" href="#tv">Back to GRL TV</a><form id="archive-filter" class="archive-controls"><label>Search archive<input type="search" name="q" enterkeyhint="search" placeholder="Try Tolbert’s, Ashmore, or Melissa"></label><label>Month<select name="month"><option value="">All months</option>' +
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
    '</select></label><label>Format<select name="format"><option value="">All formats</option><option>Video</option><option>Photo</option><option>Carousel</option></select></label><button class="btn light" type="reset">Clear filters</button></form><p class="archive-help">Search by performer, venue, or series. Each result opens the original Instagram post.</p><p class="meta" id="archive-count" aria-live="polite"></p><div id="archive-rows"></div><div class="pages"><button type="button" class="btn light" id="prev-posts">Previous</button><span id="page-of" aria-live="polite"></span><button type="button" class="btn light" id="next-posts">Next</button></div></div>';
  const seriesTerms = new Map([
    ["party-like-kelly", "Kelly Wheeler"], ["garys-rock-run", "Gary’s Rock Run"],
    ["melissa-on-main", "Melissa On Main"], ["late-night-lauren", "Late Night Lauren"],
    ["live-music-guide", "Live music guide"], ["real-bartenders", "The Real Bartenders of Grapevine"],
  ]);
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
        ([code, date, kind, place, tags]) =>
          (!month || date.startsWith(month)) &&
          (!format || kind === format) &&
          (!q ||
            textKey(
              [date, kind, place, ...tags, curated.get(code)?.title || ""].join(
                " ",
              ),
            ).includes(q)),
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
  window.GRLArchive = { render, bind };
})();
