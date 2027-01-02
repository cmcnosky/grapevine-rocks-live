(function () {
  "use strict";

  const CHECKED_DATE = "2026-11-20";
  const CALENDAR_TIMEZONE = "America/Chicago";
  const CALENDAR_DOWNLOAD = "./calendar.ics";
  const CALENDAR_SUBSCRIBE =
    "webcal://cmcnosky.github.io/grapevine-rocks-live/calendar.ics";
  const GRL_INSTAGRAM_URL = "https://www.instagram.com/grapevinerockslive/";
  const GRL_WEEKEND_URL = "https://www.instagram.com/p/Df6zjpSFMKI/";
  const GRL_WEEKEND_SOURCE = {
    label: "GRL weekend guide",
    url: GRL_WEEKEND_URL,
  };
  const TOLBERTS_SOURCE = {
    label: "Tolbert’s calendar",
    url: "https://tolbertsrestaurant.com/calendar/",
  };
  const CHEZ_SOURCE = {
    label: "Chez Fabien calendar",
    url: "https://chezfabienbistro.com/",
  };
  const PIAF_SOURCE = {
    label: "PIAF calendar",
    url: "https://piafkitchen.com/the-perch-rooftop-patio/",
  };

  function publishedEvent(data) {
    const sources = data.sources || [GRL_WEEKEND_SOURCE];
    return {
      endTime: "",
      genres: "Live music",
      cover: "Not listed",
      summary: "",
      sourceStatus:
        sources.length > 1
          ? "GRL + venue"
          : sources[0].url === GRL_WEEKEND_URL
            ? "GRL guide"
            : "Venue-published",
      sources,
      verifiedAt: CHECKED_DATE,
      ...data,
    };
  }

  const embeddedCatalog = {
    venues: [
      {
        id: "tolberts",
        name: "Tolbert’s Restaurant & Chili Parlor",
        address: "423 South Main Street, Grapevine, TX 76051",
        url: "https://tolbertsrestaurant.com/",
        description:
          "A Main Street restaurant and concert room with a published live-music calendar.",
        features: ["Live music", "Food + bar", "Main Street"],
      },
      {
        id: "willhoites",
        name: "Willhoite’s Restaurant",
        address: "432 South Main Street, Grapevine, TX 76051",
        url: "https://www.willhoites.com/",
        description:
          "A long-running Grapevine restaurant and bar whose official site advertises live music Wednesday through Sunday.",
        features: ["Live music", "Food + bar", "Late night"],
      },
      {
        id: "ajs-on-main",
        name: "AJ’s on Main",
        address: "651 South Main Street, Grapevine, TX 76051",
        url: "https://www.ajsonmaintx.com/",
        description:
          "A Main Street barbecue destination listed in the City of Grapevine’s downtown guide.",
        features: ["Barbecue", "Main Street", "Local venue"],
      },
      {
        id: "third-rail",
        name: "Third Rail at Harvest Hall",
        address: "815 South Main Street, Grapevine, TX 76051",
        url: "https://www.harvesthall.com/about",
        description:
          "Harvest Hall’s intimate event space with a year-round mix of bands, DJs, comedy and community programming.",
        features: ["Live music", "Events", "Food hall"],
      },
      {
        id: "glass-cactus",
        name: "Glass Cactus",
        address: "1501 Gaylord Trail, Grapevine, TX 76051",
        url: "https://glasscactus.gaylordtexan.com/nightlife",
        description:
          "A large lakeside nightlife venue at Gaylord Texan with live music, DJs and a dance floor.",
        features: ["Live music", "Nightlife", "21+"],
      },
      {
        id: "napolis",
        name: "Napoli’s Italian Restaurant",
        address: "309 South Main Street, Grapevine, TX 76051",
        url: "https://www.napolisgrapevine.com/",
        description:
          "A family-run Italian restaurant and bar in historic downtown Grapevine.",
        features: ["Restaurant", "Full bar", "Main Street"],
      },
      {
        id: "hop-and-sting",
        name: "Hop & Sting Brewing Co.",
        address: "906 Jean Street, Grapevine, TX 76051",
        url: "https://hopandsting.myshopify.com/pages/food-truck-schedule",
        description:
          "A Grapevine brewery and taproom whose official site lists live music among its regular events.",
        features: ["Brewery", "Live music", "Family friendly"],
      },
      {
        id: "hotel-vin-lobby",
        name: "Hotel Vin Lobby Lounge",
        address: "215 East Dallas Road, Grapevine, TX 76051",
        url: "https://www.hotelvin.com/",
        description:
          "The lobby lounge at Hotel Vin, next to Grapevine Main Station and Harvest Hall.",
        features: ["Hotel lounge", "Live music", "Downtown"],
      },
      {
        id: "rock-and-brews",
        name: "Rock & Brews Grapevine",
        address: "520 West State Highway 114, Grapevine, TX 76051",
        url: "https://www.rockandbrews.com/grapevine",
        description:
          "A rock-themed restaurant and sports bar whose official site promotes regular live music.",
        features: ["Live music", "Restaurant", "All ages"],
      },
      {
        id: "chez-fabien",
        name: "Chez Fabien Bistro",
        address: "316 South Main Street, Grapevine, TX 76051",
        url: "https://chezfabienbistro.com/",
        description:
          "A French-inspired Main Street bistro with an official live-music calendar.",
        features: ["Live music", "Bistro", "Main Street"],
      },
      {
        id: "piaf",
        name: "PIAF Kitchen + Wine + Bar",
        address: "129 South Main Street, Suite 130, Grapevine, TX 76051",
        url: "https://piafkitchen.com/the-perch-rooftop-patio/",
        description:
          "A Mediterranean restaurant whose rooftop Perch publishes a live-music calendar.",
        features: ["Live music", "Rooftop", "Main Street"],
      },
      {
        id: "grapevine-elks",
        name: "Grapevine Elks Lodge #2483",
        address: "909 Bushong Road, Grapevine, TX 76051",
        url: "https://www.grapevineelks.org/",
        description:
          "The Grapevine lodge of the Benevolent and Protective Order of Elks.",
        features: ["Lodge", "Community", "Live music"],
      },
      {
        id: "airport-cities-vfw",
        name: "Airport Cities VFW Post 10454",
        address: "221 North Main Street, Grapevine, TX 76051",
        url: "https://www.vfw10454.net/",
        description: "A VFW post and public canteen on North Main Street.",
        features: ["VFW post", "Open to public", "Live music"],
      },
      {
        id: "chill",
        name: "Chill Bar & Grill",
        address: "814 South Main Street, Grapevine, TX 76051",
        url: "https://chilldfw.com/",
        description:
          "A late-night Main Street bar and restaurant whose official site promotes DJs, live music and themed events.",
        features: ["DJ", "Karaoke", "Late night"],
      },
      {
        id: "bohemian-bull",
        name: "Bohemian Bull Grapevine",
        address: "1112 West Northwest Highway, Grapevine, TX 76051",
        url: "https://www.bohemianbull.com/index.html?draft=grapevine",
        description:
          "A neighborhood restaurant and beer garden with live-music programming.",
        features: ["Live music", "Open jam", "Restaurant"],
      },
      {
        id: "grape-vine-springs",
        name: "Grape Vine Springs Winery",
        address: "409 South Main Street, Grapevine, TX 76051",
        url: "https://www.grapevinespringswinery.com/",
        description:
          "A Main Street winery with an official calendar for upcoming events.",
        features: ["Winery", "Live music", "Main Street"],
      },
    ],
    events: [
      publishedEvent({
        id: "napolis-dathan-martin-2026-11-20",
        title: "Dathan Martin",
        artist: "Dathan Martin",
        venueId: "napolis",
        date: "2026-11-20",
        time: "15:30",
      }),
      publishedEvent({
        id: "hop-sting-bobby-falk-2026-11-20",
        title: "Bobby Falk Group",
        artist: "Bobby Falk Group",
        venueId: "hop-and-sting",
        date: "2026-11-20",
        time: "18:00",
        endTime: "21:00",
        genres: "Taps & Tracks",
        sourceStatus: "Times differ — recheck",
        sourceNote: "GRL and pianist Jeff Furgo list the Bobby Falk Group from 6 to 9 p.m. Bobby Falk lists his trio from 7 to 10 p.m. Confirm the start time with Hop & Sting.",
        sources: [
          GRL_WEEKEND_SOURCE,
          { label: "Pianist Jeff Furgo’s event", url: "https://thefurgos.com/events/" },
          { label: "Bobby Falk’s calendar", url: "https://www.bobbyfalkmusic.com/calendar" },
        ],
      }),
      publishedEvent({
        id: "third-rail-dusty-moats-2026-11-20",
        title: "Dusty Moats",
        artist: "Dusty Moats",
        venueId: "third-rail",
        date: "2026-11-20",
        time: "19:00",
        endTime: "21:00",
        sources: [
          GRL_WEEKEND_SOURCE,
          {
            label: "Harvest Hall event",
            url: "https://www.harvesthall.com/events/tarrant-county/dusty-moats--live-at-third-rail",
          },
        ],
      }),
      publishedEvent({
        id: "hotel-vin-corey-breedlove-2026-11-20",
        title: "Corey Breedlove",
        artist: "Corey Breedlove",
        venueId: "hotel-vin-lobby",
        date: "2026-11-20",
        time: "19:00",
        endTime: "22:00",
        genres: "Live in the Living Room",
      }),
      publishedEvent({
        id: "rock-brews-chasing-angels-2026-11-20",
        title: "Chasing Angels",
        artist: "Chasing Angels",
        venueId: "rock-and-brews",
        date: "2026-11-20",
        time: "19:00",
      }),
      publishedEvent({
        id: "grapevine-elks-brent-rozell-2026-11-20",
        title: "Brent Rozell & The Soulmates",
        artist: "Brent Rozell & The Soulmates",
        venueId: "grapevine-elks",
        date: "2026-11-20",
        time: "19:15",
      }),
      publishedEvent({
        id: "ajs-josh-ingram-2026-11-20",
        title: "Josh Ingram",
        artist: "Josh Ingram",
        venueId: "ajs-on-main",
        date: "2026-11-20",
        time: "19:30",
      }),
      publishedEvent({
        id: "chez-fabien-ford-nelson-2026-11-20",
        title: "Ford Nelson",
        artist: "Ford Nelson",
        venueId: "chez-fabien",
        date: "2026-11-20",
        time: "19:30",
        endTime: "22:30",
        sourceStatus: "Times differ — recheck",
        sourceNote:
          "GRL lists 7–10 PM; Chez Fabien lists 7:30–10:30 PM. The venue time is shown.",
        sources: [GRL_WEEKEND_SOURCE, CHEZ_SOURCE],
      }),
      publishedEvent({
        id: "piaf-aautumn-2026-11-20",
        title: "Aautumn",
        artist: "Aautumn",
        venueId: "piaf",
        date: "2026-11-20",
        time: "19:30",
        endTime: "22:30",
        sourceStatus: "Times differ — recheck",
        sourceNote:
          "GRL lists 7–9:30 PM; PIAF lists 7:30–10:30 PM. The venue time is shown.",
        sources: [GRL_WEEKEND_SOURCE, PIAF_SOURCE],
      }),
      publishedEvent({
        id: "vfw-dan-shinedling-2026-11-20",
        title: "Dan Shinedling",
        artist: "Dan Shinedling",
        venueId: "airport-cities-vfw",
        date: "2026-11-20",
        time: "20:00",
      }),
      publishedEvent({
        id: "tolberts-alternatives-2026-11-20",
        title: "The Alternatives",
        artist: "The Alternatives",
        venueId: "tolberts",
        date: "2026-11-20",
        time: "21:00",
        endTime: "23:59",
        genres: "Nineties • Alternative",
        summary:
          "Tolbert’s identifies The Alternatives as a nineties and alternative act.",
        sourceNote:
          "GRL rounds the end time to midnight. Tolbert’s lists 11:59 PM, the time shown here.",
        sources: [GRL_WEEKEND_SOURCE, TOLBERTS_SOURCE],
      }),
      publishedEvent({
        id: "willhoites-strangle-love-2026-11-20",
        title: "Strangle Love",
        artist: "Strangle Love",
        venueId: "willhoites",
        date: "2026-11-20",
        time: "21:00",
        endTime: "01:00",
        genres: "Monsters of Rock show",
        sourceStatus: "GRL guide — recheck",
        sourceNote:
          "GRL lists Strangle Love on both Friday and Saturday. Confirm the night with Willhoite’s.",
      }),
      publishedEvent({
        id: "chill-dj-mike-b-2026-11-20",
        title: "DJ Mike B",
        artist: "DJ Mike B",
        venueId: "chill",
        date: "2026-11-20",
        time: "22:00",
        genres: "DJ",
      }),

      publishedEvent({
        id: "third-rail-halftones-2026-11-21",
        title: "The Halftones",
        artist: "The Halftones",
        venueId: "third-rail",
        date: "2026-11-21",
        time: "19:00",
        endTime: "21:00",
        sources: [
          GRL_WEEKEND_SOURCE,
          {
            label: "Harvest Hall event",
            url: "https://www.harvesthall.com/events/tarrant-county/the-halftones--live-at-third-rail",
          },
        ],
      }),
      publishedEvent({
        id: "bohemian-bull-shannon-morales-2026-11-21",
        title: "Shannon Morales & The Max",
        artist: "Shannon Morales & The Max",
        venueId: "bohemian-bull",
        date: "2026-11-21",
        time: "19:00",
        endTime: "22:00",
      }),
      publishedEvent({
        id: "rock-brews-8-tracks-2026-11-21",
        title: "The 8 Tracks",
        artist: "The 8 Tracks",
        venueId: "rock-and-brews",
        date: "2026-11-21",
        time: "19:00",
      }),
      publishedEvent({
        id: "grape-vine-springs-road-trip-2026-11-21",
        title: "Road Trip",
        artist: "Road Trip",
        venueId: "grape-vine-springs",
        date: "2026-11-21",
        time: "19:00",
        endTime: "21:00",
        summary: "Road Trip plays the winery’s birthday party.",
        sources: [
          GRL_WEEKEND_SOURCE,
          { label: "Winery birthday party", url: "https://www.grapevinespringswinery.com/events/2026/11/21/winery-birthday-party-and-live-music-with-road-trip" },
        ],
      }),
      publishedEvent({
        id: "ajs-christian-haworth-2026-11-21",
        title: "Christian Haworth",
        artist: "Christian Haworth",
        venueId: "ajs-on-main",
        date: "2026-11-21",
        time: "19:30",
      }),
      publishedEvent({
        id: "chez-fabien-sylvester-jones-2026-11-21",
        title: "Sylvester Jones Jr.",
        artist: "Sylvester Jones Jr.",
        venueId: "chez-fabien",
        date: "2026-11-21",
        time: "19:30",
        endTime: "22:30",
        sourceStatus: "Details differ — recheck",
        sourceNote:
          "GRL lists Sylvester Jones Jr., 7–10 PM; Chez Fabien lists Sylvester Jones, 7:30–10:30 PM. The venue time is shown.",
        sources: [GRL_WEEKEND_SOURCE, CHEZ_SOURCE],
      }),
      publishedEvent({
        id: "piaf-aautumn-2026-11-21",
        title: "Aautumn",
        artist: "Aautumn",
        venueId: "piaf",
        date: "2026-11-21",
        time: "19:30",
        endTime: "22:30",
        sourceStatus: "Times differ — recheck",
        sourceNote:
          "GRL lists 7–9:30 PM; PIAF lists 7:30–10:30 PM. The venue time is shown.",
        sources: [GRL_WEEKEND_SOURCE, PIAF_SOURCE],
      }),
      publishedEvent({
        id: "vfw-jd-monson-2026-11-21",
        title: "JD Monson",
        artist: "JD Monson",
        venueId: "airport-cities-vfw",
        date: "2026-11-21",
        time: "20:00",
      }),
      publishedEvent({
        id: "tolberts-cherry-bomb-2026-11-21",
        title: "Cherry Bomb",
        artist: "Cherry Bomb",
        venueId: "tolberts",
        date: "2026-11-21",
        time: "21:00",
        endTime: "23:59",
        genres: "Women of rock tribute",
        summary:
          "Tolbert’s describes Cherry Bomb as a tribute to the women of rock.",
        sourceNote:
          "GRL rounds the end time to midnight. Tolbert’s lists 11:59 PM, the time shown here.",
        sources: [GRL_WEEKEND_SOURCE, TOLBERTS_SOURCE],
      }),
      publishedEvent({
        id: "willhoites-strangle-love-2026-11-21",
        title: "Strangle Love",
        artist: "Strangle Love",
        venueId: "willhoites",
        date: "2026-11-21",
        time: "21:00",
        endTime: "01:00",
        genres: "Monsters of Rock show",
        sourceStatus: "GRL guide — recheck",
        sourceNote:
          "GRL lists Strangle Love on both Friday and Saturday. Confirm the night with Willhoite’s.",
      }),
      publishedEvent({
        id: "chill-dj-junior-2026-11-21",
        title: "DJ Junior in the Mix",
        artist: "DJ Junior in the Mix",
        venueId: "chill",
        date: "2026-11-21",
        time: "22:00",
        genres: "DJ",
      }),

      publishedEvent({
        id: "ajs-brendon-preece-2026-11-22",
        title: "Brendon Preece",
        artist: "Brendon Preece",
        venueId: "ajs-on-main",
        date: "2026-11-22",
        time: "13:00",
      }),
      publishedEvent({
        id: "tolberts-country-dead-2026-11-22",
        title: "The Country Dead",
        artist: "The Country Dead",
        venueId: "tolberts",
        date: "2026-11-22",
        time: "14:30",
        endTime: "17:30",
        cover: "Free",
        genres: "Grateful Dead • Country",
        summary: "Tolbert’s bills The Country Dead as Grateful Dead gone country.",
        sourceStatus: "Times differ — recheck",
        sourceNote: "Tolbert’s calendar lists 2:30–5:30 p.m. Its concert poster gives a 3 p.m. start and free admission. Confirm the start time with Tolbert’s.",
        sources: [GRL_WEEKEND_SOURCE, TOLBERTS_SOURCE, { label: "Tolbert’s concert poster", url: "https://tolbertscms.com/wp-content/uploads/2026/11/TCD.jpg" }],
      }),
      publishedEvent({
        id: "bohemian-bull-blues-jam-2026-11-22",
        title: "Blues at the Bull",
        artist: "Open blues jam hosted by Mister Fantastic Blues Band",
        venueId: "bohemian-bull",
        date: "2026-11-22",
        time: "17:00",
        endTime: "20:00",
        genres: "Open blues jam",
      }),
      publishedEvent({
        id: "tolberts-jordan-whitmore-2026-11-22",
        title: "Jordan Whitmore",
        artist: "Jordan Whitmore",
        venueId: "tolberts",
        date: "2026-11-22",
        time: "19:00",
        endTime: "21:00",
        genres: "Texas songwriter • Storyteller",
        summary:
          "Tolbert’s identifies Jordan Whitmore as a Texas songwriter and storyteller.",
        sources: [GRL_WEEKEND_SOURCE, TOLBERTS_SOURCE],
      }),
      publishedEvent({
        id: "willhoites-guy-patrick-2026-11-22",
        title: "Guy Patrick",
        artist: "Guy Patrick",
        venueId: "willhoites",
        date: "2026-11-22",
        time: "19:00",
      }),
      publishedEvent({
        id: "chill-sunday-karaoke-2026-11-22",
        title: "Sunday Karaoke",
        artist: "Sing with Shag, hosted by Shannon Cobb",
        venueId: "chill",
        date: "2026-11-22",
        time: "22:00",
        genres: "Karaoke",
      }),

      publishedEvent({
        id: "tolberts-andrea-venezio-2026-11-23",
        title: "Andrea Venezio",
        artist: "Andrea Venezio",
        venueId: "tolberts",
        date: "2026-11-23",
        time: "19:00",
        endTime: "21:30",
        genres: "Acoustic solo",
        summary: "Tolbert’s lists an acoustic solo set by Andrea Venezio.",
        sources: [TOLBERTS_SOURCE],
      }),
      publishedEvent({
        id: "tolberts-chaz-marie-band-2026-11-24",
        title: "Chaz Marie Band",
        artist: "Chaz Marie Band",
        venueId: "tolberts",
        date: "2026-11-24",
        time: "19:30",
        endTime: "22:00",
        genres: "Blues • Classic rock • Soul",
        summary:
          "Tolbert’s describes Chaz Marie Band as blues, classic rock and soul.",
        sources: [TOLBERTS_SOURCE],
      }),
      publishedEvent({
        id: "tolberts-miller-jam-2026-11-25",
        title: "The Miller Jam",
        artist: "The Miller Jam",
        venueId: "tolberts",
        date: "2026-11-25",
        time: "20:00",
        endTime: "23:30",
        genres: "Annual family jam",
        summary: "Tolbert’s lists The Miller Family Annual Jam.",
        sources: [TOLBERTS_SOURCE],
      }),
      publishedEvent({
        id: "chez-fabien-michael-2026-11-26",
        title: "Michael",
        artist: "Michael",
        venueId: "chez-fabien",
        date: "2026-11-26",
        time: "19:30",
        endTime: "21:30",
        sources: [CHEZ_SOURCE],
      }),
    ],
  };

  let catalog = {
    schemaVersion: 1,
    revision: 0,
    edition: {
      startDate: "2026-11-20",
      endDate: "2026-11-26",
      label: "November 20–26, 2026",
      sourceCheckedDate: CHECKED_DATE,
    },
    venues: embeddedCatalog.venues,
    events: embeddedCatalog.events,
  };
  let catalogSource = "embedded";

  const handledRoutes = new Set([
    "guide", "venues", "venue", "show", "shows-archive", "artist",
    "artists", "saved", "map",
  ]);
  const FAVORITES_KEY = "grl-saved-music-v1";
  const VENUE_COORDINATES = Object.freeze({
    "cross-timbers": { lat:32.94702, lng:-97.07827 },
    "palace-theatre": { lat: 32.938875, lng: -97.078734 },
    "randjs-bar-and-grill": { lat: 32.9424019, lng: -97.0738677 },
    "tolberts": { lat: 32.9369971, lng: -97.0781161 },
    "willhoites": { lat: 32.9365549, lng: -97.0786849 },
    "ajs-on-main": { lat: 32.9345050, lng: -97.0781957 },
    "third-rail": { lat: 32.9331727, lng: -97.0773779 },
    "glass-cactus": { lat: 32.9595800, lng: -97.0642200 },
    "napolis": { lat: 32.9386144, lng: -97.0781224 },
    "hop-and-sting": { lat: 32.9324816, lng: -97.0747736 },
    "hotel-vin-lobby": { lat: 32.9332605, lng: -97.0769268 },
    "rock-and-brews": { lat: 32.9245148, lng: -97.0825653 },
    "chez-fabien": { lat: 32.9385088, lng: -97.0785365 },
    "piaf": { lat: 32.9402258, lng: -97.0780343 },
    "grapevine-elks": { lat: 32.9526499, lng: -97.0665300 },
    "airport-cities-vfw": { lat: 32.9422351, lng: -97.0778619 },
    "chill": { lat: 32.9329611, lng: -97.0787680 },
    "bohemian-bull": { lat: 32.9414117, lng: -97.0870453 },
    "grape-vine-springs": { lat: 32.9373570, lng: -97.0782502 },
  });
  let bandProfiles;
  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function safeURL(value) {
    if (!value) return "";
    try {
      const baseURL =
        typeof window !== "undefined" && window.location?.href
          ? window.location.href
          : "https://cmcnosky.github.io/grapevine-rocks-live/";
      const url = new URL(value, baseURL);
      return ["http:", "https:", "webcal:"].includes(url.protocol)
        ? url.href
        : "";
    } catch (error) {
      return "";
    }
  }

  function requiredString(value, field) {
    const text = typeof value === "string" ? value.trim() : "";
    if (!text) throw new TypeError(field + " must be a nonempty string.");
    return text;
  }

  function optionalString(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function strictWebURL(value, field) {
    const text = requiredString(value, field);
    let url;
    try {
      url = new URL(text);
    } catch (error) {
      throw new TypeError(field + " must be an absolute web URL.");
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new TypeError(field + " must use http or https.");
    }
    return url.href;
  }

  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
    const parsed = new Date(value + "T00:00:00Z");
    return (
      !Number.isNaN(parsed.valueOf()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  }

  function requiredDate(value, field) {
    const text = requiredString(value, field);
    if (!validDate(text)) throw new TypeError(field + " must be YYYY-MM-DD.");
    return text;
  }

  function requiredTime(value, field) {
    const text = requiredString(value, field);
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(text)) {
      throw new TypeError(field + " must be HH:MM in 24-hour time.");
    }
    return text;
  }

  function optionalTime(value, field) {
    const text = optionalString(value);
    return text ? requiredTime(text, field) : "";
  }

  function requiredId(value, field) {
    const text = requiredString(value, field);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text)) {
      throw new TypeError(field + " must be a lowercase kebab-case ID.");
    }
    return text;
  }

  // Older published shows have no status. Keep cancellations for shared
  // links and calendars, but never promote review records to public listings.
  function isPublishedShow(show) {
    return show.approved !== false && show.published !== false && show.draft !== true &&
      show.confirmed !== false && (show.status == null || show.status === "" ||
        (typeof show.status === "string" && /^(scheduled|confirmed|approved|published|cancell?ed)$/i.test(show.status)));
  }

  function normalizeCatalog(payload) {
    let input = payload;
    if (typeof input === "string") {
      try {
        input = JSON.parse(input);
      } catch (error) {
        throw new TypeError("The catalog JSON string could not be parsed.");
      }
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new TypeError("The catalog must be a JSON object.");
    }
    if (input.schemaVersion !== 1) {
      throw new TypeError("The catalog schemaVersion must be 1.");
    }
    if (!Number.isInteger(input.revision) || input.revision < 0) {
      throw new TypeError("The catalog revision must be a nonnegative integer.");
    }
    const rawEdition = input.edition;
    if (!rawEdition || typeof rawEdition !== "object" || Array.isArray(rawEdition)) {
      throw new TypeError("The catalog edition must be an object.");
    }
    const edition = {
      ...rawEdition,
      startDate: requiredDate(rawEdition.startDate, "edition.startDate"),
      endDate: requiredDate(rawEdition.endDate, "edition.endDate"),
      label: requiredString(rawEdition.label, "edition.label"),
      sourceCheckedDate: requiredDate(
        rawEdition.sourceCheckedDate,
        "edition.sourceCheckedDate",
      ),
    };
    if (edition.endDate < edition.startDate) {
      throw new TypeError("edition.endDate cannot precede edition.startDate.");
    }
    if (!Array.isArray(input.venues) || !Array.isArray(input.shows)) {
      throw new TypeError("The catalog must contain venues and shows arrays.");
    }
    const venueIds = new Set();
    const venues = input.venues.map(function (rawVenue, index) {
      const field = "venues[" + index + "]";
      if (!rawVenue || typeof rawVenue !== "object" || Array.isArray(rawVenue)) {
        throw new TypeError(field + " must be an object.");
      }
      const id = requiredId(rawVenue.id, field + ".id");
      if (venueIds.has(id)) throw new TypeError("Duplicate venue ID: " + id);
      venueIds.add(id);
      if (!Array.isArray(rawVenue.features)) {
        throw new TypeError(field + ".features must be an array.");
      }
      return {
        ...rawVenue,
        id: id,
        name: requiredString(rawVenue.name, field + ".name"),
        address: requiredString(rawVenue.address, field + ".address"),
        url: strictWebURL(rawVenue.url, field + ".url"),
        description: requiredString(
          rawVenue.description,
          field + ".description",
        ),
        features: rawVenue.features.map(function (feature, featureIndex) {
          return requiredString(
            feature,
            field + ".features[" + featureIndex + "]",
          );
        }),
      };
    });
    const showIds = new Set();
    const { shows, ...metadata } = input;
    const events = [];
    shows.forEach(function (rawShow, index) {
      const field = "shows[" + index + "]";
      if (!rawShow || typeof rawShow !== "object" || Array.isArray(rawShow)) {
        throw new TypeError(field + " must be an object.");
      }
      if (!isPublishedShow(rawShow)) return;
      const id = requiredId(rawShow.id, field + ".id");
      if (showIds.has(id)) throw new TypeError("Duplicate show ID: " + id);
      showIds.add(id);
      const venueId = requiredId(rawShow.venueId, field + ".venueId");
      if (!venueIds.has(venueId)) {
        throw new TypeError(field + ".venueId does not match a venue.");
      }
      if (!Array.isArray(rawShow.sources) || !rawShow.sources.length) {
        throw new TypeError(field + ".sources must contain at least one source.");
      }
      const sources = rawShow.sources.map(function (rawSource, sourceIndex) {
        const sourceField = field + ".sources[" + sourceIndex + "]";
        if (!rawSource || typeof rawSource !== "object" || Array.isArray(rawSource)) {
          throw new TypeError(sourceField + " must be an object.");
        }
        return {
          ...rawSource,
          label: requiredString(rawSource.label, sourceField + ".label"),
          url: strictWebURL(rawSource.url, sourceField + ".url"),
        };
      });
      const verifiedAt = optionalString(rawShow.verifiedAt);
      if (verifiedAt && !validDate(verifiedAt)) {
        throw new TypeError(field + ".verifiedAt must be YYYY-MM-DD.");
      }
      events.push({
        ...rawShow,
        id: id,
        title: requiredString(rawShow.title, field + ".title"),
        artist: requiredString(rawShow.artist, field + ".artist"),
        venueId: venueId,
        date: requiredDate(rawShow.date, field + ".date"),
        time: requiredTime(rawShow.time, field + ".time"),
        endTime: optionalTime(rawShow.endTime, field + ".endTime"),
        genres: requiredString(rawShow.genres, field + ".genres"),
        cover: requiredString(rawShow.cover, field + ".cover"),
        summary: optionalString(rawShow.summary),
        sourceStatus: /times differ/i.test(rawShow.sourceStatus) ? "Published schedule" : optionalString(rawShow.sourceStatus),
        sourceNote: /times differ/i.test(rawShow.sourceStatus) ? "" : optionalString(rawShow.sourceNote),
        verifiedAt: verifiedAt,
        sources: sources,
      });
    });
    return {
      ...metadata,
      schemaVersion: 1,
      revision: input.revision,
      edition: edition,
      venues: venues,
      events: events,
    };
  }

  function activateCatalog(nextCatalog, source) {
    catalog = nextCatalog;
    bandProfiles = undefined;
    catalogSource = source;
    if (
      typeof window.dispatchEvent === "function" &&
      typeof window.CustomEvent === "function"
    ) {
      window.dispatchEvent(
        new window.CustomEvent("grl:catalog-ready", {
          detail: { source: source, revision: nextCatalog.revision },
        }),
      );
    }
  }

  async function fetchCatalog(url, source) {
    const requestURL = new URL(url, window.location.href);
    requestURL.searchParams.set("_grl", String(Date.now()));
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 5000) : 0;
    try {
      const response = await window.fetch(requestURL.href, {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: controller?.signal,
      });
      if (!response.ok) {
        throw new Error("Catalog request failed with HTTP " + response.status + ".");
      }
      return {
        catalog: normalizeCatalog(await response.json()),
        source: source,
      };
    } finally {
      if (timer) window.clearTimeout(timer);
    }
  }

  // Save only a validated public revision, never the editor's working draft.
  // A same-tab reload during an outage must not undo a recent cancellation.
  const tabCatalogKey = "grl-public-schedule-v1";
  function rememberSchedule() {
    try {
      window.sessionStorage?.setItem(tabCatalogKey, JSON.stringify(publicCatalog()));
    } catch { /* Storage may be full or unavailable. The site copy still works. */ }
  }

  function lastTabSchedule() {
    try {
      const saved = window.sessionStorage?.getItem(tabCatalogKey);
      return saved ? normalizeCatalog(JSON.parse(saved)) : null;
    } catch { return null; }
  }

  async function loadOwnerCatalog() {
    if (
      typeof window.fetch !== "function" ||
      !window.location ||
      !/^https?:$/.test(window.location.protocol)
    ) {
      return { source: catalogSource, revision: catalog.revision };
    }
    const requests = [];
    const liveURL = safeURL(window.GRL_CATALOG_URL);
    if (liveURL) requests.push([liveURL, "live"]);
    if (catalogSource === "embedded" || !liveURL) requests.push([
      new URL("owner-content.json", window.location.href).href,
      "packaged",
    ]);
    let saved = null;
    for (const request of requests) {
      if (request[1] === "packaged" && liveURL) saved = lastTabSchedule();
      try {
        const result = await fetchCatalog(request[0], request[1]);
        if (saved && saved.revision > result.catalog.revision) continue;
        if (result.catalog.revision < catalog.revision) continue;
        if (catalogSource === "embedded" || result.catalog.revision > catalog.revision) {
          activateCatalog(result.catalog, result.source);
          if (result.source === "live") rememberSchedule();
        } else if (result.source === "live" && catalogSource !== "live") {
          catalogSource = "live";
          rememberSchedule();
        }
        return { source: catalogSource, revision: catalog.revision, stale: Boolean(liveURL && result.source !== "live") };
      } catch (error) {
        if (typeof console !== "undefined" && console.warn) {
          console.warn("GRL catalog source unavailable; trying fallback.", error);
        }
      }
    }
    if (saved && saved.revision > catalog.revision) activateCatalog(saved, "session");
    return { source: catalogSource, revision: catalog.revision, stale: true };
  }

  function directionsURL(address) {
    return (
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(address)
    );
  }

  function calendarSubscribeURL() {
    const override = safeURL(window.GRL_FEED_URL);
    if (!override) return CALENDAR_SUBSCRIBE;
    return override.replace(/^https?:/i, "webcal:");
  }

  function getVenue(venueId) {
    return catalog.venues.find(function (venue) {
      return venue.id === venueId;
    });
  }

  // Jaime's public guide order is deliberate, not an alphabetical accident:
  // the three GRL partners lead, independent venues follow alphabetically, and
  // Chill closes the list. Keep this local to the public guide so chronological
  // source data can still drive countdowns, live-state checks, and next-show logic.
  const PARTNER_VENUE_ORDER = new Map([
    ["tolberts", 0],
    ["ajs-on-main", 1],
    ["willhoites", 2],
  ]);

  function venueDisplayRank(venue) {
    if (!venue) return 200;
    if (PARTNER_VENUE_ORDER.has(venue.id)) return PARTNER_VENUE_ORDER.get(venue.id);
    if (venue.id === "chill") return 300;
    return 100;
  }

  function compareVenuePriority(a, b) {
    return venueDisplayRank(a) - venueDisplayRank(b) ||
      String(a?.name || "").localeCompare(String(b?.name || ""), "en", { sensitivity: "base" }) ||
      String(a?.id || "").localeCompare(String(b?.id || ""));
  }

  function compareEventsWithinDate(a, b) {
    return compareVenuePriority(getVenue(a.venueId), getVenue(b.venueId)) ||
      String(a.time || "").localeCompare(String(b.time || "")) ||
      String(a.title || a.artist || "").localeCompare(String(b.title || b.artist || ""), "en", { sensitivity: "base" }) ||
      String(a.id || "").localeCompare(String(b.id || ""));
  }

  function compareGuideEvents(a, b) {
    return String(a.date || "").localeCompare(String(b.date || "")) || compareEventsWithinDate(a, b);
  }

  function ticketAction(event) {
    if (cancelled(event) || hasEnded(event, chicagoTimeKey())) return "";
    const url = window.GRLCommercial?.ticket(event.id);
    return url ? '<a class="grl-ticket-action" target="_blank" rel="noopener noreferrer" href="' +
      escapeHTML(url) + '" aria-label="View tickets for ' + escapeHTML(event.title) + '">View tickets</a>' : "";
  }

  function admissionText(event) {
    return !cancelled(event) && !hasEnded(event, chicagoTimeKey()) &&
      window.GRLCommercial?.closedSales(event.id) || event.cover;
  }

  function sponsorPlacement(today) {
    const sponsor = window.GRLCommercial?.sponsor(today);
    if (!sponsor) return "";
    return '<aside class="wrap grl-sponsor-wrap" aria-label="Paid advertisement"><div class="grl-sponsor"><div>' +
      '<span class="grl-paid-label">Paid advertisement</span><strong>' + escapeHTML(sponsor.name) + '</strong><p>' +
      escapeHTML(sponsor.text) + '</p></div><a href="' + escapeHTML(sponsor.url) +
      '" target="_blank" rel="noopener noreferrer sponsored">View offer</a></div></aside>';
  }

  function featuredPlacements(events) {
    const today = chicagoDateKey();
    const featured = events.filter(event => !cancelled(event) &&
      window.GRLCommercial?.featured(event.id, today)).slice(0, 3);
    if (!featured.length) return "";
    return '<aside class="grl-paid-feature" aria-label="Paid show features">' +
      '<span class="grl-paid-label">Paid advertisement</span><h2>Featured shows</h2><ul>' +
      featured.map(event => '<li><a href="#show/' + encodeURIComponent(event.id) + '">' +
        escapeHTML(event.title) + '</a><time datetime="' + escapeHTML(event.date + "T" + event.time) +
        '">' + escapeHTML(formatDate(event.date) + " · ") + startedTimeMarkup(event, formatTime(event.time)) + '</time>' + liveNowMarkup(event) +
        ticketAction(event) + '</li>').join("") + '</ul></aside>';
  }

  function venueUpgrade(venue) {
    const upgrade = window.GRLCommercial?.venue(venue.id);
    if (!upgrade) return "";
    return '<aside class="grl-venue-extra" aria-label="Paid venue feature"><div><span class="grl-paid-label">Paid venue feature</span>' +
      (upgrade.text ? '<p>' + escapeHTML(upgrade.text) + '</p>' : '') +
      '<div class="grl-venue-extra-actions">' +
      (upgrade.reserveUrl ? '<a href="' + escapeHTML(upgrade.reserveUrl) +
        '" target="_blank" rel="noopener noreferrer sponsored">Reservations</a>' : '') +
      '<a href="venue-lineup.html?venue=' + encodeURIComponent(venue.id) + '">View compact lineup</a></div></div>' +
      (upgrade.imageUrl ? '<img src="' + escapeHTML(upgrade.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') +
      '</aside>';
  }

  function upcomingForVenue(venueId) {
    const local = chicagoTimeKey();
    return publicEvents().filter(event => event.venueId === venueId && isVerified(event, local) && !hasEnded(event, local));
  }

  function defaultSummary(event, venue) {
    if (!venue) return event.title + " in Grapevine.";
    return event.title + " at " + venue.name.replace(/[.!?]+$/, "") + ".";
  }

  function publicEvents() {
    return catalog.events.slice().sort(function (a, b) {
      return (a.date + "T" + a.time).localeCompare(b.date + "T" + b.time);
    });
  }

  function formatDate(date, includeYear) {
    const parsed = new Date(date + "T12:00:00Z");
    if (Number.isNaN(parsed.valueOf())) return date;
    return new Intl.DateTimeFormat("en-US", {
      timeZone: CALENDAR_TIMEZONE,
      weekday: "short",
      month: "short",
      day: "numeric",
      year: includeYear ? "numeric" : undefined,
    }).format(parsed);
  }

  function formatTime(time) {
    if (!time) return "Time TBA";
    const parts = time.split(":").map(Number);
    const parsed = new Date(Date.UTC(2000, 0, 1, parts[0], parts[1]));
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      hour: "numeric",
      minute: "2-digit",
    }).format(parsed);
  }

  const chicagoClock = new Intl.DateTimeFormat("en-US", {
    timeZone: CALENDAR_TIMEZONE,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });

  function chicagoTimeKey(now = new Date()) {
    const values = Object.fromEntries(chicagoClock.formatToParts(now)
      .filter(part => part.type !== "literal")
      .map(part => [part.type, part.value]));
    return { date: values.year + "-" + values.month + "-" + values.day,
      time: values.hour + ":" + values.minute };
  }

  function chicagoDateKey(now) {
    return chicagoTimeKey(now).date;
  }

  function cancelled(event) {
    return /^cancelled$|^canceled$/i.test(event.status || "");
  }

  function hasEnded(event, local) {
    if (!event.endTime) return event.date < local.date;
    const endDate = minutes(event.endTime) <= minutes(event.time)
      ? nextDate(event.date) : event.date;
    return endDate + "T" + event.endTime <= local.date + "T" + local.time;
  }

  function isVerified(event, local) {
    const checked = event.verifiedAt || catalog.edition.sourceCheckedDate;
    return !cancelled(event) && isPublishedShow(event) &&
      validDate(checked) && checked <= local.date && eventSources(event).length > 0;
  }

  function getHomeSchedule() {
    const local = chicagoTimeKey();
    const edition = catalog.edition;
    const verified = publicEvents().filter(event => isVerified(event, local) && !hasEnded(event, local));
    return {
      local,
      tonight: verified.filter(event => event.date <= local.date),
      next: verified.filter(event => event.date > local.date),
      dateCovered: edition.startDate <= local.date && edition.endDate >= local.date,
    };
  }

  function liveEndKey(event, local) {
    if (event.endTime) {
      const endDate = minutes(event.endTime) <= minutes(event.time) ? nextDate(event.date) : event.date;
      return endDate + "T" + event.endTime;
    }
    // When a source omits the end time, use a short display window without
    // presenting the inferred limit as an event time.
    const startMinutes = minutes(event.time);
    const limitMinutes = Math.min(startMinutes + 60, 24 * 60);
    const limitKey = limitMinutes === 24 * 60
      ? nextDate(event.date) + "T00:00"
      : event.date + "T" + String(Math.floor(limitMinutes / 60)).padStart(2, "0") + ":" +
        String(limitMinutes % 60).padStart(2, "0");
    const startKey = event.date + "T" + event.time;
    const nextAtVenue = publicEvents().find(candidate => candidate.id !== event.id &&
      candidate.venueId === event.venueId && candidate.time && !cancelled(candidate) &&
      isVerified(candidate, local) && candidate.date + "T" + candidate.time > startKey &&
      candidate.date + "T" + candidate.time < limitKey);
    return nextAtVenue ? nextAtVenue.date + "T" + nextAtVenue.time : limitKey;
  }

  function isPlayingNow(event, local = chicagoTimeKey()) {
    if (!event.time || event.date > local.date || (!event.endTime && event.date < local.date) ||
        cancelled(event) || !isVerified(event, local)) return false;
    const startKey = event.date + "T" + event.time;
    const nowKey = local.date + "T" + local.time;
    return startKey <= nowKey && nowKey < liveEndKey(event, local);
  }

  function startedTimeMarkup(event, label, local = chicagoTimeKey(), options = {}) {
    const eligible = !options.historical && !options.continuingOvernight &&
      !cancelled(event) && Boolean(event.time) && event.date >= local.date;
    const started = eligible && event.date === local.date && event.time <= local.time;
    return '<span class="grl-start-time' + (started ? ' grl-time-started' : '') + '"' +
      (eligible ? ' data-grl-start-date="' + escapeHTML(event.date) + '" data-grl-start-time="' +
        escapeHTML(event.time) + '"' : '') + '>' + (options.html || escapeHTML(label)) + '</span>';
  }

  function liveNowMarkup(event, local = chicagoTimeKey()) {
    if (cancelled(event) || !event.time || !isVerified(event, local)) return "";
    const playing = isPlayingNow(event, local);
    return '<span class="grl-live-now" data-grl-live-event="' + escapeHTML(event.id) + '"' +
      (playing ? '' : ' hidden') + '><span class="grl-live-dot" aria-hidden="true"></span>' +
      '<span>Live now</span></span>';
  }

  function refreshTimeStates(now = new Date()) {
    if (typeof document === "undefined") return;
    const local = chicagoTimeKey(now);
    document.querySelectorAll("[data-grl-start-date][data-grl-start-time]").forEach(node => {
      node.classList.toggle("grl-time-started", node.dataset.grlStartDate === local.date &&
        node.dataset.grlStartTime <= local.time);
    });
    const events = new Map(catalog.events.map(event => [event.id, event]));
    document.querySelectorAll("[data-grl-live-event]").forEach(node => {
      const playing = isPlayingNow(events.get(node.dataset.grlLiveEvent) || {}, local);
      node.hidden = !playing;
      node.closest(".grl-event-row, .grl-tonight-list li")?.classList.toggle("is-playing", playing);
    });
  }

  function playingNowEvents(local = chicagoTimeKey()) {
    return publicEvents().filter(event => isPlayingNow(event, local));
  }

  function weekendDates(date) {
    const day = new Date(date + "T12:00:00Z").getUTCDay();
    // Sunday is the final day of the weekend that began two days earlier.
    // Monday through Thursday point to the coming Friday.
    const fridayOffset = day === 0 ? -2 : 5 - day;
    let friday = date;
    if (fridayOffset > 0) {
      for (let index = 0; index < fridayOffset; index += 1) friday = nextDate(friday);
    } else if (fridayOffset < 0) {
      const parts = date.split("-").map(Number);
      const prior = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + fridayOffset));
      friday = prior.toISOString().slice(0, 10);
    }
    return [friday, nextDate(friday), nextDate(nextDate(friday))];
  }

  function weekEnd(date) {
    const d = new Date(date+"T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + (7-d.getUTCDay())%7);
    return d.toISOString().slice(0,10);
  }
  function flags(e) {
    const note = [e.cover,e.summary,e.title,e.genres].join(" ");
    const labels = [];
    if(/\bVIP tickets? required/i.test(e.cover || ""))labels.push("VIP tickets required");
    else if(e.venueId==="palace-theatre" || /tickets? required|ticketed event|advance tickets only/i.test(note))labels.push("Tickets required");
    if(/\b21\s*\+|\b21 and (?:over|up|older)/i.test(note)) labels.push("21+");
    if(/\bno live music\b/i.test(note))labels.push("No live music");
    return labels.map(label=>'<b class="ed-flag">'+label+'</b>').join("");
  }
  function scheduleNotes(mode,venueId="",date=""){
    const d=chicagoDateKey(),weekend=weekendDates(d);
    return (catalog.edition.notices||[]).filter(n=>n.date>=d&&(!date||n.date===date)&&(!venueId||venueId===n.venueId)&&getVenue(n.venueId)&&
      (mode==="upcoming"||mode==="week"&&n.date<=weekEnd(d)||mode==="weekend"&&weekend.includes(n.date)||mode==="tonight"&&n.date===d||mode==="tomorrow"&&n.date===nextDate(d)));
  }
  function notices(mode,venueId="",date=""){
    return renderNotes(scheduleNotes(mode,venueId,date));
  }
  function renderNotes(rows, grouped=false) {
    return rows.length?'<aside class="ed-notes" aria-label="Schedule exceptions">'+rows.map(n=>'<span>'+(grouped?'':'<time>'+escapeHTML(formatDate(n.date))+'</time> ')+'<a href="#venue/'+encodeURIComponent(n.venueId)+'">'+escapeHTML(compactVenueName(getVenue(n.venueId).name))+'</a> · <b>'+escapeHTML(n.title)+'</b></span>').join("")+'</aside>':"";
  }
  function discoveryEvents(mode) {
    const local = chicagoTimeKey();
    const upcoming = publicEvents().filter(event => !cancelled(event) && isVerified(event, local) && !hasEnded(event, local));
    if(mode==="week")return upcoming.filter(e=>e.date<=weekEnd(local.date));
    if (mode === "now") return upcoming.filter(event => isPlayingNow(event, local));
    if (mode === "tonight") return upcoming.filter(event => event.date <= local.date);
    if (mode === "tomorrow") {
      const tomorrow = nextDate(local.date);
      return upcoming.filter(event => event.date === tomorrow);
    }
    if (mode === "weekend") {
      const dates = new Set(weekendDates(local.date));
      return upcoming.filter(event => dates.has(event.date));
    }
    return upcoming;
  }

  function discoveryNav(activeMode = "upcoming") {
    const items = [
      ["now", "Now", discoveryEvents("now").length],
      ["tonight", "Tonight", discoveryEvents("tonight").length],
      ["week", "This week", discoveryEvents("week").length],
      ["tomorrow", "Tomorrow", discoveryEvents("tomorrow").length],
      ["weekend", "Weekend", discoveryEvents("weekend").length],
    ];
    return '<nav class="grl-discovery-nav" aria-label="Browse shows by time" data-grl-discovery>' +
      items.map(function (item) {
        const href = item[0] === "week" ? "#guide" : "#guide/" + item[0];
        return '<a class="' + (activeMode === item[0] ? 'is-active' : '') + '" href="' + href +
          '" data-grl-view="' + item[0] + '"' + (activeMode === item[0] ? ' aria-current="page"' : '') +
          '><span>' + (item[0] === "now" ? '<span class="grl-time-prefix">Playing </span>' : item[0] === "weekend" ? '<span class="grl-time-prefix">This </span>' : '') + escapeHTML(item[1]) + '</span><strong>' + item[2] + '</strong></a>';
      }).join("") +
      '<a class="' + (activeMode === "upcoming" ? 'is-active' : '') + '" href="#guide/all" data-grl-view="upcoming"' +
      (activeMode === "upcoming" ? ' aria-current="page"' : '') + '><span>All dates</span><strong>' +
      discoveryEvents("upcoming").length + '</strong></a></nav>';
  }

  function nowStatusPanel() {
    const local = chicagoTimeKey();
    const live = playingNowEvents(local);
    const next = discoveryEvents("tonight").find(event => event.date === local.date && event.time > local.time);
    if (!live.length && !next) {
      return '<aside class="grl-now-panel is-quiet" aria-label="Playing now"><span class="grl-live-dot" aria-hidden="true"></span>' +
        '<div><strong>No confirmed show is playing right now.</strong><span>Open Tonight or This weekend for the next lineup.</span></div></aside>';
    }
    if (!live.length) {
      const venue = getVenue(next.venueId);
      return '<aside class="grl-now-panel is-next" aria-label="Next show tonight"><span class="grl-live-dot" aria-hidden="true"></span>' +
        '<div><span>Next tonight · ' + escapeHTML(formatTime(next.time)) + '</span><strong><a href="#show/' +
        encodeURIComponent(next.id) + '">' + escapeHTML(next.title) + '</a></strong><span>' +
        escapeHTML(venue?.name || "Venue TBA") + '</span></div></aside>';
    }
    return '<aside class="grl-now-panel" aria-label="Playing now"><span class="grl-live-dot" aria-hidden="true"></span>' +
      '<div><span>Playing now</span><strong>' + live.map(event => '<a href="#show/' + encodeURIComponent(event.id) + '">' +
        escapeHTML(event.title) + '</a>').join(' <span aria-hidden="true">·</span> ') + '</strong><span>' +
      escapeHTML(live.map(event => getVenue(event.venueId)?.name || "Venue TBA").join(" · ")) + '</span></div></aside>';
  }

  function partnerBadge(venue) {
    return venue?.partner === true
      ? ' <span class="grl-partner-badge">GRL Partner</span>'
      : "";
  }

  function mapAddress(venue, className, splitLocality = false) {
    if (!venue?.address) return "";
    const address = venue.address;
    const parts = splitLocality && address.match(/^(.+),\s*([^,]+,\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?)$/);
    let label = escapeHTML(address);
    if (className === "grl-row-address") {
      label = label.replace(/(,\s*Grapevine,\s*TX\s+\d{5}(?:-\d{4})?)$/i, '<span class="grl-locality">$1</span>');
    }
    if (parts) {
      label = escapeHTML(parts[1]);
      if (!/^Grapevine,\s*TX\s/i.test(parts[2])) {
        label = '<span class="grl-address-street">' + label + '</span><span class="sr">,</span> ' +
          '<span class="grl-address-city">' + escapeHTML(parts[2]) + '</span>';
      }
    }
    return '<a class="' + className + '" href="' + escapeHTML(directionsURL(address)) +
      '" target="_blank" rel="noreferrer" aria-label="Get directions to ' + escapeHTML(venue.name) +
      ': ' + escapeHTML(address) + '">' + label + '</a>';
  }

  function editionState() {
    const today = chicagoDateKey();
    const edition = catalog.edition;
    if (today < edition.startDate) {
      return {
        key: "upcoming",
        label: "Upcoming edition",
        note:
          "This edition begins " + formatDate(edition.startDate, true) + ".",
      };
    }
    if (today > edition.endDate) {
      return {
        key: "archive",
        label: "Edition archive",
        note: "This dated edition has ended. Listings remain available as an archive.",
      };
    }
    return {
      key: "current",
      label: "Current edition",
      note: "Schedules can change. Open any listing for its published sources.",
    };
  }

  function eventSources(event) {
    return (Array.isArray(event.sources) ? event.sources : [])
      .map(function (source) {
        return {
          label: String(source.label || "Source"),
          url: safeURL(source.url),
        };
      })
      .filter(function (source) {
        return source.url;
      });
  }

  function artistKey(name) {
    return optionalString(name).normalize("NFKC").replace(/\s+/g, " ").toLocaleLowerCase("en-US");
  }

  function artistFavoriteId(name) {
    return optionalString(name)
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLocaleLowerCase("en-US")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function emptyFavorites() {
    return { artists: [], venues: [], shows: [] };
  }

  let tabFavorites = null;
  function readFavorites() {
    if (tabFavorites) return clone(tabFavorites);
    try {
      if (typeof window === "undefined" || !window.localStorage) return emptyFavorites();
      const parsed = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) || "null");
      if (!parsed || typeof parsed !== "object") return emptyFavorites();
      return {
        artists: Array.isArray(parsed.artists) ? [...new Set(parsed.artists.filter(value => typeof value === "string" && value))] : [],
        venues: Array.isArray(parsed.venues) ? [...new Set(parsed.venues.filter(value => typeof value === "string" && value))] : [],
        shows: Array.isArray(parsed.shows) ? [...new Set(parsed.shows.filter(value => typeof value === "string" && value))] : [],
      };
    } catch (_) {
      return emptyFavorites();
    }
  }

  function writeFavorites(favorites) {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
      tabFavorites = null;
    } catch (_) {
      tabFavorites = clone(favorites);
      const status = document.getElementById("site-announcer");
      if (status) status.textContent = "Storage is unavailable. Saved music lasts until this tab reloads.";
    }
  }

  function favoriteCollection(kind) {
    return kind === "artist" ? "artists" : kind === "venue" ? "venues" : kind === "show" ? "shows" : "";
  }

  function isFavorite(kind, id, favorites = readFavorites()) {
    const collection = favoriteCollection(kind);
    return Boolean(collection && favorites[collection].includes(id));
  }

  function favoriteButton(kind, id, label, compact = false) {
    const saved = isFavorite(kind, id);
    const noun = kind === "artist" ? "artist" : kind === "venue" ? "venue" : "show";
    return '<button class="grl-save-button' + (compact ? ' grl-save-button--compact' : '') +
      (saved ? ' is-saved' : '') + '" type="button" data-grl-action="favorite" data-grl-favorite-kind="' +
      escapeHTML(kind) + '" data-grl-favorite-id="' + escapeHTML(id) + '" data-grl-favorite-label="' +
      escapeHTML(label) + '" aria-pressed="' + String(saved) + '" aria-label="' +
      escapeHTML((saved ? "Remove " : "Save ") + label + " " + noun) + '">' +
      '<svg class="grl-save-star" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M12 1.7 15 8.3 22.4 9.1 16.9 14.2 18.5 21.6 12 17.8 5.5 21.6 7.1 14.2 1.6 9.1 9 8.3Z"/></svg>' +
      '<span class="grl-save-label">' + (saved ? 'Saved' : 'Save') + '</span></button>';
  }

  function artistWebURL(value, httpsOnly = false) {
    if (!value) return "";
    try {
      const url = new URL(value);
      return !url.username && !url.password && (httpsOnly ? url.protocol === "https:" : /^https?:$/.test(url.protocol))
        ? url.href : "";
    } catch (_) { return ""; }
  }

  function getBandProfile(artist) {
    if (!bandProfiles) {
      bandProfiles = new Map();
      function include(name, entry, authoritative = false) {
        const key = artistKey(name);
        if (!key || !entry || typeof entry !== "object" || entry.approved === false ||
            (entry.status && !/^(approved|published)$/i.test(entry.status))) return;
        const bio = optionalString(entry.bio);
        const listenUrl = artistWebURL(entry.listenUrl);
        const siteUrl = artistWebURL(entry.siteUrl);
        const officialUrl = artistWebURL(entry.officialUrl);
        const photoUrl = artistWebURL(entry.photoUrl, true);
        const photoAlt = optionalString(entry.photoAlt);
        const photoCredit = optionalString(entry.photoCredit);
        const photo = photoUrl && photoAlt ? { src: photoUrl, alt: photoAlt, credit: photoCredit } : null;
        if (!bio && !listenUrl && !siteUrl && !officialUrl && !photo) return;
        const previous = authoritative ? null : bandProfiles.get(key);
        bandProfiles.set(key, {
          artist: optionalString(name),
          bio: bio || previous?.bio || "",
          listenUrl: listenUrl || previous?.listenUrl || "",
          siteUrl: siteUrl || previous?.siteUrl || "",
          officialUrl: officialUrl || previous?.officialUrl || "",
          photo: photo || previous?.photo || null,
        });
      }
      for (const event of publicEvents()) {
        if (event.artistProfile && typeof event.artistProfile === "object") include(event.artist, event.artistProfile);
        else include(event.artist, {
          bio: event.artistBio, listenUrl: event.artistListenUrl || event.listenUrl, siteUrl: event.artistSiteUrl,
          photoUrl: event.artistPhotoUrl, photoAlt: event.artistPhotoAlt, photoCredit: event.artistPhotoCredit,
        });
      }
      for (const entry of Array.isArray(catalog.bandProfiles) ? catalog.bandProfiles : [])
        include(entry?.artist, entry, true);
    }
    return bandProfiles.get(artistKey(artist));
  }

  function artistRoute(artist, route = "artist") {
    try { return "#" + route + "/" + encodeURIComponent(artist); } catch (_) { return "#" + route; }
  }

  function artistLink(profile, label) {
    return '<a class="grl-artist-link" href="' + escapeHTML(artistRoute(profile.artist)) + '">' +
      escapeHTML(label || profile.artist) + '</a>';
  }

  function listingPhoto(kind, record) {
    if (!record) return null;
    const updated = window.GRLManagedPhoto?.(kind, record);
    if (updated) return updated;
    const custom = record.photo;
    if (custom && typeof custom === "object" && typeof custom.src === "string" &&
        /^https:\/\//i.test(custom.src) && safeURL(custom.src) &&
        typeof custom.source === "string" && /^https:\/\//i.test(custom.source) && safeURL(custom.source) && custom.credit && custom.alt) {
      return { src: safeURL(custom.src), source: safeURL(custom.source),
        credit: String(custom.credit), alt: String(custom.alt) };
    }
    if (kind === "artists") {
      const approved = getBandProfile(record.artist);
      if (approved?.photo) return approved.photo;
    }
    const collection = window.GRLPhotos?.[kind];
    const key = kind === "artists" ? record.artist : record.id;
    if (collection && Object.hasOwn(collection, key)) return collection[key];
    if (kind === "artists" && collection && record.artist) {
      // Calendar feeds vary capitalization and "and" versus "&". Require
      // an exact match after that normalization. Never match a partial name.
      const indexKey = artist => artistKey(artist).replace(/ & /g, " and ");
      const lookup = indexKey(record.artist);
      const match = Object.keys(collection).find(artist => indexKey(artist) === lookup);
      if (match) return collection[match];
    }
    return null;
  }

  function photoHeader(baseClass, photo) {
    if (!photo) return '<header class="' + baseClass + '">';
    let sizing = "";
    if (photo.width > 0 && photo.height > 0 && Number.isInteger(photo.width) && Number.isInteger(photo.height)) {
      sizing = ' style="--photo-ratio:' + (photo.width / photo.height).toFixed(5) +
        ';--photo-width:' + photo.width + 'px"';
    }
    return '<header class="' + baseClass + ' with-photo"' + sizing + '>';
  }

  function photoImage(photo, small, surface = "detail", altOverride) {
    const frame = photo.framing?.[surface] || {};
    const position = frame.position || photo.position;
    const customFocus = (small || surface === "panel") && /^\d{1,3}% \d{1,3}%$/.test(position || "")
      ? ' style="object-position:' + position + '"' : "";
    const fitClass = small && (frame.fit === "contain" || !photo.thumb)
      ? ' class="grl-photo-fit-contain"' : "";
    const width = photo.width;
    const height = photo.height;
    const dimensions = Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0
      ? ' width="' + width + '" height="' + height + '"' : "";
    const hasSmallerFile = small && photo.thumb && photo.thumbWidth > 0 && photo.thumbWidth < width;
    const sizes = surface === "directory" ? "auto, (max-width: 760px) 94vw, 37rem"
      : "auto, (max-width: 760px) 94vw, 22rem";
    const candidates = hasSmallerFile
      ? ' srcset="' + escapeHTML(photo.thumb) + ' ' + photo.thumbWidth + 'w, ' +
        escapeHTML(photo.src) + ' ' + width + 'w" sizes="' + sizes + '"' : "";
    return '<img loading="' + (surface === "detail" || surface === "panel" ? "eager" : "lazy") +
      '" decoding="async" referrerpolicy="no-referrer" src="' +
      escapeHTML(hasSmallerFile ? photo.thumb : photo.src) + '" alt="' +
      escapeHTML(typeof altOverride === "string" ? altOverride : photo.alt) +
      '" data-photo-grade="' + escapeHTML(photo.grade || "daylight") + '"' +
      dimensions + candidates + fitClass + customFocus + '>';
  }

  function creditedPhoto(photo, className, surface = "detail") {
    if (!photo) return "";
    return '<figure class="grl-photo ' + className + '">' + photoImage(photo, false, surface) +
      '<figcaption>' + (photo.credit ? (photo.source ? '<a class="grl-credit" href="' + escapeHTML(safeURL(photo.source)) +
        '" target="_blank" rel="noreferrer">' + escapeHTML(photo.credit) + '</a>' :
        '<span class="grl-credit">' + escapeHTML(photo.credit) + '</span>') : '') +
      '<a class="grl-full-photo" href="' + escapeHTML(photo.src) + '" target="_blank" rel="noreferrer">Open image</a>' +
      (photo.license && photo.licenseUrl ? '<a href="' + escapeHTML(safeURL(photo.licenseUrl)) + '" target="_blank" rel="noreferrer">' + escapeHTML(photo.license) + '</a>' : '') + '</figcaption></figure>';
  }

  function listingImages(artist, room, event, venue) {
    if (!artist && !room) return "";
    const layout = artist && room ? " paired" : artist ? " solo-artist" : "";
    return '<div class="grl-listing-images' + layout + '">' +
      (artist ? '<figure class="artist-shot"><a href="#show/' + encodeURIComponent(event.id) +
        '" aria-label="Show details for ' + escapeHTML(event.title) + '">' + photoImage(artist, true, "listing") + '</a></figure>' : '') +
      (room ? '<figure class="venue-shot"><a href="#venue/' + encodeURIComponent(venue.id) +
        '" aria-label="Venue: ' + escapeHTML(venue.name) + '">' + photoImage(room, true, "listing") +
        '<span class="grl-room-label">Venue</span></a></figure>' : '') + '</div>';
  }

  // A shared program name (for example, "Karaoke") cannot identify its host.
  // Match those bookings by room and bill, and keep approved uploads first.
  function showMedia(event, historical = false) {
    const library = window.GRLShowMedia;
    const name = artistKey(event.artist);
    const performer = library?.artists?.[library?.aliases?.[name] || name];
    const billing = library?.programs?.[event.venueId + "/" + artistKey(event.title)];
    // A recurring show's flyer or audience is not a performer portrait.
    // Keep the program's links even if another source supplies the image.
    const matches = entry => entry?.eventId && entry.eventId !== event.id ? null : entry;
    const program = matches(billing);
    const act = matches(performer);
    const identified = act && !act.artwork && !act.venuePhoto ? act : null;
    const host = program?.performerPhoto || program?.archive ? program : null;
    const room = event.venueId && getVenue(event.venueId);
    const venueImage = room && listingPhoto("venues", room);
    const roomPhoto = window.GRLPhotos?.venues?.[event.venueId];
    const approved = listingPhoto("artists", event);
    // The scout can only fill a gap for this exact booking. IDs may be reused
    // when a venue changes the performer. Never carry a match across edits.
    const found = window.GRLPerformerMatches?.[event.id];
    const discovered = found && found.artist === name && found.venueId === event.venueId &&
      found.date === event.date && found.time === event.time ? found.photo : null;
    const promo = matches(library?.eventPhotos?.[event.venueId + "/" + name]);
    const choices = [approved, identified?.photo, window.GRLPhotos?.artists?.[identified?.archive],
      host?.photo, window.GRLPhotos?.artists?.[host?.archive], promo, discovered];
    const photo = choices.find(image => image?.src && ![venueImage, roomPhoto].some(v =>
      v && (image.src === v.src || image.src === v.thumb)) &&
      !(image.width && image.height && Math.max(image.width, image.height) < 400));
    const profile = getBandProfile(event.artist);
    let links = {
      ...program?.links, ...act?.links,
      ...(profile?.siteUrl || profile?.officialUrl ? { Website: profile.siteUrl || profile.officialUrl } : {}),
    };
    const listen = artistWebURL(event.listenUrl || event.artistListenUrl || profile?.listenUrl);
    if (listen) links[/instagram\.com\/.+reel\/|instagram\.com\/reel\//i.test(listen) ? "Live clip" : "Listen"] = listen;
    if (historical && !photo) {
      links = Object.fromEntries(Object.entries(links).filter(([label]) => !/^Venue/i.test(label)));
      // Prefer an attached clip or an artist's own page. An edition is a
      // source for a listing, never evidence of a performance by this act.
      const instagramPost = value => /^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(?:p|reel)\/[\w-]+\/?(?:[?#].*)?$/i.test(artistWebURL(value));
      const attached = [event.coverageUrl, ...(Array.isArray(event.mediaLinks) ? event.mediaLinks.map(m => m?.url) : [])];
      const post = attached.find(instagramPost);
      if (post) links = { "View post on Instagram": post, ...links };
      else if (!Object.values(links).some(url => artistWebURL(url))) {
        const source = eventSources(event).find(item => instagramPost(item.url));
        if (source) links["Listing on Instagram"] = source.url;
        else links["GRL on Instagram"] = GRL_INSTAGRAM_URL;
      }
    }
    const caption = photo && photo !== approved && photo !== promo && photo !== discovered
      ? (photo === host?.photo ? host?.caption : identified?.caption) : "";
    return { photo, caption, links };
  }

  function performerLinks(links) {
    const seen = new Set();
    const buttons = Object.entries(links).map(([label, value]) => {
      const url = artistWebURL(value);
      if (!url || seen.has(url)) return "";
      seen.add(url);
      return '<a href="' + escapeHTML(url) + '" target="_blank" rel="noopener noreferrer">' +
        escapeHTML(label) + '<span aria-hidden="true"> ↗</span></a>';
    }).join("");
    return buttons ? '<div class="grl-artist-links">' + buttons + '</div>' : "";
  }

  function venueShot(venue, photo = listingPhoto("venues", venue)) {
    return {photo, venuePhoto:true, caption:compactVenueName(venue.name) + " · Venue"};
  }

  function showPhoto(media, venue) {
    const photo = media.photo;
    if (!photo) return "";
    // Some older full-size files and dashboard uploads lack a correction.
    // Apply a restrained detail pass before display and in the zoom dialog.
    const grade = !photo.grade || ["none","original"].includes(photo.grade)
      ? (media.venuePhoto ? "texture" : "band-texture") : photo.grade;
    const kind = media.venuePhoto ? "venue" : "performer";
    const crop = !media.venuePhoto && photo.height > photo.width * 1.12;
    const inset = photo.crop === "round" ? " data-round-portrait" : "";
    const backup = venue ? ' data-room-backup="' + escapeHTML(venue.id) + '"' : "";
    const credit = escapeHTML(photo.credit || "");
    const attribution = photo.source && safeURL(photo.source)
      ? '<a href="' + escapeHTML(safeURL(photo.source)) + '" target="_blank" rel="noopener noreferrer">' + credit + '</a>'
      : credit;
    return '<figure class="grl-detail-shot" data-kind="' + kind + '"' + backup + inset + (crop ? ' data-portrait' : '') + '>' +
      '<a class="grl-full-photo" href="' + escapeHTML(photo.src) + '" target="_blank" rel="noopener" aria-label="Enlarge photo: ' +
      escapeHTML(photo.alt) + '">' + photoImage({...photo, grade}, false, "panel") +
      '<span aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6M10 7v6m-3-3h6"/></svg></span></a>' +
      (media.caption || credit ? '<figcaption>' + (media.caption ? '<strong>' + escapeHTML(media.caption) + '</strong> ' : '') +
      attribution + '</figcaption>' : '') + '</figure>';
  }

  function showShortcuts(event, venue, local) {
    const icon = paths => '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
    const calendar = icon('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-9 3v5m-2.5-2.5h5"/>');
    const share = icon('<path d="M12 15V3m-5 5 5-5 5 5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>');
    const pin = icon('<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>');
    return '<div class="grl-show-shortcuts">' +
      (!cancelled(event) && !hasEnded(event, local) ? '<button type="button" data-show-action="calendar" title="Download calendar file (.ics)">' +
        calendar + 'Add to calendar</button>' : '') +
      '<button type="button" data-show-action="share">' + share + 'Share</button>' +
      (venue?.address ? '<a href="' + escapeHTML(directionsURL(venue.address)) + '" target="_blank" rel="noreferrer">' + pin + 'Directions</a>' : '') +
      '</div><p data-share-feedback role="status"></p>' +
      '<label hidden data-share-manual>Copy show link<input type="url" readonly autocomplete="off"></label>';
  }

  function inlineEventDetails(event, venue, href, options, local) {
    const sources = eventSources(event);
    const profile = getBandProfile(event.artist);
    const historical = options.historical || hasEnded(event, local);
    const media = showMedia(event, historical);
    if (!historical && !media.photo && venue) {
      Object.assign(media, venueShot(venue));
      if (venue.url && !Object.keys(media.links).length) media.links["Venue website"] = venue.url;
    }
    const admission = admissionText(event);
    const links = performerLinks(media.links);
    const linkCount = Object.keys(media.links).length;
    const portrait = media.photo && media.photo.height > media.photo.width && linkCount >= 3 && linkCount <= 6;
    const linksFirst = portrait || (historical && !media.photo);
    const panelId = "grl-inline-details-" + event.id;
    const venueLink = venue ? '<a href="#venue/' + encodeURIComponent(venue.id) + '">Venue profile</a>' : "";
    const sourceLinks = sources.map(function (source) {
      return '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noreferrer">' +
        escapeHTML(source.label) + '</a>';
    }).join(' <span aria-hidden="true">·</span> ');
    return '<div class="grl-inline-details' + (portrait ? ' grl-portrait' : '') + '" id="' + escapeHTML(panelId) + '" role="region" aria-label="Details for ' +
      escapeHTML(event.title) + '" hidden>' +
      // Fetch full-size images only when someone opens the listing.
      (media.photo ? '<template class="grl-photo-template">' + showPhoto(media, historical ? null : venue) + '</template>' : '') +
      '<div class="grl-detail-copy">' + (linksFirst ? links : '') + (venue ? mapAddress(venue, "grl-row-address") : "") +
      (cancelled(event) ? '<p class="grl-inline-note"><strong>Cancelled.</strong>' +
        (event.statusNote ? ' ' + escapeHTML(event.statusNote) : '') + '</p>' : '') +
      (event.sourceNote ? '<p class="grl-inline-note"><strong>Check before you go.</strong> ' +
        escapeHTML(event.sourceNote) + '</p>' : '') +
      (event.summary ? '<p class="grl-inline-summary">' + escapeHTML(event.summary) + '</p>' : '') +
      '<dl class="grl-inline-facts">' +
      (event.genres ? '<div><dt class="sr">Program</dt><dd class="grl-inline-program">' + escapeHTML(event.genres) + '</dd></div>' : '') +
      (admission && !/^not listed$/i.test(admission) ? '<div><dt>Admission</dt> <dd>' + escapeHTML(admission) + '</dd></div>' : '') +
      (!options.atVenue && venue?.description ? '<div class="grl-inline-wide"><dt>' + venueLink + '</dt> <dd>' + escapeHTML(venue.description) + '</dd></div>' : '') +
      (sources.length ? '<div class="grl-inline-wide"><dt>' + (sources.length === 1 ? 'Source' : 'Sources') + '</dt> <dd>' + sourceLinks +
        (event.verifiedAt ? ' <small class="grl-inline-checked"><span aria-hidden="true">·</span> Checked <time datetime="' + escapeHTML(event.verifiedAt) + '">' +
          escapeHTML(formatDate(event.verifiedAt, true)) + '</time></small>' : '') +
        '</dd></div>' : '') +
      '</dl>' + (linksFirst ? '' : links) + showShortcuts(event, venue, local) +
      '<div class="grl-inline-actions">' + favoriteButton("show", event.id, event.title, true) + ticketAction(event) +
      '<a class="grl-inline-primary" href="' + href + '">Full show page</a>' +
      (options.omitProfile || !isArtistDirectoryEvent(event) || !event.artist ? '' : '<a href="' + escapeHTML(artistRoute(profile?.artist || event.artist)) + '">Artist profile</a>') +
      (!options.atVenue && venue && !venue.description ? venueLink : '') +
      changeLink(event) +
      '</div></div></div>';
  }

  function changeLink(event) {
    if (cancelled(event) || event.date < chicagoTimeKey().date) return "";
    return '<a class="grl-report-change" href="#submit/' + encodeURIComponent(event.id) + '">Report a change</a>';
  }

  function eventRow(event, options = {}) {
    const venue = getVenue(event.venueId);
    const href = "#show/" + encodeURIComponent(event.id);
    const local = options.homeLocal || options.local || chicagoTimeKey();
    const playing = isPlayingNow(event, local);
    const continuingOvernight = playing && event.date < local.date;
    const time = continuingOvernight ? "Until " + formatTime(event.endTime)
      : formatTime(event.time) + (event.endTime ? "–" + formatTime(event.endTime) : "");
    const showToday = options.homeLocal && (event.date === local.date || continuingOvernight);
    const date = showToday ? "Today" : formatDate(event.date);
    const status = cancelled(event)
      ? '<span class="grl-cancelled-label">Cancelled</span> '
      : hasEnded(event, local) ? '<span class="grl-archive-label">Past</span> ' : "";
    const liveMarkup = options.historical ? "" : liveNowMarkup(event, local);
    const title = '<h3>' + escapeHTML(event.title) + '</h3>' + flags(event);
    const venueLink = listingVenueLink(venue, event.venueId);
    const ink = window.GRLPoster?.accent(event.date) || "#ffb379";
    const setTime = continuingOvernight ? escapeHTML(time) : escapeHTML(formatTime(event.time)) +
      (event.endTime ? '<span class="bill-end"><span class="bill-to"> to </span><span class="bill-dash">–</span>' + escapeHTML(formatTime(event.endTime)) + '</span>' : "");
    const schedule = '<div class="grl-listing-schedule"><p class="grl-listing-date' +
        (showToday ? ' grl-date-today' : '') + '"><time datetime="' +
        escapeHTML(event.date) + '">' + escapeHTML(date) + '</time></p><p class="grl-listing-time">' +
        status + startedTimeMarkup(event, time, local, { historical: options.historical, continuingOvernight, html:setTime }) + liveMarkup +
        (event.sourceNote ? ' <span class="grl-time-note">Check details</span>' : '') + '</p></div>';
    return '<article style="--issue:'+ink+'" class="grl-event-row bill-show' + (options.grouped ? ' bill-grouped' : '') + (options.compact ? ' grl-event-row--compact' : '') +
      (options.atVenue ? ' grl-at-venue' : '') +
      '" data-event-id="' + escapeHTML(event.id) + '" data-venue-id="' +
      escapeHTML(event.venueId) + '">' +
      '<div class="grl-event-copy">' + schedule +
      '<div class="grl-listing-heading">' + title + '</div>' +
      (options.atVenue ? '' : '<p class="grl-event-venue">' + venueLink + '</p>') + '</div>' +
      '<div class="grl-listing-tools"><button class="grl-details-toggle" id="grl-details-toggle-' + escapeHTML(event.id) +
          '" type="button" aria-expanded="false" aria-controls="grl-inline-details-' +
          escapeHTML(event.id) + '" aria-label="Show details for ' + escapeHTML(event.title) +
          '"><span class="grl-details-label"><span>Details</span></span><span class="grl-details-icon" aria-hidden="true"></span></button>' +
          '</div>' + inlineEventDetails(event, venue, href, options, local) + '</article>';
  }

  function daySections(events, options = {}) {
    const days = new Map();
    const local = chicagoTimeKey();
    for (const event of events) {
      if (!days.has(event.date)) days.set(event.date, []);
      days.get(event.date).push(event);
    }
    const notes = options.notes || [];
    for (const note of notes) if (!days.has(note.date)) days.set(note.date, []);
    const dates = [...days.keys()].sort();
    if (options.historical) dates.reverse();
    return dates.map(date => {
      const listings = days.get(date);
      const rows = listings.slice().sort(compareEventsWithinDate).map(event =>
        eventRow(event, {historical:options.historical, grouped:true, local})).join("");
      return scheduleDay(date, rows, listings.filter(e => !cancelled(e)).length, notes.filter(n => n.date === date), local.date);
    }).join("");
  }

  function scheduleDay(date, rows, count, notes, today) {
    const day = new Date(date + "T12:00:00Z");
    const weekday = day.toLocaleDateString("en-US", {weekday:"long",timeZone:CALENDAR_TIMEZONE});
    const numeric = day.toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:CALENDAR_TIMEZONE});
    const label = day.toLocaleDateString("en-US", {dateStyle:"full",timeZone:CALENDAR_TIMEZONE});
    return '<section class="grl-day bill-day" style="--issue:'+(window.GRLPoster?.accent(date)||"#ffb379")+'" aria-labelledby="day-'+date+'">' +
      '<div class="grl-day-heading"><h2 id="day-'+date+'"><time datetime="'+date+'" aria-label="'+escapeHTML(label)+'">'+
      weekday+' <b>'+numeric+'</b>' + (day.getUTCFullYear() !== Number(today.slice(0,4)) ? '<small> '+day.getUTCFullYear()+'</small>' : '') +
      '</time></h2>'+(count ? '<span class="grl-day-count">'+count+(count===1?' show':' shows')+'</span>' : '')+'</div>' +
      (rows ? '<div class="bill-grid">'+rows+'</div>' : '') + renderNotes(notes,true) + '</section>';
  }

  function emptyState(title, copy, headingLevel) {
    const headingTag = headingLevel === 2 ? "h2" : "h3";
    return (
      '<div class="grl-empty"><' +
      headingTag +
      ">" +
      escapeHTML(title) +
      "</" +
      headingTag +
      "><p>" +
      escapeHTML(copy) +
      "</p></div>"
    );
  }

  // Only count down to verified starts on today's Grapevine calendar.
  function nextSetLink({ local, tonight, next }) {
    const upcoming = tonight.filter(event => event.date === local.date && event.time > local.time);
    if (!upcoming.length) {
      if (!next.length) return null;
      return {
        label: "Next up · " + formatDate(next[0].date),
        href: next[0].date === nextDate(local.date) ? "#guide/tomorrow" : "#guide",
      };
    }
    const first = upcoming[0];
    const count = upcoming.filter(event => event.time === first.time).length;
    const gap = minutes(first.time) - minutes(local.time);
    const hours = Math.floor(gap / 60);
    const duration = [hours && hours + " hr", gap % 60 && gap % 60 + " min"].filter(Boolean).join(" ");
    // Use the wall time overnight, when the daylight saving change can shift the interval.
    const when = local.time < "03:00" ? " at " + formatTime(first.time) : " in " + duration;
    return {
      label: (count > 1 ? count + " shows" : "Next set") + when,
      href: count > 1 ? "#guide/tonight" : "#show/" + encodeURIComponent(first.id),
    };
  }

  function refreshNextSet(panel, schedule) {
    const link = panel.querySelector(".grl-next-set");
    if (!link) return;
    const target = nextSetLink(schedule);
    link.hidden = !target;
    if (!target) return;
    const label = link.querySelector("span");
    if (label.textContent !== target.label) label.textContent = target.label;
    if (link.getAttribute("href") !== target.href) link.setAttribute("href", target.href);
  }

  // Match the sign to the current catalog name. A new or renamed venue
  // should always get its own live text, never the old tenant's artwork.
  const listingSigns = new Map([
    ["tolberts", ["Tolbert’s"]],
    ["ajs-on-main", ["AJ’s", "on Main"]],
    ["willhoites", ["Willhoite’s"]],
    ["third-rail", ["Third Rail", "at Harvest Hall"]],
    ["glass-cactus", ["Glass Cactus"]],
    ["napolis", ["Napoli’s", "Italian Restaurant"]],
    ["hop-and-sting", ["Hop & Sting", "Brewing Co."]],
    ["hotel-vin-lobby", ["Hotel Vin", "Lobby Lounge"]],
    ["rock-and-brews", ["Rock & Brews", "Grapevine"]],
    ["chez-fabien", ["Chez Fabien", "Bistro"]],
    ["piaf", ["PIAF", "Kitchen + Wine + Bar"]],
    ["grapevine-elks", ["Grapevine Elks", "Lodge #2483"]],
    ["airport-cities-vfw", ["Airport Cities", "VFW Post 10454"]],
    ["chill", ["Chill", "Bar & Grill"]],
    ["bohemian-bull", ["Bohemian Bull", "Grapevine"]],
    ["grape-vine-springs", ["Grape Vine Springs", "Winery"]],
    ["palace-theatre", ["Palace", "Theatre"]],
    ["randjs-bar-and-grill", ["R&J’s", "Bar & Grill"]],
    ["cross-timbers", ["Cross Timbers", "Winery"]],
  ]);
  const signsRequested = new Set();
  function loadListingSign(id) {
    if (signsRequested.has(id) || typeof Image === "undefined" ||
        !window.CSS?.supports("mask-image", 'url("x")')) return;
    signsRequested.add(id);
    const image = new Image();
    image.onload = () => document.documentElement.classList.add("sign-ready-" + id);
    image.onerror = () => signsRequested.delete(id);
    image.src = "assets/venue-marks/" + id + ".png";
  }
  function listingVenueLink(venue, id) {
    const name = venue ? compactVenueName(venue.name) : "Venue TBA";
    const sign = listingSigns.get(id);
    const url = "#venue/" + encodeURIComponent(id);
    // The venue mark and its pass share one destination and one tab stop.
    const partner = venue?.partner === true;
    const link = (content, signed = false) => {
      if (!partner) return '<a class="grl-venue-name" href="' + url + '">' + content + '</a>';
      return '<a class="grl-venue-name grl-partner-link" href="' + url + '" aria-label="' +
        escapeHTML(name) + ', GRL partner. Venue info and upcoming shows">' +
        (signed ? content : '<span class="partner-text-name">' + content + '</span>') +
        '<span class="grl-partner-badge"><span class="partner-stamp">GRL Partner</span>' +
        '<span class="partner-info">Venue info <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
        '<path d="M1 8H14M8 2L14 8L8 14"/></svg></span></span></a>';
    };
    if (!sign || sign.join(" ") !== name) return link(escapeHTML(name));

    if (id === "tolberts" || id === "willhoites") loadListingSign(id);
    // AJ’s multicolor badge loses its counters when reduced to a silhouette.
    // Set the two western initials separately for this one-color link.
    const type = id === "ajs-on-main" ?
      '<svg class="aj-initials" viewBox="0 0 51 45" fill="currentColor" aria-hidden="true" focusable="false">' +
      '<path fill-rule="evenodd" d="M7 2Q12 4 16 1Q19 4 24 2V6L22 7L28 27L31 29V33Q25 31 18 33V29L20 27L19 23H10L9 27L11 29V33Q7 31 1 33V29L4 27L10 7L7 6ZM11 19H18L14.5 7Z"/>' +
      '<path d="M27 7Q31 9 35 6Q39 9 43 7V11L39 13V33Q39 44 27 44Q15 44 15 37L21 34Q20 40 26 40Q31 40 31 34V13L27 11Z"/>' +
      '<path d="M45 9H50Q50 16 45 16L47 12H45Z"/></svg>' +
      '<span class="aj-name">AJ’</span><span class="aj-s">s</span>' :
      escapeHTML(sign[0]).replace(" &amp; ", ' <i>&amp;</i> ');
    const lettering = '<span class="sign-face">' + type + '</span>' +
      (sign[1] ? ' <span class="sign-detail">' + escapeHTML(sign[1]) + '</span>' : '');
    if (partner) return link('<span class="venue-sign" data-sign="' + id + '">' + lettering + '</span>', true);
    return '<a class="grl-venue-name venue-sign" data-sign="' + id + '" href="' + url +
      '" aria-label="' + escapeHTML(name) + '">' + lettering + '</a>';
  }


  function compactVenueName(name) {
    return name.replace(/^(Tolbert’s|Willhoite’s) Restaurant(?: & Chili Parlor)?$/, "$1");
  }

  // The posted guide is a dated source, never a feed of approved events.
  // Expire it at midnight in Grapevine using the same clock as the listings.
  function postedGuideLink(date, through = date) {
    const groups = window.GRLSocial?.programs?.["live-music-guide"]?.groups;
    const edition = groups?.flatMap(group => group.picks).find(post =>
      validDate(post.startDate) && validDate(post.endDate) && post.code && post.title &&
      post.startDate <= date && through <= post.endDate
    );
    if (!edition) return "";
    return '<a class="grl-posted-guide" href="https://www.instagram.com/p/' + encodeURIComponent(edition.code) +
      '/" target="_blank" rel="noopener noreferrer"><span>' + escapeHTML(edition.title.replace(/, \d{4}$/, "")) +
      ' guide on Instagram&nbsp;↗</span></a>';
  }

  // An edition can span days with no shows. Use an actual, checked listing
  // for the date, never the end of the edition or the time of the last fetch.
  function lastListingNote(local) {
    const last = publicEvents().findLast(event => hasEnded(event, local) && isVerified(event, local));
    return last ? "Last listing · " + formatDate(last.date, true) : "";
  }

  function latestGuideLink() {
    return '<a class="grl-guide-instagram" href="' + GRL_INSTAGRAM_URL +
      '" target="_blank" rel="noopener noreferrer">Latest GRL guides on Instagram&nbsp;↗</a>';
  }

  function tonightView(schedule = getHomeSchedule()) {
    const upcoming = nextSetLink(schedule);
    const { local, tonight, dateCovered } = schedule;
    const displayTonight = tonight.slice().sort(compareEventsWithinDate);
    const date = escapeHTML(formatDate(local.date));
    const visibleCount = 3;
    const hasOverflow = displayTonight.length > visibleCount;
    const listings = displayTonight.map((event, index) => {
      const venue = getVenue(event.venueId);
      const venueName = venue?.name || "Venue TBA";
      const badge = partnerBadge(venue);
      const mobileVenue = compactVenueName(venueName);
      const mobilePlace = venue?.address
        ? '<a href="' + escapeHTML(directionsURL(venue.address)) + '" target="_blank" rel="noreferrer" ' +
          'aria-label="Get directions to ' + escapeHTML(venueName + ', ' + venue.address) + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>' +
          escapeHTML(mobileVenue) + '</a>'
        : escapeHTML(mobileVenue);
      const playing = isPlayingNow(event, local);
      const continuingOvernight = event.date < local.date;
      const start = continuingOvernight ? event.endTime : event.time;
      const startDate = continuingOvernight ? nextDate(event.date) : event.date;
      const startLabel = (continuingOvernight ? "Until " : "") + formatTime(start);
      const startMarkup = start
        ? startedTimeMarkup(event, startLabel, local, {
            continuingOvernight,
            html: '<time datetime="' + escapeHTML(startDate + "T" + start) + '">' +
              escapeHTML(startLabel) + '</time>',
          })
        : escapeHTML(startLabel);
      const endDate = event.endTime && event.endTime <= event.time ? nextDate(event.date) : event.date;
      const endMarkup = !continuingOvernight && event.endTime
        ? ' <span class="grl-tonight-end">to <time datetime="' + escapeHTML(endDate + "T" + event.endTime) + '">' +
          escapeHTML(formatTime(event.endTime)) + '</time></span>' : "";
      const artistPhoto = listingPhoto("artists", event);
      const photo = artistPhoto || listingPhoto("venues", venue);
      return '<li' + (playing ? ' class="is-playing"' : '') +
        (index >= visibleCount ? ' data-grl-tonight-overflow-item hidden' : '') + '><p class="grl-tonight-time">' +
        (cancelled(event) ? '<span class="grl-cancelled-label">Cancelled</span> ' : '') +
        startMarkup + endMarkup + liveNowMarkup(event, local) + '</p>' +
        '<div class="grl-tonight-bill"><a class="grl-tonight-show' + (photo ? ' with-photo' : '') + '" href="#show/' +
        encodeURIComponent(event.id) + '" aria-label="Show details for ' + escapeHTML(event.title + " at " + venueName) +
        (badge ? ', GRL partner' : '') + '">' +
        (photo ? '<span class="grl-tonight-photo' + (artistPhoto ? '' : ' grl-tonight-photo--venue') + '" aria-hidden="true">' +
          photoImage(photo, true, "listing", "") + '</span>' : '') +
        '<span class="grl-tonight-show-copy"><strong>' + escapeHTML(event.title) +
        '</strong><span class="grl-tonight-detail-cue" aria-hidden="true">→</span></span></a>' +
        '<span class="grl-tonight-mobile-venue">' + mobilePlace + badge + '</span></div>' +
        '<div class="grl-tonight-place">' +
        (venue ? '<a class="grl-venue-name" href="#venue/' + encodeURIComponent(venue.id) + '">' + escapeHTML(venue.name) +
          '</a>' + badge + mapAddress(venue, "grl-tonight-address", true) : 'Venue TBA') + '</div>' + ticketAction(event) + '</li>';
    }).join("");
    return '<section class="grl-tonight" aria-labelledby="grl-tonight-title">' +
      '<div class="wrap grl-tonight-inner">' +
      '<header class="grl-tonight-heading"><div><p class="grl-tonight-date"><time datetime="' + local.date + '">' + date +
      '</time><span> · Grapevine, TX</span></p><h2 id="grl-tonight-title"><span class="grl-tonight-lead">Tonight’s</span> ' +
      '<span class="grl-tonight-title-main">Live Music</span></h2></div>' +
      '<a class="grl-next-set" href="' + escapeHTML(upcoming?.href || "#guide") + '"' + (upcoming ? '' : ' hidden') + '>' +
      '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>' +
      '<span>' + escapeHTML(upcoming?.label) + '</span></a>' +
      '<nav class="grl-tonight-links" aria-label="Show navigation">' +
      (hasOverflow
        ? '<button type="button" class="grl-tonight-guide primary grl-tonight-overflow" data-grl-tonight-toggle ' +
          'aria-expanded="false" aria-controls="grl-tonight-list">' +
          '<span class="home-action-long">See All ' + displayTonight.length + ' Shows</span>' +
          '<span class="home-action-short">All ' + displayTonight.length + ' shows</span></button>'
        : '<a href="#guide" class="grl-tonight-guide primary grl-music-guide-button">Music Guide</a>') +
      (playingNowEvents(local).length ? '<a href="#guide/now" class="grl-tonight-past">Live now</a>' : '') +
      '</nav><div class="grl-tonight-shortcuts">' +
      (hasOverflow ? '<a href="#guide/tonight" aria-label="Tonight’s calendar">Calendar</a>' : '') + '<a href="#map">' +
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg><span><span class="grl-map-context">Venue </span>map</span></a>' +
      '<a class="grl-tonight-past" href="#shows-archive">Past Shows</a></div></header>' +
      (listings ? '<ul class="grl-tonight-list" id="grl-tonight-list">' + listings + '</ul>'
        : '<p class="grl-tonight-empty">' + (dateCovered
          ? 'No confirmed shows are listed for tonight.'
          : 'Tonight’s lineup has not been verified.') +
        ' <a href="#venues">Check venue schedules</a>' +
        (postedGuideLink(local.date) || latestGuideLink()) + '</p>') + '</div></section>' + sponsorPlacement(local.date);
  }

  function setTonightExpanded(toggle, expanded) {
    if (!toggle) return false;
    const controls = toggle.getAttribute("aria-controls");
    const list = controls && document.getElementById(controls);
    if (!list) return false;
    const count = list.children.length;
    list.querySelectorAll("[data-grl-tonight-overflow-item]").forEach(item => {
      item.hidden = !expanded;
    });
    list.classList.toggle("is-expanded", expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    const longLabel = toggle.querySelector(".home-action-long");
    const shortLabel = toggle.querySelector(".home-action-short");
    if (longLabel) longLabel.textContent = expanded ? "Show fewer" : "See All " + count + " Shows";
    if (shortLabel) shortLabel.textContent = expanded ? "Show fewer" : "All " + count + " shows";
    return true;
  }

  // Link to the venue's own schedules when GRL has a gap. These destinations
  // are not events and must never feed calendar exports or live counts.
  const venueCalendars = new Map([
    ["tolberts", "https://tolbertsrestaurant.com/calendar/"],
    ["willhoites", "https://www.willhoites.com/entertainment-calendar/"],
    ["third-rail", "https://www.harvesthall.com/events"],
    ["hotel-vin-lobby", "https://www.hotelvin.com/events"],
    ["randjs-bar-and-grill", "https://randjsbargrill.com/events"],
    ["chill", "https://chilldfw.com/google-business"],
  ]);
  // Direct links published by the venues. Third Rail is in Harvest Hall.
  const venueSocials = {
    "tolberts": [
      {"label": "Instagram", "url": "https://www.instagram.com/tolbertsrestaurant/"},
      {"label": "Facebook", "url": "https://www.facebook.com/tolbertsrestaurant/"}
    ],
    "ajs-on-main": [
      {"label": "Facebook", "url": "https://www.facebook.com/AjsOnMain/"}
    ],
    "willhoites": [
      {"label": "Instagram", "url": "https://www.instagram.com/willhoitesgrapevine/"},
      {"label": "Facebook", "url": "https://www.facebook.com/willhoitesgrapevine/"}
    ],
    "third-rail": [
      {"label": "Instagram", "url": "https://www.instagram.com/harvesthalltx/"},
      {"label": "Facebook", "url": "https://www.facebook.com/HarvestHallTX/"}
    ],
    "chill": [
      {"label": "Instagram", "url": "https://www.instagram.com/chillbargrapevine/"}
    ],
    "hop-and-sting": [
      {"label": "Instagram", "url": "https://www.instagram.com/hopandsting/"}
    ],
    "bohemian-bull": [
      {"label": "Facebook", "url": "https://www.facebook.com/BohemianBullGrapevineTX3/"}
    ]
  };
  function venueProfileLinks(venue) {
    const profiles = venueSocials[venue.id] || [];
    const calendar = venue.id === "ajs-on-main" ? "" : venueCalendarLink(venue);
    return calendar + profiles.map(({url, label}) => '<a href="' + escapeHTML(url) +
      '" target="_blank" rel="noopener noreferrer">' +
      (venue.id === "third-rail" ? "Harvest Hall " : "") + escapeHTML(label) + ' ↗</a>').join("");
  }
  function venueCalendarLink(venue) {
    // AJ’s links to Facebook for updates. Its old event archive is inactive.
    if (venue.id === "ajs-on-main") return '<a href="https://www.facebook.com/AjsOnMain/" target="_blank" rel="noreferrer">Venue updates ↗</a>';
    const url = venueCalendars.get(venue.id);
    return url ? '<a href="' + url + '" target="_blank" rel="noreferrer">Event calendar ↗</a>' : '';
  }
  function venueSources() {
    const rooms = catalog.venues.filter(v => v.partner && PARTNER_VENUE_ORDER.has(v.id)).sort(compareVenuePriority);
    if (!rooms.length) return "";
    return '<div class="grl-venue-sources">' + rooms.map(venue => {
      const photo = listingPhoto("venues", venue);
      const name = escapeHTML(venue.name.split(" Restaurant")[0]);
      const address = escapeHTML(venue.address?.split(",")[0] || "");
      return '<article>' + (photo ? photoImage(photo, true, "directory", "") : "") +
        '<div><h3><a href="#venue/' + encodeURIComponent(venue.id) + '">' + name + '</a></h3>' +
        '<span>' + address + '</span>' +
        (venueCalendarLink(venue) || '<a href="' + escapeHTML(safeURL(venue.url)) + '" target="_blank" rel="noreferrer">Official site ↗</a>') +
        '</div></article>';
    }).join("") + '</div>';
  }

  function homeRows(schedule = getHomeSchedule()) {
    const nextDateKey = schedule.next[0]?.date;
    const later = schedule.next.filter(event => event.date === nextDateKey)
      .sort(compareEventsWithinDate).slice(0, 3);
    // Show every remaining show today before the existing preview of the next show date.
    const shows = [...schedule.tonight.slice().sort(compareEventsWithinDate), ...later];
    return shows.length
      ? shows.map(event => eventRow(event, { compact: true, homeLocal: schedule.local })).join("")
      : emptyState(lastListingNote(schedule.local) || "No upcoming dates confirmed yet",
        "Check a venue’s calendar or send GRL a show to review.") + venueSources();
  }

  function showArchiveView() {
    const local = chicagoTimeKey();
    const events = publicEvents().filter(event => hasEnded(event, local)).reverse();
    return '<section class="grl-page grl-guide-page" aria-labelledby="grl-archive-title">' +
      '<header class="grl-page-head"><p class="grl-eyebrow">Grapevine Rocks Live</p>' +
      '<h1 id="grl-archive-title">Past shows</h1>' +
      '<p class="grl-page-intro">Browse earlier lineups, including canceled shows.</p>' +
      '<a class="grl-back-link grl-music-guide-button" href="#guide">Back to the music guide</a></header>' +
      guideFilters(events, "archive") + '</section>';
  }

  function guideFilters(events, mode = "upcoming") {
    const venues = catalog.venues.slice().sort(compareVenuePriority);
    const dates = [...new Set([...events,...scheduleNotes(mode)].map(event => event.date))].sort();
    if (mode === "archive") dates.reverse();
    return [
      '<div class="grl-filter-disclosure">',
      '<label class="bill-search"><span class="sr">Search by artist, show or venue</span><input id="grl-filter-query" type="search" enterkeyhint="search" placeholder="Artist, show or venue" autocomplete="off" form="grl-guide-filters"></label>',
      '<button class="grl-filter-toggle" id="grl-filter-toggle" type="button" aria-expanded="true" aria-controls="grl-filter-panel" hidden>',
      '<span class="grl-filter-toggle-label">Filters</span><span class="grl-filter-toggle-status sr">No filters active</span>',
      '<span class="grl-filter-toggle-icon" aria-hidden="true"></span></button>',
      '<div class="grl-filter-panel" id="grl-filter-panel">',
      '<form class="grl-filters" id="grl-guide-filters" aria-label="Filter ',
      mode === "archive" ? 'past shows' : mode === "tonight" ? 'tonight’s shows' :
        mode === "tomorrow" ? 'tomorrow’s shows' : mode === "weekend" ? 'weekend shows' :
          mode === "now" ? 'shows playing now' : 'live music guide',
      '" aria-describedby="grl-filter-help">',
      '<label><span>Date</span><select id="grl-filter-date"><option value="">All dates</option>',
      dates.map(date => '<option value="' + escapeHTML(date) + '">' + escapeHTML(formatDate(date, true)) + '</option>').join(""),
      '</select></label><label><span>Venue</span><select id="grl-filter-venue"><option value="">All venues</option>',
      venues.map(venue => '<option value="' + escapeHTML(venue.id) + '">' + escapeHTML(venue.name) + '</option>').join(""),
      '</select></label><button type="reset" class="grl-text-button">Clear filters</button></form>',
      '<p class="grl-filter-help" id="grl-filter-help">Search by artist, date or venue.</p>',
      '</div><div class="grl-active-filters" role="group" aria-label="Applied filters"></div></div>',
      '<p class="grl-results-summary" id="grl-results-summary" aria-live="polite"></p>',
      '<div class="grl-event-list" id="grl-guide-results"></div>',
    ].join("");
  }

  function listingEvents(mode) {
    if(mode==="week")return listingEvents("upcoming").filter(s=>s.date<=weekEnd(chicagoDateKey()));
    if (["now", "tonight", "tomorrow", "weekend"].includes(mode)) return discoveryEvents(mode);
    const local = chicagoTimeKey();
    return publicEvents().filter(event => hasEnded(event, local) === (mode === "archive"));
  }

  function guideView(requestedMode = "upcoming") {
    const mode = ["now", "tonight", "tomorrow", "weekend","week"].includes(requestedMode) ? requestedMode : "upcoming";
    const events = listingEvents(mode);
    const edition = editionState();
    const local = chicagoTimeKey();
    const dates = mode === "weekend" ? weekendDates(local.date).filter(date => date >= local.date)
      : [mode === "tomorrow" ? nextDate(local.date) : local.date];
    const postedGuide = events.length ? "" :
      (postedGuideLink(dates[0], dates.at(-1)) || latestGuideLink());
    const calendarEmpty = !events.length && !listingEvents("upcoming").length && !scheduleNotes(mode).length;
    const lastDate = calendarEmpty ? lastListingNote(local) : "";
    const weekendSource = events.some(function (event) {
      return eventSources(event).some(function (source) {
        return source.url === GRL_WEEKEND_URL;
      });
    })
      ? '<a href="' +
        escapeHTML(GRL_WEEKEND_URL) +
        '" target="_blank" rel="noreferrer">Weekend source</a>'
      : "";
    const musicHeading = '<span class="ed-live">Live</span> music guide';
    const headings = {
      week: musicHeading,
      now: "Playing now",
      tonight: "Tonight’s shows",
      tomorrow: "Tomorrow’s shows",
      weekend: "This weekend",
      upcoming: musicHeading,
    };
    let intro = mode==="week"?"This week · "+formatDate(local.date)+" – "+formatDate(weekEnd(local.date)) : mode === "now" ? "Based on scheduled times. Shows without a listed end time appear here for up to an hour." :
      mode === "tonight" ? "Grapevine, Texas · " + formatDate(chicagoDateKey()) :
        mode === "tomorrow" ? "Grapevine, Texas · " + formatDate(nextDate(chicagoDateKey())) :
          mode === "weekend" ? "Friday through Sunday in Grapevine." :
            "Live shows, DJ sets & karaoke in Grapevine.";
    if (!events.length) {
      intro = mode === "now" ? "No shows are scheduled to be playing right now." :
        mode === "tonight" ? "No confirmed shows are listed for tonight." :
          mode === "tomorrow" ? "No confirmed shows are listed for tomorrow." :
            mode === "weekend" ? "No confirmed shows are listed for this weekend." :
              "No upcoming shows are listed here yet. Check the venue’s own calendar for new dates.";
    }
    return [
      '<section class="grl-page grl-guide-page" aria-labelledby="guide-title">',
      '<header class="grl-page-head"><p class="grl-eyebrow">',
      escapeHTML(calendarEmpty && edition.key === "archive" ? "Grapevine, Texas" : edition.label),
      '</p><h1 id="guide-title">', headings[mode], '</h1>',
      '<p class="grl-page-intro">', escapeHTML(intro), '</p>',
      lastDate ? '<p class="grl-last-date">' + escapeHTML(lastDate) + '</p>' : '',
      postedGuide,
      '<div class="bill-actions' + (calendarEmpty ? ' grl-card-actions' : '') + '">',
      !events.length ? '<a href="#venues">Venue schedules</a><a href="#submit">Submit a show</a>' : '',
      '<a href="#shows-archive">Past shows</a><a class="bill-extra" href="#artists">Artists</a><a class="bill-extra" href="#updates">Subscribe</a>', weekendSource, '</div></header>',
      calendarEmpty ? venueSources() : discoveryNav(mode) + (mode==="now"?nowStatusPanel():""),
      ["upcoming","week"].includes(mode) ? featuredPlacements(events) : '',
      calendarEmpty ? "" : guideFilters(events, mode),
      '<nav class="bill-links" aria-label="More music guide links"><a href="#artists">Artists</a><a href="#updates">Subscribe</a><a href="#submit">Submit a show</a></nav>',
      '<details class="guide-sources"><summary>Where do listings come from?</summary><p>GRL checks venue calendars, artist announcements, and tips from bands and venues. Open a listing’s details for its sources and last check. Times are local to Grapevine.</p><a href="#submit">Send a show or correction →</a></details>',
      window.GRLEmail.form("guide"),
      '<section class="grl-calendar-panel" aria-labelledby="calendar-title"><div>',
      '<p class="grl-eyebrow">Take the guide with you</p><h2 id="calendar-title">Add this guide to your calendar.</h2>',
      calendarEmpty ? '<p>Subscribe now and new shows will appear as GRL publishes them.</p></div>' :
        '<p>Subscribe for changes or download the full calendar, including past shows.</p></div>',
      '<div class="grl-calendar-actions">',
      calendarEmpty ? '' : '<a class="grl-button" href="' + escapeHTML(CALENDAR_DOWNLOAD) + '" download data-grl-calendar-download>Download .ics</a>',
      '<a class="grl-button grl-button--outline" data-grl-calendar-subscribe href="',
      escapeHTML(calendarSubscribeURL()),
      '">Subscribe</a></div></section>',
      '</section>',
    ].join("");
  }

  const filtersByMode = {
    week: { query: "", date: "", venue: "" },
    upcoming: { query: "", date: "", venue: "" },
    now: { query: "", date: "", venue: "" },
    tonight: { query: "", date: "", venue: "" },
    tomorrow: { query: "", date: "", venue: "" },
    weekend: { query: "", date: "", venue: "" },
    archive: { query: "", date: "", venue: "" },
  };
  const mobileFilterMedia = typeof window.matchMedia === "function"
    ? window.matchMedia("(max-width: 42rem)") : null;
  let activeFilterDisclosure = null;

  function applyFilterDisclosureViewport() {
    const state = activeFilterDisclosure;
    if (!state) return;
    if (!state.button.isConnected || !state.panel.isConnected) {
      activeFilterDisclosure = null;
      return;
    }
    const mobile = mobileFilterMedia?.matches === true;
    const active = document.activeElement;
    if (mobile) {
      state.button.hidden = false;
      state.button.setAttribute("aria-expanded", String(state.mobileExpanded));
      if (!state.mobileExpanded && state.panel.contains(active)) {
        state.button.focus({ preventScroll: true });
      }
      state.panel.hidden = !state.mobileExpanded;
      return;
    }
    state.panel.hidden = false;
    state.button.setAttribute("aria-expanded", "true");
    if (active === state.button) {
      state.panel.querySelector("input, select, button, a")?.focus({ preventScroll: true });
    }
    state.button.hidden = true;
  }

  if (mobileFilterMedia) {
    if (typeof mobileFilterMedia.addEventListener === "function") {
      mobileFilterMedia.addEventListener("change", applyFilterDisclosureViewport);
    } else if (typeof mobileFilterMedia.addListener === "function") {
      mobileFilterMedia.addListener(applyFilterDisclosureViewport);
    }
  }

  function searchableText(value) {
    return value.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase()
      .replace(/[’']/g, "").replace(/&/g, " and ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  function setInlineDetailsExpanded(button, opening) {
    const panelId = button?.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!button || !panel) return;
    const row = button.closest(".grl-event-row");
    const showName = row?.querySelector("h3")?.textContent?.trim() || "this show";
    button.setAttribute("aria-expanded", String(opening));
    button.setAttribute("aria-label", (opening ? "Close" : "Show") + " details for " + showName);
    button.querySelector(".grl-details-label span").textContent = opening ? "Close" : "Details";
    row?.classList.toggle("is-expanded", opening);
    if (opening) {
      const template = panel.querySelector(".grl-photo-template");
      if (template) {
        template.replaceWith(template.content);
        watchPhoto(panel);
      }
    }
    panel.hidden = !opening;
    if (!opening) {
      panel.querySelector("[data-share-manual]")?.setAttribute("hidden", "");
      const feedback = panel.querySelector("[data-share-feedback]");
      if (feedback) feedback.textContent = "";
    }
  }

  // The same expandable listing is used on the homepage, guide, profiles and saved page.
  function openShows(root) {
    return Array.from(root.querySelectorAll('.grl-details-toggle[aria-expanded="true"]'),
      button => button.closest(".grl-event-row")?.dataset.eventId).filter(Boolean);
  }

  function restoreOpenShows(ids) {
    for (const id of ids || []) {
      setInlineDetailsExpanded(document.getElementById("grl-details-toggle-" + id), true);
    }
  }

  // Search the full collection first. Page by whole dates in the archive,
  // so a second page can never hide part of a night's lineup.
  function resultWindow(results, state, key, items, size, title, range, redraw) {
    const previous = results.previousElementSibling;
    if (previous?.classList.contains("guide-pager")) previous.remove();
    if (results.nextElementSibling?.classList.contains("guide-pager")) results.nextElementSibling.remove();
    const pages = Math.ceil(items.length / size);
    state.index = key === state.key ? Math.max(0, Math.min(state.index, pages - 1)) : 0;
    state.key = key;
    if (pages < 2) return items;
    function change(index) {
      state.index = index;
      redraw();
      const bar = results.previousElementSibling;
      bar.querySelector("select")?.focus({preventScroll:true});
      bar.scrollIntoView({block:"start"});
    }
    function controls(top) {
      const nav = document.createElement("nav");
      nav.className = "guide-pager";
      nav.setAttribute("aria-label", title + (top ? " pages" : " navigation"));
      function step(delta, label) {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-label", label);
        button.textContent = top ? (delta < 0 ? "←" : "→") : label;
        button.disabled = state.index + delta < 0 || state.index + delta >= pages;
        button.onclick = () => change(state.index + delta);
        nav.append(button);
      }
      const older = title === "Past shows";
      step(-1, older ? "Newer dates" : "Previous");
      if (top) {
        const select = document.createElement("select");
        select.setAttribute("aria-label", title + " range");
        for (let i = 0; i < pages; i++) {
          const first = i * size, last = Math.min(items.length, first + size) - 1;
          select.add(new Option(range(items[first], items[last], first, last), String(i)));
        }
        select.value = String(state.index);
        select.onchange = () => change(Number(select.value));
        nav.append(select);
      } else {
        const position = document.createElement("span");
        position.textContent = (state.index + 1) + " / " + pages;
        nav.append(position);
      }
      step(1, older ? "Older dates" : "Next");
      return nav;
    }
    results.before(controls(true));
    results.after(controls(false));
    return items.slice(state.index * size, (state.index + 1) * size);
  }
  const pastPage = {}, artistPage = {};

  function bindGuide(mode = "upcoming", preservedState = null) {
    const archive = mode === "archive";
    const form = document.querySelector("#grl-guide-filters");
    const results = document.querySelector("#grl-guide-results");
    const summary = document.querySelector("#grl-results-summary");
    const disclosureButton = document.querySelector("#grl-filter-toggle");
    const disclosurePanel = document.querySelector("#grl-filter-panel");
    const disclosureStatus = disclosureButton?.querySelector(".grl-filter-toggle-status");
    if (!form || !results || !summary || !disclosureButton || !disclosurePanel || !disclosureStatus) return;
    const queryInput = document.getElementById("grl-filter-query");
    const dateInput = form.querySelector("#grl-filter-date");
    const venueInput = form.querySelector("#grl-filter-venue");
    const chips = document.querySelector(".grl-active-filters");
    const previous = preservedState?.filters || filtersByMode[mode];
    queryInput.value = previous.query;
    dateInput.value = Array.from(dateInput.options).some(option => option.value === previous.date) ? previous.date : "";
    venueInput.value = Array.from(venueInput.options).some(option => option.value === previous.venue) ? previous.venue : "";
    activeFilterDisclosure = {
      button: disclosureButton,
      panel: disclosurePanel,
      mobileExpanded: preservedState?.filterExpanded === true,
    };
    disclosureButton.addEventListener("click", function () {
      if (!mobileFilterMedia?.matches || activeFilterDisclosure?.button !== disclosureButton) return;
      activeFilterDisclosure.mobileExpanded = !activeFilterDisclosure.mobileExpanded;
      applyFilterDisclosureViewport();
    });
    disclosurePanel.addEventListener("keydown", function (keyEvent) {
      if (keyEvent.key !== "Escape" || !mobileFilterMedia?.matches ||
          activeFilterDisclosure?.button !== disclosureButton) return;
      activeFilterDisclosure.mobileExpanded = false;
      applyFilterDisclosureViewport();
      disclosureButton.focus();
    });
    applyFilterDisclosureViewport();
    const draw = function () {
      const words = searchableText(queryInput.value).split(/\s+/);
      const date = form.querySelector("#grl-filter-date").value;
      const venueId = form.querySelector("#grl-filter-venue").value;
      filtersByMode[mode] = { query: queryInput.value, date, venue: venueId };
      if (archive) {
        const hash = "#shows-archive" + (venueId ? "/" + encodeURIComponent(venueId) : "");
        if (location.hash !== hash) {
          history.replaceState(history.state, "", hash);
          lastRenderedRouteKey = "shows-archive/" + venueId;
        }
      }
      const activeFilters = [
        [dateInput, "date", date && formatDate(date, true)],
        [venueInput, "venue", venueId && venueInput.selectedOptions[0]?.textContent],
      ].filter(([, , label]) => label);
      const activeFilterCount = activeFilters.length + Number(Boolean(queryInput.value.trim()));
      summary.classList.toggle("sr", !activeFilterCount && !archive);
      form.querySelector("button[type=reset]").disabled = !activeFilterCount;
      // Make hidden filters visible and removable without reopening the mobile form.
      chips.replaceChildren(...activeFilters.map(([field, kind, label]) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.setAttribute("aria-label", "Remove " + kind + " filter " + label);
        chip.textContent = field === venueInput ? compactVenueName(label) : label;
        chip.addEventListener("click", () => {
          field.value = "";
          draw();
          (chips.firstElementChild || (disclosureButton.hidden ? queryInput : disclosureButton)).focus({ preventScroll: true });
        });
        return chip;
      }));
      disclosureStatus.textContent = activeFilterCount
        ? activeFilterCount + (activeFilterCount === 1 ? " filter active" : " filters active")
        : "No filters active";
      const matches = listingEvents(mode).filter(function (event) {
        const venue = getVenue(event.venueId);
        const searchText = searchableText([event.artist, event.title, event.genres, venue?.name || ""].join(" "));
        return (
          words.every(word => searchText.includes(word)) &&
          (!date || event.date === date) &&
          (!venueId || event.venueId === venueId)
        );
      });
      const notes = scheduleNotes(mode,venueId,date).filter(note =>
        words.every(word => searchableText(getVenue(note.venueId)?.name + " " + note.title).includes(word)));
      if (archive) matches.reverse();
      const cancelledCount = matches.filter(cancelled).length;
      let visible = matches, visibleNotes = notes;
      if (archive) {
        const days = [...new Set([...matches, ...notes].map(item => item.date))].sort().reverse();
        const format = new Intl.DateTimeFormat("en-US", {
          month: "short", day: "numeric", year: "numeric", timeZone: CALENDAR_TIMEZONE
        });
        const period = (recent, earliest) => {
          const from = new Date(earliest + "T12:00:00Z"), to = new Date(recent + "T12:00:00Z");
          return format.formatRange?.(from, to) || format.format(from) + " – " + format.format(to);
        };
        const selected = new Set(resultWindow(results, pastPage, JSON.stringify(filtersByMode[mode]),
          days, 5, "Past shows", period, draw));
        visible = matches.filter(item => selected.has(item.date));
        visibleNotes = notes.filter(item => selected.has(item.date));
      }
      summary.textContent = "Showing " + (visible.length < matches.length ? visible.length + " of " : "") +
        matches.length + (matches.length === 1 ? " listing" : " listings") +
        (cancelledCount ? " · " + cancelledCount + " cancelled" : "");
      results.innerHTML = visible.length || visibleNotes.length
        ? daySections(visible, { historical: archive, notes: visibleNotes })
        : emptyState(
            queryInput.value || date || venueId ? "No listings match" : archive ? "No past shows yet" :
              mode === "now" ? "Nothing confirmed as playing now" :
                mode === "tonight" ? "No listings for tonight" :
                  mode === "tomorrow" ? "No listings for tomorrow" :
                    mode === "weekend" ? "No listings for this weekend" : "No upcoming listings",
            queryInput.value || date || venueId ? "Clear a filter or choose another date or venue."
              : archive ? "Browse the music guide for current listings."
              : "Use the venue schedules for current information, or open Past shows.",
            2,
          );
    };
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (mobileFilterMedia?.matches && activeFilterDisclosure?.button === disclosureButton && activeFilterDisclosure.mobileExpanded) {
        activeFilterDisclosure.mobileExpanded = false;
        applyFilterDisclosureViewport();
        disclosureButton.focus();
      }
    });
    queryInput.addEventListener("input", draw);
    dateInput.addEventListener("change", draw);
    venueInput.addEventListener("change", draw);
    form.addEventListener("reset", function () {
      window.setTimeout(draw, 0);
    });
    draw();
  }

  function venueCard(venue, showsByVenue) {
    const local = chicagoTimeKey();
    const upcoming = showsByVenue.get(venue.id) || [];
    const count = upcoming.length;
    const playing = upcoming.find(event => isPlayingNow(event, local));
    const next = playing || upcoming[0];
    return [
      '<article class="grl-venue-card" data-venue-id="', escapeHTML(venue.id), '"><div class="room-overview">',
      listingPhoto("venues", venue) ? '<a class="grl-directory-image" href="#venue/' + encodeURIComponent(venue.id) + '" aria-label="View ' + escapeHTML(venue.name) + '">' + photoImage(listingPhoto("venues", venue), true, "directory") + '</a>' : "",
      '<div class="room-heading"><div class="grl-venue-card-top">',
      venue.partner === true ? partnerBadge(venue).trim() : "", "<span>",
      count ? count + (count === 1 ? " upcoming show" : " upcoming shows") : "Venue profile",
      "</span></div><h2><a href=\"#venue/",
      encodeURIComponent(venue.id),
      '">',
      escapeHTML(venue.name),
      '</a></h2><p class="grl-address">',
      escapeHTML(venue.address), "</p></div></div>",
      next ? '<a class="room-next" href="#show/' + encodeURIComponent(next.id) + '">' +
        (playing ? '<span class="room-live">Live now' : '<span>' + escapeHTML("Next · " + formatDate(next.date) + " · " + formatTime(next.time))) +
        '</span>' + escapeHTML(next.title || next.artist) + ' →</a>' : '',
      '<div class="grl-card-actions">', favoriteButton("venue", venue.id, venue.name, true),
      '<a href="#venue/', encodeURIComponent(venue.id), '">View venue</a>',
      '<a href="', escapeHTML(directionsURL(venue.address)), '" target="_blank" rel="noreferrer" aria-label="Get directions to ',
      escapeHTML(venue.name), '">Directions</a></div>',
      '<details class="room-info"><summary>About &amp; links</summary><p>',
      escapeHTML(venue.description), '</p><ul class="grl-chip-list" aria-label="Venue features">',
      venue.features.map(item => "<li>" + escapeHTML(item) + "</li>").join(""),
      '</ul><div class="grl-card-actions"><a href="', escapeHTML(safeURL(venue.url)),
      '" target="_blank" rel="noreferrer">Official site</a>', venueCalendarLink(venue),
      '</div></details></article>',
    ].join("");
  }

  let venueQuery = "";
  const directoryModes = { venues: "all", artists: "all" };

  function directoryTabs(kind) {
    return '<div class="directory-modes" role="group" aria-label="Filter ' + kind + '">' +
      [["all", "All"], ["tonight", "Tonight"], ["upcoming", "Upcoming"]].map(([key, label]) =>
        '<button type="button" data-mode="' + key + '" aria-pressed="' + (directoryModes[kind] === key) + '">' + label + '</button>'
      ).join("") + '<button type="button" data-reset>Reset</button></div>';
  }

  function bindDirectory(kind, input, draw) {
    const tabs = document.querySelector(".directory-modes");
    const reset = tabs.querySelector("[data-reset]");
    function update() {
      const current = directoryModes[kind];
      for (const button of tabs.querySelectorAll("[data-mode]")) {
        button.setAttribute("aria-pressed", String(button.dataset.mode === current));
      }
      reset.hidden = !input.value && current === "all";
      draw(current);
    }
    tabs.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button === reset) {
        input.value = "";
        input.focus({preventScroll:true});
      }
      directoryModes[kind] = button.dataset.mode || "all";
      update();
    });
    input.addEventListener("input", update);
    update();
  }

  function directoryVenues(query = "") {
    const words = searchableText(query).split(/\s+/);
    return catalog.venues.filter(venue => {
      const searchable = searchableText([venue.name, venue.address, ...venue.features, venue.description].join(" "));
      return words.every(word => searchable.includes(word));
    }).sort(compareVenuePriority);
  }

  function bindVenues() {
    const input = document.querySelector("#venue-search");
    input.value = venueQuery;
    bindDirectory("venues", input, mode => {
      venueQuery = input.value;
      const showsByVenue = new Map();
      for (const show of discoveryEvents("upcoming")) {
        if (!showsByVenue.has(show.venueId)) showsByVenue.set(show.venueId, []);
        showsByVenue.get(show.venueId).push(show);
      }
      const tonight = new Set(discoveryEvents("tonight").map(show => show.venueId));
      const venues = directoryVenues(venueQuery).filter(venue =>
        mode === "all" || (mode === "tonight" ? tonight : showsByVenue).has(venue.id)
      );
      document.querySelector("#venue-search-count").textContent =
        venues.length + (venues.length === 1 ? " venue" : " venues");
      document.querySelector("#venue-search-results").innerHTML = venues.length
        ? venues.map((venue,i) => {
          const boundary = !venueQuery.trim() && i && !venue.partner && venues[i-1].partner;
          const heading = boundary ? '<div class="venue-break"><h2>More venues</h2><a href="#inquiry/custom">Become a GRL Partner Venue →</a></div>' :
            (!i && venue.partner && !venueQuery.trim() ? '<div class="venue-break"><h2>GRL Partner Venues</h2></div>' : '');
          return heading + venueCard(venue, showsByVenue);
        }).join("")
        : emptyState("No matching venues", "Reset the filters to browse every venue.", 2);
    });
  }

  function venuesView() {
    return [
      '<section class="grl-page" aria-labelledby="venues-title"><header class="grl-page-head">',
      '<h1 id="venues-title">Venue guide</h1><a class="grl-music-guide-button" href="#map">Venue map</a>',
      '</header><div class="grl-venue-search"><label for="venue-search">Search venues</label>',
      '<input id="venue-search" type="search" placeholder="Name, street or feature" autocomplete="off">',
      '<span id="venue-search-count" role="status"></span></div>', directoryTabs("venues"), '<div class="grl-venue-grid" id="venue-search-results">',
      "</div></section>",
    ].join("");
  }

  // Recurring programs belong in the calendar and show archive, but they are
  // not artists unless Jaime has deliberately published a band profile for
  // that exact name. Named hosts and editorial aliases stay in the directory.
  const GENERIC_ARTIST_PROGRAMS = new Set([
    "dj night",
    "karaoke",
    "live band karaoke",
    "live music",
    "music bingo",
    "name that tune",
  ]);

  function isArtistDirectoryEvent(event) {
    const name = artistKey(event.artist);
    return !GENERIC_ARTIST_PROGRAMS.has(name) || Boolean(getBandProfile(event.artist));
  }

  function artistOnlyLinks(links) {
    return Object.fromEntries(Object.entries(links || {}).filter(([label]) =>
      !/^(venue\b|show info$|official event$)/i.test(label)
    ));
  }

  function artistDirectoryActions(record) {
    const choices = {
      ...(record.profile?.siteUrl || record.profile?.officialUrl ? {
        "Artist website": record.profile.siteUrl || record.profile.officialUrl,
      } : {}),
      ...(record.profile?.listenUrl ? { Listen: record.profile.listenUrl } : {}),
      ...artistOnlyLinks(record.links),
    };
    const rank = label => /website/i.test(label) ? 0 :
      /^instagram$/i.test(label) ? 1 :
        /^facebook$/i.test(label) ? 2 :
          /^linktree$/i.test(label) ? 3 :
            /^(youtube|bandsintown|reverbnation)$/i.test(label) ? 4 :
              /^(spotify|apple music|listen)/i.test(label) ? 5 :
                /live clip/i.test(label) ? 6 : 7;
    const seen = new Set();
    const links = Object.entries(choices)
      .map(([label, value], index) => ({ label, url: artistWebURL(value), index }))
      .filter(({ url }) => url)
      .sort((a, b) => rank(a.label) - rank(b.label) || a.index - b.index)
      .filter(({ url }) => {
        if (seen.has(url)) return false;
        seen.add(url);
        return true;
      })
      .slice(0, 2)
      .map(({ label, url }) => '<a href="' + escapeHTML(url) +
        '" target="_blank" rel="noopener noreferrer">' + escapeHTML(label) + ' ↗</a>');
    return links.join("");
  }

  function artistDirectoryRecords() {
    const local = chicagoTimeKey();
    const records = new Map();
    publicEvents().forEach(function (event) {
      if (!isArtistDirectoryEvent(event)) return;
      const id = artistFavoriteId(event.artist);
      if (!id) return;
      if (!records.has(id)) {
        const profile = getBandProfile(event.artist);
        const media = showMedia({ artist: event.artist });
        records.set(id, {
          id: id,
          artist: profile?.artist || event.artist,
          profile: profile,
          photo: profile?.photo || listingPhoto("artists", event) || media.photo,
          links: media.links,
          events: [],
          upcoming: [],
        });
      }
      const record = records.get(id);
      record.events.push(event);
      if (!hasEnded(event, local) && !cancelled(event)) record.upcoming.push(event);
      if (!record.photo) record.photo = listingPhoto("artists", event);
    });
    return Array.from(records.values()).sort(function (a, b) {
      return Number(Boolean(b.upcoming.length)) - Number(Boolean(a.upcoming.length)) || a.artist.localeCompare(b.artist);
    });
  }

  // A past listing is evidence of a scheduled date, not of a performance.
  function artistListingLink(event, label) {
    if (!event) return "";
    const venue = getVenue(event.venueId);
    const summary = [formatDate(event.date, true), formatTime(event.time), venue?.name].filter(Boolean).join(" · ");
    return '<a href="#show/' + encodeURIComponent(event.id) + '">' +
      escapeHTML(label + " · " + summary) + '</a>';
  }

  function artistDirectoryCard(record) {
    const next = record.upcoming.find(show => isPlayingNow(show)) || record.upcoming[0];
    const venue = next ? getVenue(next.venueId) : null;
    const last = next ? null : record.events.slice().reverse().find(event => !cancelled(event));
    return '<article class="grl-artist-card" data-artist-id="' + escapeHTML(record.id) + '">' +
      (record.photo ? '<a class="grl-artist-card-photo" href="' + escapeHTML(artistRoute(record.artist)) +
        '" aria-label="Open ' + escapeHTML(record.artist) + ' profile">' + photoImage(record.photo, true, "directory") + '</a>' : "") +
      '<div class="grl-artist-card-copy"><div class="grl-artist-card-heading"><h2><a href="' +
      escapeHTML(artistRoute(record.artist)) + '">' + escapeHTML(record.artist) + '</a></h2>' +
      favoriteButton("artist", record.id, record.artist, true) + '</div>' +
      (record.profile?.bio ? '<p>' + escapeHTML(record.profile.bio) + '</p>' : '') +
      (next ? '<p class="grl-artist-next"><span>' + (isPlayingNow(next) ? 'On stage' : 'Next show') + '</span><a href="#show/' + encodeURIComponent(next.id) + '">' +
        escapeHTML(formatDate(next.date) + " · ") + startedTimeMarkup(next, formatTime(next.time)) +
        liveNowMarkup(next) + '</a><a href="#venue/' +
        encodeURIComponent(next.venueId) + '">' + escapeHTML(venue?.name || "Venue TBA") + '</a></p>' :
        '<p class="grl-artist-next"><span>No upcoming date listed</span>' + artistListingLink(last, "Last listed") + '</p>') +
      '<div class="grl-card-actions">' + artistDirectoryActions(record) + '</div></div></article>';
  }

  let artistDirectoryQuery = "";

  function bindArtists() {
    const input = document.querySelector("#grl-artist-search");
    const results = document.querySelector("#grl-artist-results");
    const count = document.querySelector("#grl-artist-count");
    if (!input || !results || !count) return;
    input.value = artistDirectoryQuery;
    bindDirectory("artists", input, function drawArtists(mode) {
      artistDirectoryQuery = input.value;
      const scheduled = mode === "all" ? null : new Set(discoveryEvents(mode).map(show => artistFavoriteId(show.artist)));
      const words = searchableText(input.value).split(/\s+/).filter(Boolean);
      const records = artistDirectoryRecords().filter(function (record) {
        if (scheduled && !scheduled.has(record.id)) return false;
        const upcomingVenues = record.upcoming.map(event => getVenue(event.venueId)?.name || "").join(" ");
        const text = searchableText([record.artist, record.profile?.bio || "", upcomingVenues].join(" "));
        return words.every(word => text.includes(word));
      });
      count.textContent = records.length + (records.length === 1 ? " artist" : " artists");
      const visible = resultWindow(results, artistPage, JSON.stringify([mode, artistDirectoryQuery]), records, 12,
        "Artist directory", (a,b,i,j) => {
          const start = a.artist.slice(0,3), end = b.artist.slice(0,3);
          return (i+1) + "–" + (j+1) + " · " + start + (start === end ? "" : " – " + end);
        }, () => drawArtists(mode));
      results.innerHTML = records.length ? visible.map(artistDirectoryCard).join("") :
        emptyState("No matching artists", "Reset the filters to browse every artist.", 2);
    });
  }

  function artistsView() {
    return '<section class="grl-page grl-artists-page" aria-labelledby="grl-artists-title" data-grl-discovery>' +
      '<header class="grl-page-head">' +
      '<h1 id="grl-artists-title">Artist directory</h1><p class="grl-page-intro">Save an artist to follow their upcoming shows.</p>' +
      '</header>' +
      '<div class="grl-directory-search"><label for="grl-artist-search">Search artists</label>' +
      '<input id="grl-artist-search" type="search" placeholder="Artist or upcoming venue" autocomplete="off">' +
      '<span id="grl-artist-count" role="status"></span></div>' + directoryTabs("artists") + '<div class="grl-artist-grid" id="grl-artist-results"></div></section>';
  }

  function favoriteEvents(favorites = readFavorites(), subset = "all") {
    const local = chicagoTimeKey();
    const artists = new Set(subset === "venues" || subset === "shows" ? [] : favorites.artists);
    const venues = new Set(subset === "artists" || subset === "shows" ? [] : favorites.venues);
    const shows = new Set(subset === "artists" || subset === "venues" ? [] : favorites.shows);
    return publicEvents().filter(function (event) {
      if (cancelled(event) || hasEnded(event, local)) return false;
      return artists.has(artistFavoriteId(event.artist)) || venues.has(event.venueId) || shows.has(event.id);
    });
  }

  function personalizedFeedURL(favorites = readFavorites(), subset = "all", webcal = false) {
    const base = safeURL(window.GRL_FEED_URL);
    if (!base) return "";
    const url = new URL(base, window.location.href);
    ["artist", "venue", "show"].forEach(key => url.searchParams.delete(key));
    if (subset !== "venues" && subset !== "shows") {
      favorites.artists.slice().sort().forEach(id => url.searchParams.append("artist", id));
    }
    if (subset !== "artists" && subset !== "shows") {
      favorites.venues.slice().sort().forEach(id => url.searchParams.append("venue", id));
    }
    if (subset !== "artists" && subset !== "venues") {
      favorites.shows.slice().sort().forEach(id => url.searchParams.append("show", id));
    }
    return webcal ? url.href.replace(/^https?:/i, "webcal:") : url.href;
  }

  function savedCalendarCard(kind, title, copy, count, favorites) {
    if (kind !== "all" && (!favorites[kind]?.length || favorites[kind].length === favorites.artists.length + favorites.shows.length + favorites.venues.length)) return "";
    const subscribe = personalizedFeedURL(favorites, kind, true);
    if (!count && !subscribe) return "";
    return '<article class="grl-saved-calendar"><div><h3>' + escapeHTML(title) + '</h3><p>' + escapeHTML(copy) +
      '</p></div><div class="grl-card-actions">' + (count ? '<button type="button" data-grl-action="calendar-export" data-grl-calendar-saved="' +
      escapeHTML(kind) + '">Export .ics</button>' : '') + (subscribe ? '<a href="' + escapeHTML(subscribe) +
      '" data-grl-calendar-subscribe data-grl-calendar-saved="' + escapeHTML(kind) + '">Subscribe</a>' : '') + '</div></article>';
  }

  function savedChip(kind, id, label) {
    return '<li><a href="' + (kind === "artist" ? escapeHTML(artistRoute(label)) : kind === "venue" ?
      '#venue/' + encodeURIComponent(id) : '#show/' + encodeURIComponent(id)) + '">' + escapeHTML(label) + '</a>' +
      '<button type="button" data-grl-action="favorite" data-grl-favorite-kind="' + escapeHTML(kind) +
      '" data-grl-favorite-id="' + escapeHTML(id) + '" data-grl-favorite-label="' + escapeHTML(label) +
      '" aria-pressed="true" aria-label="Remove ' + escapeHTML(label) + '"><span aria-hidden="true">×</span></button></li>';
  }

  function savedView() {
    const favorites = readFavorites();
    const artists = artistDirectoryRecords().filter(record => favorites.artists.includes(record.id));
    const venues = catalog.venues.filter(venue => favorites.venues.includes(venue.id)).sort(compareVenuePriority);
    const shows = publicEvents().filter(event => favorites.shows.includes(event.id)).sort(compareGuideEvents);
    const events = favoriteEvents(favorites);
    const total = favorites.artists.length + favorites.venues.length + favorites.shows.length;
    const picks = !total ? discoveryEvents("upcoming").slice(0, 3) : [];
    const feed = personalizedFeedURL(favorites, "all", true);
    return '<section class="grl-page grl-saved-page" aria-labelledby="grl-saved-title" data-grl-discovery>' +
      '<header class="grl-page-head"><p class="grl-eyebrow">' + (tabFavorites ? "Saved until this tab reloads" : "Saved on this device") + '</p><h1 id="grl-saved-title">Your music.</h1>' +
      '<p class="grl-page-intro">Save artists, venues, and individual shows. Upcoming matches collect here automatically.</p>' +
      '<div class="grl-card-actions"><a href="#artists">Find artists</a><a href="#venues">Find venues</a><a class="grl-music-guide-button" href="#guide">Music guide</a></div></header>' +
      (!total ? emptyState("Nothing saved yet", "Use the star on any artist, venue, or show to build this page.", 2) +
        (picks.length ? '<section class="grl-section"><div class="grl-section-heading"><h2>Next shows</h2></div><div class="grl-event-list">' +
          picks.map(event => eventRow(event)).join("") + '</div></section>' : "") :
        '<section class="grl-saved-overview" aria-labelledby="grl-saved-items"><div class="grl-section-heading"><h2 id="grl-saved-items">Saved items</h2><span>' +
        total + '</span></div>' + (artists.length ? '<div><h3>Artists</h3><ul class="grl-saved-chips">' + artists.map(record =>
          savedChip("artist", record.id, record.artist)).join("") + '</ul></div>' : '') +
        (venues.length ? '<div><h3>Venues</h3><ul class="grl-saved-chips">' + venues.map(venue =>
          savedChip("venue", venue.id, venue.name)).join("") + '</ul></div>' : '') +
        (shows.length ? '<div><h3>Shows</h3><ul class="grl-saved-chips">' + shows.map(event =>
          savedChip("show", event.id, event.title)).join("") + '</ul></div>' : '') + '</section>' +
        '<section class="grl-section" aria-labelledby="grl-saved-shows-title"><div class="grl-section-heading"><h2 id="grl-saved-shows-title">Upcoming matches</h2><span>' +
        events.length + '</span></div><div class="grl-event-list">' + (events.length ? daySections(events) :
          emptyState("No upcoming matches", "Your saved artists and venues will appear here when new shows are listed.")) + '</div></section>' +
        '<section class="grl-saved-calendars" aria-labelledby="grl-saved-calendar-title"><div class="grl-section-heading"><div><p class="grl-eyebrow">Personal calendar</p>' +
        '<h2 id="grl-saved-calendar-title">Add to your calendar</h2></div></div>' +
        savedCalendarCard("all", "Everything saved", "Shows you saved or matched through an artist or venue.", events.length, favorites) +
        savedCalendarCard("artists", "Saved artists", "Upcoming shows by artists you follow.", favoriteEvents(favorites, "artists").length, favorites) +
        savedCalendarCard("venues", "Saved venues", "Upcoming shows at venues you follow.", favoriteEvents(favorites, "venues").length, favorites) +
        (feed ? '<p class="grl-calendar-note">Subscriptions update when shows change. If you change your saved list, replace the subscription. Export downloads a one-time copy.</p>' :
          '<p class="grl-calendar-note">Calendar export is ready. Live subscription becomes available when the public feed is connected.</p>') + '</section>') +
      '</section>';
  }

  function mapView(requested) {
    const venues = catalog.venues.slice().sort(compareVenuePriority).map(venue => {
      const pin = VENUE_COORDINATES[venue.id];
      return {
        ...venue, pin, photo: listingPhoto("venues", venue),
        directions: "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(venue.address),
        nextShow() {
          const local = chicagoTimeKey();
          const shows = upcomingForVenue(venue.id);
          const show = shows.find(event => isPlayingNow(event, local)) || shows[0];
          if (!show) return null;
          const date = show.date === local.date
            ? '<span class="grl-date-today">Today</span>' : escapeHTML(formatDate(show.date));
          return { id: show.id, title: show.title || show.artist,
            timeHTML: date + " · " + startedTimeMarkup(show, formatTime(show.time), local) + liveNowMarkup(show, local) };
        },
      };
    });
    return window.GRLCityMap.view(venues, requested);
  }

  function venueView(id) {
    const venue = getVenue(id);
    if (!venue) {
      return notFoundView(
        "Venue not found",
        "That venue is not in this directory.",
        "#venues",
        "Back to venues",
      );
    }
    const local = chicagoTimeKey();
    const events = publicEvents().filter(event => event.venueId === venue.id && !hasEnded(event, local));
    const venuePhoto = listingPhoto("venues", venue);
    return [
      '<section class="grl-page" aria-labelledby="venue-title" data-venue-id="', escapeHTML(venue.id),
      '"><a class="grl-back-link" href="#venues">Back to all venues</a>',
      photoHeader("grl-page-head grl-venue-hero", venuePhoto), '<div><p class="grl-eyebrow">Venue guide',
      partnerBadge(venue), '</p><h1 id="venue-title">',
      escapeHTML(venue.name),
      '</h1><p class="grl-page-intro">',
      escapeHTML(venue.description),
      '</p><div class="grl-venue-meta"><span>',
      escapeHTML(venue.address),
      '</span><a href="',
      escapeHTML(safeURL(venue.url)),
      '" target="_blank" rel="noreferrer">Official site</a>', venueProfileLinks(venue), '<a href="',
      escapeHTML(directionsURL(venue.address)),
      '" target="_blank" rel="noreferrer" aria-label="Get directions to ',
      escapeHTML(venue.name),
      '">Directions</a>',
      VENUE_COORDINATES[venue.id] ? '<a href="#map/' + encodeURIComponent(venue.id) + '">View on map</a>' : '',
      favoriteButton("venue", venue.id, venue.name), '</div></div>',
      creditedPhoto(venuePhoto, "grl-venue-photo"),
      '</header>', venueUpgrade(venue),notices('upcoming',venue.id),
      '<section class="grl-section" aria-labelledby="venue-shows-title"><div class="grl-section-heading">',
      '<h2 id="venue-shows-title">Upcoming shows</h2><a href="#shows-archive/' + encodeURIComponent(venue.id) + '">Past shows</a></div>',
      '<div class="grl-event-list">',
      events.length
        ? events
            .map(function (event) {
              return eventRow(event, { atVenue: true });
            })
            .join("")
        : emptyState(
            "No upcoming shows are listed here",
            venueCalendars.has(venue.id) ? "Check the event calendar above for the venue’s latest dates." :
              venue.id === "ajs-on-main" ? "Check venue updates above for news from AJ’s." :
                "Check the official site above for the venue’s latest schedule.",
          ),
      "</div></section>",
      venue.id==="tolberts"||venue.id==="willhoites"?'<a class="ed-stage" href="https://www.instagram.com/reel/'+(venue.id==="tolberts"?"DgA-wErNvYo":"DfxKCfYNUvn")+'/"><img loading="lazy" src="assets/dispatch/'+(venue.id==="tolberts"?"the-alternatives-tolberts-33s21.webp":"DfxKCfYNUvn.jpg")+'" alt=""><span>'+(venue.id==="tolberts"?"The Alternatives at Tolbert’s":"On stage at Willhoite’s")+' · Watch the reel ↗</span></a>':"",
      window.GRLScene.rail({venue:venue.id,shows:publicEvents()}),
      "</section>",
    ].join("");
  }

  function bandProfileView(artist) {
    const local = chicagoTimeKey();
    const matching = publicEvents().filter(event => artistKey(event.artist) === artistKey(artist) || artistFavoriteId(event.artist) === artistFavoriteId(artist));
    const published = getBandProfile(artist) || (matching[0] ? getBandProfile(matching[0].artist) : null);
    const profile = published || (matching[0] ? {
      artist: matching[0].artist, bio: "", listenUrl: "", siteUrl: "", officialUrl: "", photo: null,
    } : null);
    if (!profile) return notFoundView("Artist profile not found", "This artist is not in the current music guide.", "#artists", "Back to artists");
    const all = publicEvents().filter(event => artistKey(event.artist) === artistKey(profile.artist));
    const next = all.filter(event => !hasEnded(event, local) && !cancelled(event));
    const past = all.filter(event => hasEnded(event, local)).reverse();
    const featured = next.find(event => isPlayingNow(event)) || next[0];
    const listing = featured ? artistListingLink(featured, isPlayingNow(featured) ? "On stage" : "Next show") :
      artistListingLink(past.find(event => !cancelled(event)), "Last listed");
    const artistRecord = all[0] || { artist: profile.artist };
    const artistMedia = showMedia({ artist: profile.artist });
    const directoryPhoto = profile.photo || listingPhoto("artists", artistRecord) || artistMedia.photo;
    const photo = directoryPhoto ? creditedPhoto(directoryPhoto, "grl-band-photo") : "";
    const favoriteId = artistFavoriteId(profile.artist);
    return [
      '<section class="grl-page grl-band-page" aria-labelledby="grl-band-title">',
      '<a class="grl-back-link" href="#artists">Back to artists</a>',
      '<header class="grl-band-head', photo ? ' with-photo' : '', '"><div class="grl-band-copy">',
      '<p class="grl-eyebrow">Artist profile</p><h1 id="grl-band-title">', escapeHTML(profile.artist), '</h1>',
      profile.bio ? '<p class="grl-band-bio">' + escapeHTML(profile.bio) + '</p>' :
        listing ? '<p class="grl-band-bio">' + listing + '</p>' : "",
      '<div class="grl-band-actions">',
      favoriteButton("artist", favoriteId, profile.artist),
      profile.listenUrl ? '<a class="grl-button" href="' + escapeHTML(profile.listenUrl) + '" target="_blank" rel="noreferrer">Listen ↗</a>' : '',
      profile.siteUrl || profile.officialUrl ? '<a class="grl-button grl-button--outline" href="' +
        escapeHTML(profile.siteUrl || profile.officialUrl) + '" target="_blank" rel="noreferrer">' +
        (profile.siteUrl ? 'Artist website' : 'Official artist page') + ' ↗</a>' : '',
      window.GRLCommercial?.intakeOpen("booking") ?
        '<a class="grl-button" href="bookings.html?kind=booking&amp;artist=' +
          encodeURIComponent(profile.artist) + '">Ask GRL about booking</a>' : '',
      '</div>', performerLinks(artistOnlyLinks({ ...artistMedia.links,
        Website: profile.siteUrl || profile.officialUrl ? "" : artistMedia.links.Website,
        Listen: profile.listenUrl ? "" : artistMedia.links.Listen })), '</div>', photo, '</header>',
      '<section class="grl-section grl-band-listings" aria-labelledby="grl-band-next"><header class="grl-section-heading"><h2 id="grl-band-next">Upcoming shows</h2></header>',
      next.length ? '<div class="grl-event-list">' + next.map(event => eventRow(event, { omitProfile: true })).join("") + '</div>'
        : emptyState("No upcoming shows are listed", "Check the artist’s own channels for new dates."),
      '</section>',
      past.length ? '<section class="grl-section grl-band-listings" aria-labelledby="grl-band-past"><header class="grl-section-heading"><h2 id="grl-band-past">Past shows</h2></header>' +
        '<div class="grl-event-list">' + past.map(event => eventRow(event, { omitProfile: true, historical: true })).join("") + '</div></section>' : '',
      window.GRLScene.rail({artist:profile.artist,shows:all}),
      '<a class="grl-band-update" href="', escapeHTML(artistRoute(profile.artist, "submit-band")), '">Update this band profile</a>',
      '</section>',
    ].join("");
  }

  function showView(id) {
    const event = publicEvents().find(function (item) {
      return item.id === id;
    });
    if (!event) {
      return notFoundView(
        "Show not found",
        "That listing is not in this edition.",
        "#guide",
        "Back to the guide",
      );
    }
    const venue = getVenue(event.venueId);
    const sources = eventSources(event);
    const local = chicagoTimeKey();
    const media = showMedia(event, hasEnded(event, local));
    const artistPhoto = media.photo;
    const profile = getBandProfile(event.artist);
    const showTime = formatTime(event.time) + (event.endTime ? "–" + formatTime(event.endTime) : "");

    const status = cancelled(event)
      ? '<span class="grl-cancelled-label">Cancelled</span>'
      : hasEnded(event, local) ? '<span class="grl-archive-label">Past</span>' : "";
    const mediaLinks = (Array.isArray(event.mediaLinks) ? event.mediaLinks : []).concat(event.coverageUrl ? [{url:event.coverageUrl,label:event.coverageTitle||"See GRL coverage"}] : [])
      .map(link => ({ label: optionalString(link?.label), url: artistWebURL(link?.url) }))
      .filter(link => link.label && link.url);
    const sourceList = sources
      .map(function (source) {
        return (
          '<a href="' +
          escapeHTML(source.url) +
          '" target="_blank" rel="noreferrer">' +
          escapeHTML(source.label) +
          "</a>"
        );
      })
      .join("<br>");
    return [
      '<section class="grl-page grl-show-page" aria-labelledby="show-title" data-event-id="',
      escapeHTML(event.id), '" data-venue-id="', escapeHTML(event.venueId), '">',
      hasEnded(event, local) ? '<a class="grl-back-link" href="#shows-archive">Back to past shows</a>'
        : '<a class="grl-back-link grl-music-guide-button" href="#guide">Back to the music guide</a>',
      photoHeader("grl-gig-head", artistPhoto), '<div class="grl-gig-type">',
      '<p class="grl-gig-date">', status, escapeHTML(formatDate(event.date, true)), '</p>',
      '<h1 id="show-title">', escapeHTML(event.title), '</h1>',flags(event),
      '<p class="grl-gig-artist">' + artistLink(profile || { artist: event.artist },
        event.artist === event.title ? "Artist profile" : event.artist) + '</p>',
      '<p class="grl-gig-time">', startedTimeMarkup(event, showTime, local), liveNowMarkup(event, local), '</p>',
      venue ? '<a class="grl-gig-room" href="#venue/' + encodeURIComponent(venue.id) + '">' + escapeHTML(venue.name) + '</a>' +
        partnerBadge(venue) + mapAddress(venue, "grl-row-address") : '',
      '</div>', creditedPhoto(artistPhoto, "grl-performer-photo"), '</header>',
      '<div class="grl-show-grid"><section class="grl-show-info"><h2>Show details</h2>',
      performerLinks(media.links),
      cancelled(event) ? '<aside class="grl-source-note"><strong>This show is cancelled.</strong>' +
        (event.statusNote ? '<p>' + escapeHTML(event.statusNote) + '</p>' : '') + '</aside>' : '',
      event.summary ? '<p class="grl-show-lede">' + escapeHTML(event.summary) + '</p>' : '',
      event.sourceNote ? '<aside class="grl-source-note"><strong>Check before you go.</strong><p>' +
        escapeHTML(event.sourceNote) + '</p></aside>' : '',
      '<dl class="grl-show-facts">',
      event.genres ? '<div><dt>Program</dt><dd>' + escapeHTML(event.genres) + '</dd></div>' : '',
      '<div><dt>Admission</dt><dd>', escapeHTML(admissionText(event)), '</dd></div>',
      mediaLinks.length ? '<div><dt>Past coverage</dt><dd>' + mediaLinks.map(link =>
        '<a href="' + escapeHTML(link.url) + '" target="_blank" rel="noreferrer">' + escapeHTML(link.label) + '</a>'
      ).join("<br>") + '</dd></div>' : '',
      sources.length ? '<div><dt>Sources</dt><dd>' + sourceList +
        (event.verifiedAt ? '<br><small>Checked ' + escapeHTML(formatDate(event.verifiedAt, true)) + '</small>' : '') +
        '</dd></div>' : '', '</dl>',
      '<div class="grl-show-actions">', ticketAction(event),
      favoriteButton("show", event.id, event.title),
      !cancelled(event) ? '<button class="grl-button" type="button" id="grl-download-show">Add to calendar (.ics)</button>' : '',
      '<button class="grl-button grl-button--outline" type="button" id="grl-share-show">Share show</button>',
      changeLink(event),
      '</div><p id="grl-share-feedback" role="status"></p><label id="grl-share-manual" hidden>Copy show link',
      '<input type="url" readonly id="grl-share-url" autocomplete="off"></label>',
      '<a class="grl-band-update" href="', escapeHTML(artistRoute(profile?.artist || event.artist, "submit-band")),
      '">Update a band profile</a></section>',
      venue ? '<section class="grl-show-location"><h2><a href="#venue/' + encodeURIComponent(venue.id) +
        '">' + escapeHTML(venue.name) + '</a></h2>' + creditedPhoto(listingPhoto("venues", venue), "grl-location-photo", "location") +
        '<p class="grl-location-address">' + escapeHTML(venue.address) + '</p><div class="grl-card-actions">' +
        '<a href="' + escapeHTML(directionsURL(venue.address)) + '" target="_blank" rel="noreferrer" aria-label="Get directions to ' +
        escapeHTML(venue.name) + '">Directions</a><a href="' + escapeHTML(safeURL(venue.url)) +
        '" target="_blank" rel="noreferrer">Venue site</a></div></section>' : '',
      '</div></section>',
    ].join("");
  }

  function minutes(time) {
    const parts = time.split(":").map(Number);
    return parts[0] * 60 + parts[1];
  }

  function nextDate(date) {
    const parts = date.split("-").map(Number);
    const next = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + 1));
    return [
      next.getUTCFullYear(),
      String(next.getUTCMonth() + 1).padStart(2, "0"),
      String(next.getUTCDate()).padStart(2, "0"),
    ].join("-");
  }

  function icalDateTime(date, time) {
    return date.replaceAll("-", "") + "T" + time.replace(":", "") + "00";
  }

  function icalEscape(value) {
    return String(value == null ? "" : value)
      .replaceAll("\\", "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replaceAll(";", "\\;")
      .replaceAll(",", "\\,");
  }

  function foldICalLine(line) {
    const encoder = new TextEncoder();
    const rows = [];
    let current = "";
    Array.from(line).forEach(function (character) {
      if (encoder.encode(current + character).length > 73 && current) {
        rows.push(current);
        current = " " + character;
      } else {
        current += character;
      }
    });
    if (current) rows.push(current);
    return rows.join("\r\n");
  }

  function calendarStamp(date) {
    return date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  }

  function calendarText(eventList, name, calendarCatalog) {
    const feedCatalog = calendarCatalog || catalog;
    const generatedAt = calendarStamp(new Date());
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Grapevine Rocks Live//Music Guide//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:" + icalEscape(name),
      "X-WR-TIMEZONE:" + CALENDAR_TIMEZONE,
      "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
      "X-PUBLISHED-TTL:PT6H",
      "BEGIN:VTIMEZONE",
      "TZID:" + CALENDAR_TIMEZONE,
      "X-LIC-LOCATION:" + CALENDAR_TIMEZONE,
      "BEGIN:DAYLIGHT",
      "TZOFFSETFROM:-0600",
      "TZOFFSETTO:-0500",
      "TZNAME:CDT",
      "DTSTART:20070311T020000",
      "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU",
      "END:DAYLIGHT",
      "BEGIN:STANDARD",
      "TZOFFSETFROM:-0500",
      "TZOFFSETTO:-0600",
      "TZNAME:CST",
      "DTSTART:20071104T020000",
      "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU",
      "END:STANDARD",
      "END:VTIMEZONE",
    ];
    eventList.forEach(function (event) {
      const venue = feedCatalog.venues.find(function (candidate) {
        return candidate.id === event.venueId;
      });
      const sources = eventSources(event);
      const description = [
        event.summary || defaultSummary(event, venue),
        event.endTime ? "" : "End time not listed.",
        cancelled(event) ? "Cancelled." : "",
        cancelled(event) ? event.statusNote || "" : "",
        event.sourceNote || "",
      ]
        .concat(
          sources.map(function (source) {
            return "Source: " + source.label + " — " + source.url;
          }),
        )
        .filter(Boolean)
        .join("\n");
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + event.id + "@cmcnosky.github.io",
        "DTSTAMP:" + generatedAt,
        "SEQUENCE:" + feedCatalog.revision,
        "DTSTART;TZID=" +
          CALENDAR_TIMEZONE +
          ":" +
          icalDateTime(event.date, event.time),
      );
      if (event.endTime) {
        const endDate =
          minutes(event.endTime) <= minutes(event.time)
            ? nextDate(event.date)
            : event.date;
        lines.push(
          "DTEND;TZID=" +
            CALENDAR_TIMEZONE +
            ":" +
            icalDateTime(endDate, event.endTime),
        );
      }
      lines.push(
        "SUMMARY:" + icalEscape(event.title),
        "DESCRIPTION:" + icalEscape(description),
        "LOCATION:" +
          icalEscape(
            venue ? venue.name + ", " + venue.address : "Grapevine, TX",
          ),
        "CATEGORIES:" + icalEscape(event.genres),
      );
      if (sources[0]) lines.push("URL:" + sources[0].url);
      if (cancelled(event)) lines.push("STATUS:CANCELLED");
      lines.push(cancelled(event) ? "TRANSP:TRANSPARENT" : "TRANSP:OPAQUE", "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return (
      lines
        .map(function (line) {
          return foldICalLine(line);
        })
        .join("\r\n") + "\r\n"
    );
  }

  function calendarFeed(input) {
    const feedCatalog =
      typeof input === "undefined" ? catalog : normalizeCatalog(input);
    return calendarText(
      feedCatalog.events.slice().sort(function (a, b) {
        return (a.date + "T" + a.time).localeCompare(b.date + "T" + b.time);
      }),
      "Grapevine Rocks Live Calendar",
      feedCatalog,
    );
  }

  function downloadCalendarFile(content, fileName) {
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const objectURL = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectURL;
    link.download = fileName;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(objectURL);
    }, 1000);
  }

  function downloadCalendar() {
    downloadCalendarFile(
      calendarFeed(),
      "grapevine-rocks-live-calendar.ics",
    );
  }

  function downloadFavoriteCalendar(subset) {
    const events = favoriteEvents(readFavorites(), subset || "all");
    if (!events.length) return;
    const names = {
      all: "Saved Grapevine Music",
      artists: "Saved Grapevine Artists",
      venues: "Saved Grapevine Venues",
      shows: "Saved Grapevine Shows",
    };
    downloadCalendarFile(
      calendarText(events, names[subset] || names.all, catalog),
      "grapevine-rocks-live-saved-" + (subset || "all") + ".ics",
    );
  }

  function downloadShowCalendar(event) {
    const content = calendarText(
      [event],
      event.title + " — Grapevine Rocks Live",
      catalog,
    );
    const fileName =
      event.date +
      "-" +
      event.title
        .toLocaleLowerCase()
        .normalize("NFKD")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") +
      ".ics";
    downloadCalendarFile(content, fileName);
  }

  function bindShow(id) {
    const event = publicEvents().find(function (item) {
      return item.id === id;
    });
    if (!event) return;
    document.querySelector("#grl-download-show")?.addEventListener("click", function () {
      downloadShowCalendar(event);
    });
    document.querySelector("#grl-share-show")?.addEventListener("click", function () {
      shareShow(event, document.querySelector(".grl-show-page"));
    });
  }

  async function shareShow(event, scope) {
    const feedback = scope.querySelector("[data-share-feedback], #grl-share-feedback");
    const manual = scope.querySelector("[data-share-manual], #grl-share-manual");
    const field = manual?.querySelector("input");
    if (feedback) feedback.textContent = "";
    if (manual) manual.hidden = true;
    const root = new URL("./", window.location.href);
    const id = encodeURIComponent(event.id);
    let url = new URL("#show/" + id, root).href;
    if (catalogSource === "live" && window.GRLShowShareBase) {
      try {
        const target = new URL(window.GRLShowShareBase);
        const publishing = new URL(window.GRL_CATALOG_URL);
        if (target.protocol === "https:" && target.origin === publishing.origin &&
            target.pathname === "/public/show/" && !target.search && !target.hash &&
            !target.username && !target.password) url = new URL(id, target).href;
      } catch (_) { /* The original site link is always available. */ }
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: event.title + " | Grapevine Rocks Live", url });
        window.GRLTrack?.("shares", event.id);
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        if (feedback) feedback.textContent = "Show link copied.";
        window.GRLTrack?.("shares", event.id);
        return;
      } catch (_) { /* The selectable fallback below also works on HTTP. */ }
    }
    if (manual && field) {
      manual.hidden = false;
      field.value = url;
      field.focus();
      field.select();
    }
  }

  function notFoundView(title, copy, href, label) {
    return (
      '<section class="grl-page"><div class="grl-empty grl-empty--page"><h1>' +
      escapeHTML(title) +
      "</h1><p>" +
      escapeHTML(copy) +
      '</p><a class="' + (href === "#guide" ? 'grl-music-guide-button' : 'grl-button') + '" href="' +
      escapeHTML(href) +
      '">' +
      escapeHTML(label) +
      "</a></div></section>"
    );
  }

  let lastRenderedRouteKey = "";

  function render(route, id, options) {
    if (!handledRoutes.has(route)) return false;
    const main = document.querySelector("#main");
    if (!main) return false;
    let decodedId = "";
    try {
      decodedId = id ? decodeURIComponent(id) : "";
    } catch (error) {
      decodedId = "";
    }
    const routeKey = route + "/" + decodedId;
    const refreshing = options?.focus === false && routeKey === lastRenderedRouteKey;
    const preservedState = options?.listing || (refreshing
      ? {
          expandedEventIds: openShows(main),
          filterExpanded: activeFilterDisclosure?.button.isConnected === true &&
            activeFilterDisclosure.mobileExpanded === true,
        }
      : null);
    const guideMode = route === "guide" && ["now", "tonight", "tomorrow", "weekend"].includes(decodedId)
      ? decodedId : decodedId==="all" ? "upcoming" : "week";
    const directDate=route==="guide" && validDate(decodedId) ? decodedId : "";
    if (route === "guide") main.innerHTML = guideView(directDate?"upcoming":guideMode);
    if (route === "shows-archive") main.innerHTML = showArchiveView();
    if (route === "venues") main.innerHTML = venuesView();
    if (route === "venue") main.innerHTML = venueView(decodedId);
    if (route === "show") main.innerHTML = showView(decodedId);
    if (route === "artist") main.innerHTML = bandProfileView(decodedId);
    if (route === "artists") main.innerHTML = artistsView();
    if (route === "saved") main.innerHTML = savedView();
    if (route === "map") main.innerHTML = mapView(decodedId);
    if (route === "guide") bindGuide(directDate?"upcoming":guideMode, directDate?{filters:{query:"",date:directDate,venue:""}}:preservedState);
    if (route === "shows-archive") {
      const room = decodedId && getVenue(decodedId);
      const filters = { query: "", date: "", venue: room ? room.id : "" };
      bindGuide("archive", refreshing || preservedState?.filters ? preservedState : { filters });
    }
    if (route === "venues") bindVenues();
    if (route === "show") bindShow(decodedId);
    if (route === "artists") bindArtists();
    if (route === "map") window.GRLCityMap.bind();
    restoreOpenShows(preservedState?.expandedEventIds);
    refreshTimeStates();
    document.title =
      (main.querySelector("h1")?.textContent || "Music guide") +
      " | Grapevine Rocks Live";
    const heading = main.querySelector("h1");
    if (heading && (!options || options.focus !== false)) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    lastRenderedRouteKey = routeKey;
    return true;
  }

  function publicCatalog() {
    const output = clone(catalog);
    output.shows = output.events;
    delete output.events;
    return output;
  }

  let catalogFlight, lastAttempt = 0, catalogStale = false;
  function refreshCatalog(force = false) {
    if (catalogFlight) return catalogFlight;
    if (!force && Date.now() - lastAttempt < 30000) {
      return Promise.resolve({source: catalogSource, revision: catalog.revision, stale: catalogStale});
    }
    lastAttempt = Date.now();
    catalogFlight = loadOwnerCatalog().then(result => {
      if (catalogStale !== Boolean(result.stale)) {
        catalogStale = Boolean(result.stale);
        if (typeof window.dispatchEvent === "function" && typeof window.CustomEvent === "function") {
          window.dispatchEvent(new window.CustomEvent("grl:catalog-status", {detail: result}));
        }
      }
      return result;
    }).finally(() => { catalogFlight = null; });
    return catalogFlight;
  }
  const catalogReady = refreshCatalog(true);

  function watchPhoto(panel) {
    const image = panel.querySelector('.grl-detail-shot[data-room-backup] img[src^="https://"]');
    if (!image || image.complete) return;
    window.setTimeout(() => {
      if (image.isConnected && !image.complete) {
        // Keep the performer request alive. Busy connections can queue it
        // behind other images, so a late success should reclaim its own card.
        const frame = image.closest("figure");
        const portrait = panel.classList.contains("grl-portrait");
        replaceFailedImage({target:image});
        const temporary = panel.querySelector('.grl-detail-shot[data-kind="venue"]');
        if (!temporary || !frame || frame.dataset.kind !== "performer") return;
        image.addEventListener("load", () => {
          if (!temporary.isConnected || Math.max(image.naturalWidth, image.naturalHeight) < 400) return;
          temporary.replaceWith(frame);
          panel.classList.toggle("grl-portrait", portrait);
        }, {once:true});
      }
    }, 6500);
  }

  function replaceFailedImage(event) {
    if (event.target.tagName !== "IMG") return;
    const holder = event.target.closest(".grl-detail-shot, .grl-photo, .grl-listing-images figure, .grl-directory-image, .grl-tonight-photo");
    if (!holder) return;
    const parent = holder.parentElement;
    if (holder.dataset.roomBackup) {
      const venue = getVenue(holder.dataset.roomBackup);
      // Replace the entire figure, including its zoom link, alt and credit.
      // A broken owner-supplied room photo can still use the local original.
      const original = window.GRLPhotos?.venues?.[venue?.id];
      const src = event.target.getAttribute("src");
      const room = holder.dataset.kind === "performer" ? listingPhoto("venues", venue)
        : src === original?.src ? original.backup : original;
      if (room && room.src !== src) {
        parent.classList.remove("grl-portrait");
        holder.outerHTML = showPhoto(venueShot(venue, room), room === original?.backup ? null : venue);
        return;
      }
    }
    holder.remove();
    if (holder.classList.contains("grl-detail-shot")) return;
    if (parent.classList.contains("grl-listing-images")) {
      parent.classList.remove("paired");
      if (!parent.children.length) {
        parent.closest(".grl-event-row")?.classList.remove("with-media");
        parent.remove();
      }
    } else {
      parent.classList.remove("with-photo");
    }
  }
  if (typeof document !== "undefined") {
    document.addEventListener("error", replaceFailedImage, true);
    document.addEventListener("load", event => {
      const img = event.target;
      if (img.tagName === "IMG" && img.closest(".grl-detail-shot[data-room-backup]") &&
          Math.max(img.naturalWidth, img.naturalHeight) < 400) replaceFailedImage(event);
    }, true);
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
      const toggle = event.target.closest(".grl-event-row.is-expanded")?.querySelector(".grl-details-toggle");
      if (!toggle) return;
      event.preventDefault();
      setInlineDetailsExpanded(toggle, false);
      toggle.focus();
    });
    document.addEventListener("click", function (event) {
      const tonightToggle = event.target.closest("[data-grl-tonight-toggle]");
      if (tonightToggle) {
        setTonightExpanded(tonightToggle, tonightToggle.getAttribute("aria-expanded") !== "true");
        return;
      }
      const shortcut = event.target.closest("[data-show-action]");
      if (shortcut) {
        const id = shortcut.closest(".grl-event-row")?.dataset.eventId;
        const show = publicEvents().find(item => item.id === id);
        if (!show) return;
        if (shortcut.dataset.showAction === "share") shareShow(show, shortcut.closest(".grl-inline-details"));
        if (shortcut.dataset.showAction === "calendar" && !cancelled(show) && !hasEnded(show, chicagoTimeKey())) downloadShowCalendar(show);
        return;
      }
      // The headline, time and disclosure control share one action. Real links
      // and actions inside the open panel keep their normal behavior.
      const details = event.target.closest(".grl-details-toggle") ||
        (!event.target.closest("a,button,.grl-inline-details") && !window.getSelection()?.toString() &&
          event.target.closest(".bill-show")?.querySelector(".grl-details-toggle"));
      if (details) {
        setInlineDetailsExpanded(details, details.getAttribute("aria-expanded") !== "true");
        details.focus({preventScroll:true});
        return;
      }
      const favorite = event.target.closest("[data-grl-favorite-kind][data-grl-favorite-id]");
      if (favorite) {
        const kind = favorite.dataset.grlFavoriteKind;
        const id = favorite.dataset.grlFavoriteId;
        const collection = favoriteCollection(kind);
        if (!collection || !id) return;
        const favorites = readFavorites();
        const index = favorites[collection].indexOf(id);
        if (index >= 0) favorites[collection].splice(index, 1);
        else favorites[collection].push(id);
        writeFavorites(favorites);
        const saved = index < 0;
        document.querySelectorAll("[data-grl-favorite-kind][data-grl-favorite-id]").forEach(button => {
          if (button.dataset.grlFavoriteKind !== kind || button.dataset.grlFavoriteId !== id) return;
          button.classList.toggle("is-saved", saved);
          button.setAttribute("aria-pressed", String(saved));
          const label = button.dataset.grlFavoriteLabel || "item";
          button.setAttribute("aria-label", (saved ? "Remove " : "Save ") + label);
          const copy = button.querySelector(".grl-save-label");
          if (copy) copy.textContent = saved ? "Saved" : "Save";
        });
        window.dispatchEvent(new CustomEvent("grl:favorites-change", { detail: { kind, id, saved } }));
        if (document.querySelector(".grl-saved-page")) render("saved", "", { focus: false });
        return;
      }
      const savedExport = event.target.closest("[data-grl-action=\"calendar-export\"][data-grl-calendar-saved]");
      if (savedExport) {
        event.preventDefault();
        downloadFavoriteCalendar(savedExport.dataset.grlCalendarSaved);
        return;
      }
      const trigger = event.target.closest("[data-grl-calendar-download]");
      if (trigger) {
        event.preventDefault();
        downloadCalendar();
      }
    });
  }

  window.GRLGuide = Object.freeze({
    render: render,
    homeRows: homeRows,
    editorialRows(mode,limit=Infinity) {
      const items=discoveryEvents(mode).slice().sort(compareGuideEvents);
      // Keep a full day together even when the homepage list is collapsed.
      const visible = mode === "tonight" || items.length <= limit ? items :
        items.filter(show => show.date <= items[limit - 1].date);
      const local=chicagoTimeKey();
      const fallback=mode==="tonight"&&!items.length?(discoveryEvents("upcoming").length?"":'<p>'+escapeHTML(lastListingNote(local))+'</p>')+postedGuideLink(local.date):"";
      const hasMore = items.length > visible.length;
      // Leave routine closures in the full guide and venue profiles.
      const notes = scheduleNotes(mode).filter(n =>
        !/^\s*closed[.!]?\s*$/i.test(n.title) && (!hasMore || n.date <= visible.at(-1)?.date));
      const html = mode === "tonight" && visible.length
        ? '<div class="bill-grid">'+visible.map(e=>eventRow(e,{homeLocal:local,grouped:true})).join("")+'</div>'+renderNotes(notes,true)
        : daySections(visible,{notes});
      return {count:items.length, fallback, html, hasMore};
    },
    openShows,
    restoreOpenShows,
    tonightView: tonightView,
    setTonightExpanded: setTonightExpanded,
    refreshNextSet: refreshNextSet,
    homeSchedule: getHomeSchedule,
    homeSponsor: () => sponsorPlacement(chicagoDateKey()),
    handles: function (route) {
      return handledRoutes.has(route);
    },
    getShows: function () {
      return clone(publicEvents());
    },
    getVenues: function () {
      return clone(catalog.venues.slice().sort(compareVenuePriority));
    },
    getCatalog: publicCatalog,
    upcomingForVenue: function (id) { return clone(upcomingForVenue(id)); },
    catalogStatus: function () {
      return { source: catalogSource, revision: catalog.revision };
    },
    ready: catalogReady,
    refresh: refreshCatalog,
    calendarFeed: calendarFeed,
    favorites: function () { return clone(readFavorites()); },
    favoriteFeedURL: function (subset, webcal) {
      return personalizedFeedURL(readFavorites(), subset || "all", Boolean(webcal));
    },
    playingNow: function () { return clone(playingNowEvents()); },
    refreshTimeStates: refreshTimeStates,
    calendarLinks: function () {
      return {
        download: listingEvents("upcoming").length ? CALENDAR_DOWNLOAD : "",
        subscribe: calendarSubscribeURL(),
      };
    },
    downloadCalendar: downloadCalendar,
  });
})();
