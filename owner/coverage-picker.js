(() => {
  "use strict";

  const CONTRIBUTOR_ALIASES = new Map([
    ["gary", "Gary"],
    ["garys rock run", "Gary"],
    ["melissa", "Melissa"],
    ["melissa on main", "Melissa"],
    ["kelly", "Kelly"],
    ["kelly wheeler", "Kelly"],
    ["party like kelly", "Kelly"],
    ["lauren", "Lauren"],
    ["late night lauren", "Lauren"],
    ["jaime", "Jaime"],
    ["jaime paxton", "Jaime"],
  ]);

  const clean = (value) => String(value || "").trim();
  const normalize = (value) => clean(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[’']/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  function postUrl(code, type) {
    if (!/^[A-Za-z0-9_-]{5,40}$/.test(code)) return "";
    return "https://www.instagram.com/" + (type === "Video" ? "reel" : "p") + "/" + code + "/";
  }

  function contributor(tags) {
    const matches = new Set();
    for (const tag of tags) {
      const name = CONTRIBUTOR_ALIASES.get(normalize(tag));
      if (name) matches.add(name);
    }
    return matches.size === 1 ? [...matches][0] : "";
  }

  function termMatch(term, values) {
    const needle = normalize(term);
    if (needle.length < 2) return 0;
    let partial = false;
    for (const value of values) {
      const candidate = normalize(value);
      if (!candidate) continue;
      if (candidate === needle) return 2;
      if (needle.length >= 4 && (candidate.includes(needle) || needle.includes(candidate))) partial = true;
    }
    return partial ? 1 : 0;
  }

  function preparePosts(rows) {
    const posts = [];
    const seen = new Set();
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!Array.isArray(row)) continue;
      const [rawCode, rawDate, rawType, rawPlace, rawTags] = row;
      const code = clean(rawCode);
      const type = clean(rawType) || "Post";
      const url = postUrl(code, type);
      if (!url || seen.has(url)) continue;
      seen.add(url);
      const tags = Array.isArray(rawTags) ? rawTags.map(clean).filter(Boolean) : [];
      posts.push({
        code,
        date: /^\d{4}-\d{2}-\d{2}$/.test(clean(rawDate)) ? clean(rawDate) : "",
        type,
        place: clean(rawPlace),
        tags,
        url,
        contributor: contributor(tags),
      });
    }
    return posts;
  }

  function candidates(rows, context = {}) {
    const artist = clean(context.artist);
    const title = clean(context.title);
    const venue = clean(context.venue);
    const query = normalize(context.query);
    const queryWords = query.split(/\s+/).filter(Boolean);
    return preparePosts(rows).map((post) => {
      const tagValues = post.tags;
      const artistMatch = termMatch(artist, tagValues);
      const titleMatch = title && normalize(title) !== normalize(artist) ? termMatch(title, tagValues) : 0;
      const venueMatch = Math.max(termMatch(venue, [post.place]), termMatch(venue, tagValues));
      const searchable = normalize([post.code, post.date, post.type, post.place, ...post.tags].join(" "));
      const searchMatch = !queryWords.length || queryWords.every((word) => searchable.includes(word));
      if (!searchMatch) return null;
      const score = artistMatch * 60 + titleMatch * 45 + venueMatch * 35;
      const reasons = [];
      if (artistMatch || titleMatch) reasons.push("Act match");
      if (venueMatch) reasons.push("Venue match");
      return { ...post, score, reasons };
    }).filter(Boolean).sort((a, b) => b.score - a.score || b.date.localeCompare(a.date) || a.code.localeCompare(b.code));
  }

  function element(name, className = "", text = "") {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function displayDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Date not listed";
    const date = new Date(value + "T12:00:00Z");
    if (Number.isNaN(date.getTime())) return "Date not listed";
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
      .format(date);
  }

  function mount(options = {}) {
    const container = options.container;
    const urlInput = options.coverageUrlInput;
    if (!(container instanceof Element) || !(urlInput instanceof HTMLInputElement)) return false;
    if (container.querySelector("[data-coverage-picker]")) return true;

    const rows = Array.isArray(options.archive) ? options.archive : window.GRLPostIndex;
    const archive = Array.isArray(rows) ? rows : [];
    const venueNames = new Map((Array.isArray(options.venues) ? options.venues : [])
      .map((venue) => [clean(venue?.id), clean(venue?.name)]));
    const picker = element("section", "coverage-picker full-field");
    picker.dataset.coveragePicker = "true";
    const heading = element("div", "coverage-picker-heading");
    const headingCopy = element("div");
    headingCopy.append(
      element("h3", "", "Find GRL coverage"),
      element("p", "field-help", "Suggestions come from GRL’s saved Instagram archive. Confirm the people and venue in the original post. The posting date can differ from the show date."),
    );
    const count = element("span", "coverage-picker-count");
    heading.append(headingCopy, count);

    const searchLabel = element("label", "coverage-picker-search full-field");
    searchLabel.append(element("span", "", "Search the GRL Instagram archive"));
    const search = document.createElement("input");
    search.type = "search";
    search.placeholder = "Artist, venue, contributor, or keyword";
    search.autocomplete = "off";
    searchLabel.append(search);
    const feedback = element("p", "coverage-picker-feedback");
    feedback.setAttribute("role", "status");
    const list = element("ol", "coverage-picker-results");
    picker.append(heading, searchLabel, feedback, list);
    container.append(picker);
    let filling = false;

    function venueName() {
      return venueNames.get(clean(options.venueInput?.value)) || "";
    }

    function fill(post) {
      const previous = clean(urlInput.value);
      let creditNote = "";
      const creditInput = options.coverageCreditInput;
      filling = true;
      try {
        urlInput.value = post.url;
        urlInput.dispatchEvent(new Event("input", { bubbles: true }));
        if (post.contributor && creditInput instanceof HTMLInputElement && !clean(creditInput.value)) {
          creditInput.value = post.contributor;
          creditInput.dispatchEvent(new Event("input", { bubbles: true }));
          creditNote = " Contributor set to " + post.contributor + ".";
        } else if (post.contributor && creditInput instanceof HTMLInputElement && clean(creditInput.value) !== post.contributor) {
          creditNote = " The existing contributor was left unchanged.";
        }
      } finally {
        filling = false;
      }
      feedback.textContent = (previous && previous !== post.url ? "Coverage link replaced in this form." : "Coverage link added to this form.") + creditNote + " Save changes when ready.";
      draw();
    }

    function draw() {
      const matches = candidates(archive, {
        artist: options.artistInput?.value,
        title: options.titleInput?.value,
        venue: venueName(),
        query: search.value,
      }).slice(0, 10);
      list.replaceChildren();
      count.textContent = matches.length + (matches.length === 1 ? " suggestion" : " suggestions");
      if (!archive.length) {
        feedback.textContent = "No GRL archive posts are loaded. You can still paste a coverage link above.";
        return;
      }
      if (!matches.length) {
        feedback.textContent = "No saved GRL posts match this search. Try an artist, venue, or contributor name.";
        return;
      }
      if (!feedback.textContent.includes("this form")) feedback.textContent = "Open a source before choosing it.";
      const current = clean(urlInput.value);
      for (const post of matches) {
        const item = element("li", "coverage-picker-result");
        const copy = element("div", "coverage-picker-result-copy");
        const title = element("strong", "", post.tags.slice(0, 3).join(" · ") || post.place || post.type);
        const details = element("span", "", [post.type, post.place, "Posted " + displayDate(post.date)].filter(Boolean).join(" · "));
        const badges = element("span", "coverage-picker-badges");
        for (const reason of post.reasons) badges.append(element("small", "", reason));
        if (post.contributor) badges.append(element("small", "", "By " + post.contributor));
        copy.append(title, details, badges);
        const actions = element("div", "coverage-picker-actions");
        const source = element("a", "coverage-picker-source", "Open post ↗");
        source.href = post.url;
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        source.dataset.socialLabel = "instagram";
        const use = element("button", "secondary-button", current === post.url ? "Current link" : current ? "Replace current link" : "Use this link");
        use.type = "button";
        use.disabled = current === post.url;
        use.addEventListener("click", () => fill(post));
        actions.append(source, use);
        item.append(copy, actions);
        list.append(item);
      }
    }

    search.addEventListener("input", draw);
    options.artistInput?.addEventListener("input", draw);
    options.titleInput?.addEventListener("input", draw);
    options.venueInput?.addEventListener("change", draw);
    urlInput.addEventListener("input", () => {
      if (!filling) feedback.textContent = "";
      draw();
    });
    draw();
    return true;
  }

  window.GRLCoveragePicker = Object.freeze({ mount, candidates, contributor });
})();
