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
    {
      id: "garys-rock-run",
      name: "Gary’s Rock Run",
      art: "rock-run",
      label: "GRL original",
    },
    {
      id: "melissa-on-main",
      name: "Melissa On Main",
      art: "main-street",
      label: "GRL original",
    },
    {
      id: "real-bartenders",
      name: "The Real Bartenders of Grapevine",
      art: "bartenders",
      label: "GRL original",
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
      label: "GRL original",
    },
    {
      id: "band-of-the-month",
      name: "Band of the Month",
      art: null,
      label: "Music feature",
    },
  ];
  const plans = [
    {
      id: "community",
      name: "Community",
      benefits: [
        "Venue profile",
        "Partner recognition in the twice-weekly music guides",
        "Regular music coverage",
      ],
    },
    {
      id: "featured",
      name: "Featured",
      benefits: [
        "All Community benefits",
        "One dedicated promotional social post per month",
        "Opportunities for a coordinated feature",
      ],
    },
    {
      id: "premier",
      name: "Premier",
      benefits: [
        "All Featured benefits",
        "Two dedicated promotional posts per month",
        "Priority placement and special campaign planning",
      ],
    },
  ];
  const businesses = [
    {
      id: "guitar-loft",
      name: "Grapevine Guitar Loft",
      kind: "Music shop",
      address: "1641 W. Northwest Hwy",
      text: "Head upstairs at the Grapevine Antique Market for acoustic and electric guitars, ukuleles and accessories.",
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
      text: "Record bins, antiques and collectibles share a roof with a guitar shop and Coco’s Tea Room.",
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
    '<a class="btn ' + style + '" href="' + to + '">' + label + "</a>";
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
  const card = (s) =>
    '<a class="series-card" href="#series/' +
    s.id +
    '"><img src="assets/' +
    s.art +
    '.webp" width="724" height="724" loading="lazy" alt=""><div class="card-body"><span class="tag">' +
    s.label +
    "</span><h3>" +
    s.name +
    "</h3></div></a>";
  const profileLinks = () =>
    window.GRLProfileIcons
      ? '<span class="grl-social-icons">' + window.GRLProfileIcons(social.profiles) + "</span>"
      : social.profiles.map((p) => external(p.label, p.url)).join(" · ");
  const visibleSeries = () =>
    series.filter(
      (item) =>
        item.id === "live-music-guide" ||
        social.episodes.some((episode) => episode.series === item.id),
    );
  const displayDate = (value, options) =>
    new Intl.DateTimeFormat("en-US", options).format(
      new Date(value + "T12:00:00"),
    );
  function editionLabel() {
    const schedule = window.GRLGuide.homeSchedule();
    const dates = [...schedule.tonight, ...schedule.next].map(show => show.date).sort();
    if (!dates.length) return "Grapevine, Texas";
    const first = dates[0],
      last = dates.at(-1),
      firstYear = first.slice(0, 4),
      lastYear = last.slice(0, 4),
      firstMonth = first.slice(0, 7),
      lastMonth = last.slice(0, 7);
    if (first === last)
      return (
        "Show dates · " +
        displayDate(first, { month: "short", day: "numeric", year: "numeric" })
      );
    if (firstYear === lastYear && firstMonth === lastMonth)
      return (
        "Show dates · " +
        displayDate(first, { month: "short", day: "numeric" }) +
        "–" +
        displayDate(last, { day: "numeric" }) +
        ", " +
        lastYear
      );
    return (
      "Show dates · " +
      displayDate(first, { month: "short", day: "numeric", year: "numeric" }) +
      "–" +
      displayDate(last, { month: "short", day: "numeric", year: "numeric" })
    );
  }
  function reader(e) {
    if (
      e.platform !== "Instagram" ||
      !/^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/?$/.test(e.url)
    )
      return "";
    return (
      '<details class="post-reader"><summary>View Instagram post here</summary><div data-embed="' +
      esc(e.url.replace(/\/$/, "") + "/embed/") +
      '" data-caption="' +
      esc(e.title) +
      '"></div><small>Instagram loads when opened. The original post also opens via the link above.</small></details>'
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
  const episodeList = (list) =>
    list
      .map(
        (e) =>
          '<article class="story"><span class="meta">' +
          esc(e.platform) +
          (e.date ? " · " + esc(e.date) : "") +
          "</span><h2>" +
          esc(e.title) +
          "</h2><p>" +
          esc(e.description) +
          "</p>" +
          external("Open original on " + e.platform, e.url) +
          reader(e) +
          "</article>",
      )
      .join("");
  function home() {
    const schedule = window.GRLGuide.homeSchedule();
    return (
      '<div class="home-opening">' + window.GRLGuide.tonightView(schedule) +
      '<section class="hero pick-hero"><div class="wrap hero-in"><div class="hero-copy"><p class="eyebrow edition">' +
      esc(editionLabel()) +
      '</p><h1>Live Music<br><span>in Grapevine</span></h1><p>Shows, venues, and local bands in Grapevine, Texas.</p><div class="hero-actions">' +
      button("Browse the music guide", "#guide") +
      '<a class="text-link" href="#tv">Explore GRL TV</a><a class="text-link hero-merch-link" href="shop/">Explore GRL Merch</a></div></div><figure class="pick-stage"><img class="pick-stage-photo" src="assets/hero.webp" fetchpriority="high" width="1350" height="900" alt="Illustrated guitarist under pink and orange stage lights"></figure></div></section></div>' +
      '<div class="music-strip"><ul class="wrap" aria-label="Music covered"><li>Rock</li><li>Country</li><li>Blues</li><li>Americana</li><li>Pop</li></ul></div>' +
      '<section class="band"><div class="wrap"><div class="top-line"><div><h2 class="display">Next shows</h2></div><a class="text-link" href="#guide">See the full guide</a></div><div class="home-guide">' +
      window.GRLGuide.homeRows(schedule) +
      '</div><p class="home-original"><a href="#venues">Venue schedules</a> · <a href="#shows-archive">Past shows</a> · <a href="#events">Community events</a> · <a href="photos/">GRL in photos</a></p></div></section>' +
      '<section class="home-merch" aria-labelledby="home-merch-title"><div class="wrap home-merch-in"><div class="home-merch-copy"><p class="kicker">Grapevine Rocks Live</p><h2 class="display" id="home-merch-title">Merch</h2><a class="btn ink" href="shop/">Shop GRL merch <span aria-hidden="true">→</span></a></div><figure class="home-merch-art" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px"><img src="assets/stage-product/after-dark-womens--black.webp" width="864" height="700" loading="lazy" decoding="async" alt="Black Grapevine Rocks Live shirt with a guitar-pick graphic"><img src="assets/stage-product/after-dark-mens--new-navy.webp" width="864" height="700" loading="lazy" decoding="async" alt="Navy Grapevine Rocks Live shirt with an electric guitar graphic"></figure></div></section>' +
      '<section class="band tv-band"><div class="wrap"><div class="top-line"><div><p class="kicker">Original programming</p><h2 class="display">GRL TV</h2></div><a class="text-link" href="#tv">Browse all series</a></div><div class="card-grid">' +
      visibleSeries().slice(0, 3).map(card).join("") +
      "</div></div></section>" +
      '<section class="band newsletter-call updates-call"><div class="wrap"><div><p class="eyebrow">Calendar</p><h2 class="display">Follow GRL</h2><p>Subscribe to the public calendar or follow GRL for new guides, performances and local stories.</p></div>' +
      button("Follow the guide", "#updates", "ink") +
      "</div></section>"
    );
  }
  function television() {
    const feature =
      social.episodes.find((e) => e.series === "real-bartenders") ||
      social.episodes[0];
    const programs = visibleSeries();
    let featured = "";
    if (feature) {
      const program = series.find((s) => s.id === feature.series);
      featured =
        '<section class="tv-feature"><img src="assets/' +
        (program?.art || "rock-run") +
        '.webp" alt=""><div><p class="eyebrow">From the GRL archive · ' +
        esc(feature.date) +
        "</p><h2>" +
        esc(feature.title) +
        "</h2><p>" +
        esc(feature.description) +
        "</p>" +
        external("Open original on " + feature.platform, feature.url) +
        "</div></section>";
    }
    return (
      header(
        "Original programming",
        "GRL TV",
        "Find the music guides, familiar faces and recurring series in the Grapevine Rocks Live lineup.",
        "lav",
      ) +
      '<div class="wrap compact">' +
      featured +
      '<p class="archive-invite"><a class="btn ink" href="#archive">Search the Instagram archive</a> <span>' +
      window.GRLPostIndex.length +
      ' posts · June–November 2026</span></p><section><h2 class="section-title">The series</h2><div class="card-grid">' +
      programs.slice(0, 3).map(card).join("") +
      '</div><div class="tv-more">' +
      programs
        .slice(3)
        .map(
          (s) =>
            '<article class="story"><span class="meta">' +
            s.label +
            '</span><h3 class="box-title"><a href="#series/' +
            s.id +
            '">' +
            s.name +
            "</a></h3></article>",
        )
        .join("") +
      "</div></section>" +
      (social.episodes.length
        ? '<section class="archive-list"><h2 class="section-title">Selected posts and episodes</h2>' +
          episodeList(social.episodes) +
          "</section>"
        : "") +
      (social.profiles.length
        ? '<p class="notice">Find GRL on social<br>' + profileLinks() + "</p>"
        : "") +
      "</div>"
    );
  }
  function seriesView(id) {
    const s = series.find((item) => item.id === id);
    if (!s) return missing();
    const eps = social.episodes.filter((e) => e.series === id);
    if (!eps.length && id !== "live-music-guide") return missing();
    const description = {
      "garys-rock-run": "Follow Gary and his camera between Grapevine shows.",
      "melissa-on-main": "Music on Main through Melissa’s GRL coverage.",
      "real-bartenders": "GRL’s series on the people behind Grapevine’s bars.",
      "live-music-guide":
        "The Monday–Thursday and Friday–Sunday guides bring Grapevine’s show listings together in two editions each week.",
      "late-night-lauren":
        "Lauren takes the microphone out into Grapevine’s music scene.",
    };
    return (
      header("GRL TV · Series", s.name, description[id], "lav") +
      '<div class="wrap compact"><a class="trail" href="#tv">All GRL TV series</a><div class="' +
      (s.art ? "series-layout" : "") +
      '">' +
      (s.art
        ? '<img src="assets/' +
          s.art +
          '.webp" alt="" width="724" height="724">'
        : "") +
      '<section><h2 class="section-title">' +
      (eps.length ? "From the series" : "Music guide archive") +
      "</h2>" +
      (eps.length
        ? episodeList(eps)
        : '<p>Browse the published listings and save the public calendar for future dates.</p>') +
      (id === "live-music-guide"
        ? button("Browse the music guide", "#guide")
        : "") +
      (social.profiles.length
        ? "<p>Find Grapevine Rocks Live on social<br>" + profileLinks() + "</p>"
        : "") +
      "</section></div></div>"
    );
  }
  function local() {
    return (
      header(
        "Around Grapevine",
        "Local business",
        "Dig for a record, try out a guitar or meet the artists working on South Main.",
        "org",
      ) +
      '<div class="wrap compact"><p class="directory-note">A small directory of Grapevine makers, music shops and independent destinations. Each profile links to the business’s own information.</p>' +
      businesses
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
            "</p></article>",
        )
        .join("") +
      '<a class="text-link" href="#partners">Explore business spotlights and production</a></div>'
    );
  }
  function business(id) {
    const b = businesses.find((b) => b.id === id);
    if (!b) return missing();
    return (
      header(
        "Local business · " + b.kind,
        b.name,
        b.address + ", Grapevine, TX",
        "org",
      ) +
      '<div class="wrap compact stack"><a class="trail" href="#local">All local businesses</a><p class="sub">' +
      b.text +
      '</p><p class="inline-links">' +
      external("Official business website", b.url) +
      (b.video ? external(b.video[0], b.video[1]) : "") +
      (b.id === "guitar-loft"
        ? external(
            "GRL’s Guitar Joe feature on Instagram",
            "https://www.instagram.com/p/Dd7zZY7NKOb/",
          )
        : "") +
      "</p></div>"
    );
  }
  function events() {
    return (
      header(
        "Community calendar",
        "Around town",
        "Two dates from Grapevine’s published community calendar. Follow the organizer for updates.",
        "org",
      ) +
      '<div class="wrap compact"><article class="story"><span class="meta">Monday · November 23, 2026 · 4–8 PM</span><h2>38th Annual Carol of Lights</h2><p>Historic Main Street hosts the city’s holiday kickoff. GRL’s guide lists the Zack King Band at 5:45 PM and Sleigher at 7 PM on the South Pole Stage near AJ’s on Main.</p><div class="inline-links">' +
      external(
        "Organizer schedule and locations",
        "https://gograpevine.com/event/carol-of-lights-presented-by-grapevine-dodge-chrysler-jeep-ram/",
      ) +
      external(
        "Read GRL’s event guide on Instagram",
        "https://www.instagram.com/p/Df73A3YFM9f/",
      ) +
      '</div></article><article class="story"><span class="meta">Friday · December 4, 2026 · Palace Theatre</span><h2>Big Band Holiday Swing Thing</h2><p>A holiday concert at 300 S. Main Street. The Grapevine Convention &amp; Visitors Bureau lists the performance and ticket information.</p>' +
      external(
        "Official concert listing",
        "https://www.grapevinetexasusa.com/event/big-band-holiday-swing-thing/41907/",
      ) +
      "</article></div>"
    );
  }
  function partners() {
    const tierCards = plans.map(({ id, name, benefits }) => `
      <article class="partner-ticket partner-ticket--${id}">
        <h3>${name}</h3>
        <ul>${benefits.map(benefit => `<li>${benefit}</li>`).join("")}</ul>
        <a class="partner-ticket-link" href="#inquiry/${id}">Explore ${name}<span aria-hidden="true">→</span></a>
      </article>`).join("");

    return `<div class="partners-page">
      <header class="partner-intro">
        <div class="wrap">
          <p class="partner-label">Partnerships &amp; production</p>
          <h1>Work with GRL</h1>
          <p class="partner-deck">Bring your venue, local business, or next project to Grapevine Rocks Live.</p>
        </div>
      </header>

      <section class="partner-memberships" aria-labelledby="partner-venues">
        <div class="wrap">
          <h2 id="partner-venues">Monthly venue partnerships</h2>
          <p class="partner-section-intro">Compare the three options, then ask GRL about availability, terms, and a private quote.</p>
          <div class="partner-ticket-grid">${tierCards}</div>
          <p class="partner-listing-note">Any local venue can <a href="#submit">submit a show to the guide</a>.</p>
        </div>
      </section>

      <section class="partner-projects" aria-labelledby="partner-projects-title">
        <div class="wrap">
          <h2 id="partner-projects-title">Projects &amp; sponsorships</h2>
          <div class="partner-project-grid">
            <article class="partner-project partner-project--production">
              <p class="partner-label">For businesses &amp; venues</p>
              <h3>Production and spotlights</h3>
              <p>Plan an owner interview, a behind-the-scenes feature, or coverage of a special event. Choose the filming, editing, and promotion your project needs. Paid media is a separate expense.</p>
              <a class="partner-action" href="#inquiry/production">Plan a project <span aria-hidden="true">→</span></a>
            </article>
            <article class="partner-project partner-project--sponsor">
              <p class="partner-label">For sponsors</p>
              <h3>Advertising and sponsorship</h3>
              <p>Explore a program placement, a social campaign, or an event sponsorship. Discuss placement, timing, and creative with GRL for your campaign.</p>
              <a class="partner-action" href="#inquiry/sponsorship">Explore sponsorship <span aria-hidden="true">→</span></a>
            </article>
          </div>
          <p class="partner-terms">GRL confirms partnership terms, production scope, and payment arrangements with you privately before work begins.</p>
        </div>
      </section>

      <section class="partner-work" aria-labelledby="partner-work-title">
        <div class="wrap">
          <div>
            <p class="partner-label">From GRL’s coverage</p>
            <h2 id="partner-work-title">See the work</h2>
            <p>Meet a local guitar repairer and step behind the bar with Alister King in these two GRL stories on Instagram.</p>
          </div>
          <div class="partner-story-list">
            <a class="partner-story partner-story--guitar" href="https://www.instagram.com/p/Dd7zZY7NKOb/" rel="external">Guitar Joe at the Guitar Loft <span aria-hidden="true">↗</span></a>
            <a class="partner-story partner-story--bartenders" href="https://www.instagram.com/reel/Df3BniVt2Sc/" rel="external">Alister King on Real Bartenders <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </section>
    </div>`;
  }
  const tracks = [
    ...plans.map(({ id, name }) => [id, name + " venue partnership"]),
    ["custom", "Custom venue arrangement"],
    ["production", "One-time production project"],
    ["sponsorship", "Advertising or sponsorship"],
  ];
  const profileUrl = (label) =>
    social.profiles.find((profile) => profile.label === label)?.url || "";
  function contactDestinations() {
    return (
      '<div class="contact-actions">' +
      externalButton("Message GRL on Instagram", contact.instagramMessage) +
      externalButton("Message GRL on Facebook", contact.facebookMessage, "light") +
      '</div><p class="contact-sources">Other ways to reach GRL: ' +
      external("Follow GRL on Instagram", profileUrl("Instagram")) +
      " · " +
      external("Visit the GRL Facebook page", profileUrl("Facebook")) +
      " · " +
      external(
        'Grapevine Chamber member page with “Send Email”',
        contact.chamber,
      ) +
      ".</p>"
    );
  }
  function inquiry(id) {
    const track = tracks.find((a) => a[0] === id) || tracks[0];
    return (
      header(
        "Work with GRL",
        "Start a conversation",
        "Tell us about your venue or project.",
        "rose",
      ) +
      '<div class="wrap compact"><a href="#partners" class="trail">Partnerships and services</a><div class="content-form contact-composer"><form id="inquiry-form"><label for="service">What would you like to discuss?</label><select id="service" name="service">' +
      tracks
        .map(
          ([k, n]) =>
            '<option value="' +
            k +
            '" ' +
            (k === track[0] ? "selected" : "") +
            ">" +
            n +
            "</option>",
        )
        .join("") +
      '</select><label for="business-name">Business, venue or organization</label><input id="business-name" name="business" type="text" maxlength="100" autocomplete="organization" placeholder="Your organization name" required><label for="project">What would you like GRL to know?</label><textarea name="project" id="project" maxlength="900" placeholder="Tell GRL about the audience, timing and result you have in mind." required></textarea><button class="btn" type="submit">Prepare message</button></form><aside class="contact-panel" aria-labelledby="inquiry-contact-title"><h2 class="box-title" id="inquiry-contact-title">Contact GRL</h2><p>Already have a project note or media kit? Reach GRL directly.</p>' +
      contactDestinations() +
      '<section class="composer-output" aria-labelledby="inquiry-draft-title" hidden><h2 class="box-title" id="inquiry-draft-title">Your message</h2><p>Copy this note, then open Instagram or Facebook to send it to GRL.</p><textarea id="inquiry-draft" readonly rows="10" aria-label="Prepared partnership inquiry"></textarea><div class="contact-actions"><button class="btn ink copy-message" id="copy-inquiry" type="button">Copy message</button></div><p class="composer-status" id="inquiry-status" role="status" aria-live="polite"></p></section></aside></div></div>'
    );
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

  function submitShow() {
    const directIntake = Boolean(showSubmissionURL());
    return (
      header(
        "Music guide",
        "Submit a show",
        "Send us the artist, venue and set time.",
        "rose",
      ) +
      '<div class="wrap compact"><a href="#guide" class="trail">Back to the music guide</a><div class="content-form contact-composer"><div><p class="notice">GRL reviews submissions and chooses what appears in the guide. Check every detail and include an official event, venue or artist link when one is available.</p><form id="show-submit-form"><label for="show-artist">Artist or event</label><input id="show-artist" name="artist" type="text" maxlength="120" placeholder="Artist or event name" required><label for="show-venue">Venue</label><input id="show-venue" name="venue" type="text" maxlength="120" placeholder="Venue name" required><div class="composer-fields"><label for="show-date">Date<input id="show-date" name="date" type="date" required></label><label for="show-time">Start time (Central)<input id="show-time" name="time" type="time" required></label></div><label for="show-end-time">End time (Central) <span>(optional)</span></label><input id="show-end-time" name="endTime" type="time"><label for="show-source">Official event or artist link <span>(optional)</span></label><input id="show-source" name="source" type="url" maxlength="500" inputmode="url" placeholder="https://"><label for="show-notes">Useful details <span>(optional)</span></label><textarea id="show-notes" name="notes" maxlength="900" placeholder="Cover, age policy, ticket details or a schedule note."></textarea><button class="btn" type="submit">' + (directIntake ? "Submit to GRL" : "Prepare submission") +
      '</button>' + (directIntake ? '<button type="button" class="grl-text-button" id="show-message-fallback">Prepare a direct message instead</button><p id="show-intake-status" role="status" aria-live="polite"></p>' : '') +
      '</form></div><aside class="contact-panel" aria-labelledby="show-contact-title"><h2 class="box-title" id="show-contact-title">Contact GRL</h2><p>Already have a show poster or complete listing? Send it directly to GRL.</p>' +
      contactDestinations() +
      '<section class="composer-output" aria-labelledby="show-draft-title" hidden><h2 class="box-title" id="show-draft-title">Your submission message</h2><p>Copy the event outline, then open Instagram or Facebook to send it to GRL.</p><textarea id="show-draft" readonly rows="12" aria-label="Prepared show submission"></textarea><div class="contact-actions"><button class="btn ink copy-message" id="copy-show" type="button">Copy show details</button></div><p class="composer-status" id="show-status" role="status" aria-live="polite"></p></section></aside></div></div>'
    );
  }
  function bandSubmission(id) {
    const endpoint = bandSubmissionURL();
    let artist = "";
    try { artist = decodeURIComponent(id || "").trim().slice(0, 140); } catch (_) {}
    return (
      header("Music guide", "Update a band profile", "Send Jaime the photo, links and bio you’d like GRL to use.", "rose") +
      '<div class="wrap compact"><a href="#guide" class="trail">Back to the music guide</a>' +
      '<div class="content-form contact-composer grl-band-form"><div>' +
      (endpoint ? '<p class="notice" id="band-form-note">Jaime reviews every submission. Nothing goes live automatically.</p>' +
        '<form id="band-submit-form" aria-describedby="band-form-note">' +
        '<label for="band-artist">Artist or band name</label><input id="band-artist" name="artist" type="text" required maxlength="140" value="' + esc(artist) + '">' +
        '<label for="band-official">Official band link</label><input id="band-official" name="officialUrl" type="url" required maxlength="500" inputmode="url" placeholder="https://" aria-describedby="band-official-help"><p id="band-official-help" class="grl-band-help">Your website, official artist page or public band account.</p>' +
        '<label for="band-bio">Short bio <span>(optional)</span></label><textarea id="band-bio" name="bio" maxlength="900" rows="4"></textarea>' +
        '<label for="band-listen">Listen link <span>(optional)</span></label><input id="band-listen" name="listenUrl" type="url" maxlength="500" inputmode="url" placeholder="https://">' +
        '<label for="band-site">Website link <span>(optional)</span></label><input id="band-site" name="siteUrl" type="url" maxlength="500" inputmode="url" placeholder="https://">' +
        '<fieldset class="grl-band-photo-fields"><legend>Band photo <span>(optional)</span></legend>' +
        '<p id="band-photo-rules" class="grl-band-help">Use a photo you’re allowed to share. Choose one image or give a link, not both.</p>' +
        '<label for="band-photo-url">Direct image link</label><input id="band-photo-url" name="photoUrl" type="url" maxlength="500" inputmode="url" placeholder="https://" aria-describedby="band-photo-rules">' +
        '<label for="band-photo-file">Or upload an image</label><input id="band-photo-file" name="photoUpload" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" aria-describedby="band-photo-limit"><p id="band-photo-limit" class="grl-band-help">JPG, PNG or WebP. Maximum 300 KB.</p>' +
        '<label for="band-photo-alt">Brief image description</label><input id="band-photo-alt" name="photoAlt" type="text" maxlength="180" placeholder="For visitors who can’t see the image">' +
        '<label for="band-photo-credit">Photo credit</label><input id="band-photo-credit" name="photoCredit" type="text" maxlength="120" placeholder="Photographer or rights holder"><label class="choice grl-band-photo-permission"><input name="photoPermission" type="checkbox"> <span>I own this photo or have permission for GRL to publish it.</span></label></fieldset>' +
        '<button class="btn" type="submit">Send for review</button><p class="composer-status" id="band-submit-status" role="status" aria-live="polite"></p></form>'
        : '<p class="notice">Online submissions are unavailable. Send your band name, bio, links and a photo you’re allowed to share to GRL directly.</p>') +
      '</div><aside class="contact-panel" aria-labelledby="band-contact-title"><h2 id="band-contact-title" class="box-title">Contact GRL</h2><p>Reach GRL directly about your band profile or an existing submission.</p>' +
      contactDestinations() + '</aside></div></div>'
    );
  }

  async function bandPhotoPayload(file) {
    if (file.size > maxBandPhotoBytes) throw new Error("Choose an image no larger than 300 KB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png = [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a].every((byte, i) => bytes[i] === byte);
    const webp = [0x52,0x49,0x46,0x46,0x57,0x45,0x42,0x50]
      .every((byte, i) => bytes[i + (i >= 4 ? 4 : 0)] === byte);
    const mime = jpeg ? "image/jpeg" : png ? "image/png" : webp ? "image/webp" : "";
    if (!mime || (file.type && file.type.toLowerCase() !== mime)) throw new Error("Choose a JPG, PNG or WebP image.");
    let binary = "";
    for (let cursor = 0; cursor < bytes.length; cursor += 0x8000)
      binary += String.fromCharCode(...bytes.subarray(cursor, cursor + 0x8000));
    return { mime, base64: btoa(binary) };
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
          if (url.username || url.password || !(key === "photoUrl" ? url.protocol === "https:" : /^https?:$/.test(url.protocol))) throw new Error();
        } catch (_) {
          form.elements[key].setCustomValidity(key === "photoUrl" ? "Use a direct https:// image link." : "Use a full web link beginning with https://.");
        }
      }
      if (file && payload.photoUrl) photoFile.setCustomValidity("Upload a photo or enter an image link, not both.");
      if (file && !file.size) photoFile.setCustomValidity("Choose an image file that isn’t empty.");
      if (file && file.size > maxBandPhotoBytes) photoFile.setCustomValidity("Choose an image no larger than 300 KB.");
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
      status.textContent = "Sending your profile to Jaime…";
      try {
        if (file) {
          try {
            payload.photoUpload = await bandPhotoPayload(file);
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
        pending = true;
        submit.disabled = true;
        form.setAttribute("aria-busy", "true");
        intakeStatus.textContent = "Sending your show for review…";
        try {
          await options.submit(new FormData(form));
          submittedState = snapshot;
          intakeStatus.textContent = "Received. GRL will review it before it appears in the guide.";
        } catch (_) {
          intakeStatus.textContent = "Couldn’t confirm receipt. Try again or prepare a direct message instead.";
        } finally {
          pending = false;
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
        status.textContent = "Message copied. Open Instagram or Facebook to send it to GRL.";
      } catch (_error) {
        draft.focus();
        draft.select();
        status.textContent =
          "The message is selected. Use Copy from your browser or press Command+C or Ctrl+C.";
      }
    });
  }
  function bindInquiry() {
    bindComposer(
      "inquiry-form",
      "inquiry-draft",
      "inquiry-status",
      "copy-inquiry",
      (data) => {
        const service =
            tracks.find((item) => item[0] === data.get("service"))?.[1] ||
            "Partnership or production inquiry",
          business = String(data.get("business") || "").trim(),
          project = String(data.get("project") || "").trim();
        return [
          "Hi Grapevine Rocks Live,",
          "",
          "I’d like to discuss: " + service,
          "Organization: " + business,
          "",
          project,
          "",
          "Thanks — I’d be glad to discuss timing and next steps.",
        ].join("\n");
      },
    );
  }
  function bindShowSubmission() {
    if (!document.getElementById("show-submit-form")) return;
    const endpoint = showSubmissionURL();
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
          "I’d like to submit this show for the music guide.",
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
            try { valid = /^https?:$/.test(new URL(text).protocol); } catch (_) {}
          }
          input.setCustomValidity(valid ? "" : "Use an https:// or http:// link.");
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
              notes: value(data, "notes"),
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
        "Add the public music calendar, download a copy or follow GRL for new guides and local stories.",
        "org",
      ) +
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
      '</p><p><a class="text-link" href="#guide">Browse the published music guide</a></p></section></div>'
    );
  }
  function about() {
    return (
      header(
        "Grapevine, Texas",
        "About Grapevine Rocks Live",
        "Music guides, venue coverage and original stories from around Grapevine.",
      ) +
      '<div class="wrap compact about-copy"><section><h2 class="box-title">Meet Jaime</h2><p>Jaime Paxton launched Grapevine Rocks Live in 2026 to help people find live music and discover the venues, musicians and local businesses behind it. <a href="https://www.instagram.com/reel/DcsJi0btzxQ/" rel="external noopener">Watch Jaime introduce GRL</a>.</p></section><section><h2 class="box-title">Find a show</h2><p>Browse the <a href="#guide">music guide</a> by date, artist or venue, then open a listing for its published source. Times and lineups can change, so check with the venue before heading out.</p></section><section><h2 class="box-title">Corrections and submissions</h2><p>If a listing needs a correction, message GRL on <a href="https://ig.me/m/grapevinerockslive" rel="external noopener">Instagram</a> or <a href="https://m.me/GrapevineRocksLive" rel="external noopener">Facebook</a>. Musicians and venues can also <a href="#submit">submit a show</a> for the guide.</p></section><section><h2 class="box-title">About GRL</h2><p>Grapevine Rocks Live covers local music and entertainment. The Grapevine Chamber lists the organization under Event and Entertainment Productions.</p><p>' +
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
    events,
    archive: window.GRLArchive.render,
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
  document.querySelector(".skip").addEventListener("click", (e) => {
    e.preventDefault();
    main.focus();
    main.scrollIntoView();
  });
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) closeMenu();
  });
  function render(options = {}) {
    closeMenu();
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
        artist: "guide",
        "submit-band": "guide",
        "shows-archive": "guide",
        venue: "venues",
        series: "tv",
        archive: "tv",
        business: "local",
        inquiry: "partners",
      },
      family = Object.hasOwn(families, route) ? families[route] : route;
    nav.querySelectorAll("a").forEach((a) => {
      if (a.hash === "#" + family) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (!window.GRLGuide.handles(route)) {
      main.innerHTML = Object.hasOwn(routes, route)
        ? routes[route](id)
        : missing();
      bindInquiry();
      bindShowSubmission();
      bindBandSubmission();
      bindReaders();
      window.GRLArchive.bind();
    } else {
      window.GRLGuide.render(route, id, { focus: !options.preserveFocus });
    }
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
  }
  window.addEventListener("hashchange", () => {
    render();
    main.focus({ preventScroll: true });
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) render();
  });
  function refreshPublicGuide() {
    const route = location.hash.slice(1).split("/")[0];
    // Keep navigation focus and form drafts intact when the music catalog refreshes.
    if (["partners", "inquiry", "submit-band"].includes(route)) return;
    const active = document.activeElement;
    const control =
      active &&
      main.contains(active) &&
      active.closest(
        'a, button, input, select, textarea, [contenteditable="true"]',
      );
    const refresh = () => {
      const restoreId =
        active && main.contains(active) && active.id ? active.id : "";
      render({ preserveFocus: true, preserveScroll: true });
      if (restoreId) document.getElementById(restoreId)?.focus({ preventScroll: true });
      document.getElementById("site-announcer").textContent =
        "Music guide updated";
    };
    if (control) control.addEventListener("blur", refresh, { once: true });
    else refresh();
  }
  window.addEventListener("grl:catalog-ready", refreshPublicGuide);
  window.addEventListener("grl:monetization-ready", refreshPublicGuide);
  render();
  document.documentElement.classList.add("site-ready");
})();
