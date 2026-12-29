(() => {
  "use strict";
  const guide = window.GRLGuide;
  const commercial = window.GRLCommercial;
  const status = document.getElementById("venue-lineup-status");
  const heading = document.getElementById("venue-lineup-heading");
  const list = document.getElementById("venue-lineup-shows");
  const full = document.getElementById("venue-lineup-guide");
  const venueId = new URLSearchParams(window.location.search).get("venue") || "";
  const dateFormat = new Intl.DateTimeFormat("en-US", {
    weekday: "short", month: "short", day: "numeric", timeZone: "America/Chicago",
  });
  const timeFormat = new Intl.DateTimeFormat("en-US", {
    hour: "numeric", minute: "2-digit", timeZone: "UTC",
  });
  Promise.allSettled([guide?.ready, commercial?.ready]).then(() => {
    const venue = guide?.getVenues().find(row => row.id === venueId);
    if (!venue || !commercial?.venue(venueId)) {
      status.textContent = "This venue has not enabled an embedded lineup.";
      return;
    }
    heading.textContent = venue.name;
    document.title = venue.name + " live music · Grapevine Rocks Live";
    full.href = "./#venue/" + encodeURIComponent(venueId);
    full.textContent = "More about this venue";
    for (const event of guide.upcomingForVenue(venueId).slice(0, 8)) {
      const row = document.createElement("li");
      row.style.setProperty("--issue", window.GRLPoster?.accent(event.date) || "#ffb26c");
      const title = document.createElement("a");
      title.href = "./#show/" + encodeURIComponent(event.id);
      title.textContent = event.title;
      title.target = "_blank";
      title.rel = "noopener";
      const time = document.createElement("time");
      time.dateTime = event.date + "T" + event.time;
      time.textContent = dateFormat.format(new Date(event.date + "T12:00:00Z")) +
        " · " + timeFormat.format(new Date("2000-01-01T" + event.time + "Z"));
      row.append(time, title);
      list.append(row);
    }
    if (list.children.length) {
      status.textContent = "Live music · local Grapevine times";
      list.hidden = false;
    } else {
      status.textContent = "No upcoming shows are listed here. Check the venue for its current schedule.";
    }
  });
})();
