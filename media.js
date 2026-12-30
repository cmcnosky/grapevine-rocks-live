// Selected posts through Dec 27, 2026. Follower counts are dated separately below.
// Links may open an account or sign-in prompt depending on the platform.
window.GRLSocial = {
  profiles: [
    {
      label: "Instagram",
      handle: "@grapevinerockslive",
      url: "https://www.instagram.com/grapevinerockslive/",
    },
    {
      label: "Facebook",
      handle: "GrapevineRocksLive",
      url: "https://www.facebook.com/GrapevineRocksLive/",
    },
    {
      label: "TikTok",
      handle: "@grapevinerockslive",
      url: "https://www.tiktok.com/@grapevinerockslive",
    },
    {
      label: "Threads",
      handle: "@grapevinerockslive",
      url: "https://www.threads.com/@grapevinerockslive",
    },
    {
      label: "YouTube",
      handle: "@GrapevineRocksLive",
      url: "https://www.youtube.com/@GrapevineRocksLive",
    },
  ],
  // Public profile snapshots, Dec 27 in Grapevine (Dec 28 UTC). Each
  // platform counts its own followers, and some people follow several.
  audience: {
    date: "2026-12-27",
    followers: { Facebook: 4495, Instagram: 1818, TikTok: 1447, Threads: 45 },
  },
  episodes: [
    {
      title: "James C. of Chez Fabien",
      series: "real-bartenders",
      platform: "Instagram",
      url: "https://www.instagram.com/reel/DhZazeiNezO/",
      date: "Dec 25, 2026",
      description:
        "A Christmas Day episode of The Real Bartenders of Grapevine featuring James C. of Chez Fabien.",
    },
    {
      title: "Incognito at Tolbert’s",
      series: "melissa-on-main",
      platform: "Instagram",
      url: "https://www.instagram.com/reel/Dg4OYoKNBLS/",
      date: "Dec 13, 2026",
      description: "Melissa catches Incognito up close, with help from Elexis on the dance floor.",
    },
    {
      title: "Kelly’s Halloween dispatch",
      series: "party-like-kelly",
      platform: "Instagram",
      url: "https://www.instagram.com/reel/DfFKxopN1Co/",
      date: "Oct 29, 2026",
      description: "Kelly Wheeler checks in with a Halloween message for Grapevine.",
    },
    {
      title: "Saturday Night with Melissa On Main",
      series: "melissa-on-main",
      platform: "TikTok",
      url: "https://www.tiktok.com/@grapevinerockslive/video/7718538617685052685",
      date: "Dec 12, 2026",
      description: "GRL’s Saturday-night live music picks for Melissa On Main.",
    },
    {
      title: "Nov. 20–22 Live Music Guide",
      series: "live-music-guide",
      platform: "Instagram",
      url: "https://www.instagram.com/p/Df6zjpSFMKI/",
      date: "Nov 19, 2026",
      description:
        "The Friday–Sunday guide, paired with a separate Carol of Lights calendar and parking information.",
    },
    {
      title: "Alister King",
      series: "real-bartenders",
      platform: "Instagram",
      url: "https://www.instagram.com/reel/Df3BniVt2Sc/",
      date: "Nov 17, 2026",
      description:
        "The Real Bartenders of Grapevine visits Alister King of the VFW and Elks Lodge.",
    },
    {
      title: "Ashmore at Tolbert’s",
      series: "melissa-on-main",
      platform: "Instagram",
      url: "https://www.instagram.com/reel/Df9K4tntCbB/",
      date: "Nov 20, 2026",
      description:
        "A Tolbert’s performance captured by Gary and Melissa and published with the #melissaonmain tag.",
    },
    {
      title: "Late Night Lauren · Episode 2",
      series: "late-night-lauren",
      platform: "Instagram",
      url: "https://www.instagram.com/reel/De6HA6JN9w8/",
      date: "Oct 25, 2026",
      description:
        "Lauren Jackson takes the microphone to AJ’s on Main and puts local rock stars in the spotlight.",
    },
    {
      title: "Gary’s Rock Run Starts Here",
      series: "garys-rock-run",
      platform: "Instagram",
      url: "https://www.instagram.com/reel/Dd_32adNwnf/",
      date: "Oct 2, 2026",
      description:
        "The launch-night invitation follows Gary and his camera from show to show around Grapevine.",
    },
    {
      title: "The Alternatives at Tolbert’s",
      series: "garys-rock-run",
      platform: "Instagram",
      url: "https://www.instagram.com/reel/DbNA6WHtFmB/",
      date: "Jul 25, 2026",
      description: "Gary takes us right up to the stage for The Alternatives.",
    },
    {
      title: "GrapeFest Live Music Guide",
      series: "live-music-guide",
      platform: "Instagram",
      url: "https://www.instagram.com/p/DdWfQ6hlHMA/",
      date: "Sep 16, 2026",
      description:
        "Four days of GrapeFest music organized into four saveable calendars.",
    },
    {
      title: "Meet Jaime",
      series: "features",
      platform: "Instagram",
      url: "https://www.instagram.com/reel/DcsJi0btzxQ/",
      date: "Aug 30, 2026",
      description:
        "Jaime introduces herself and explains why she started Grapevine Rocks Live.",
    },
    {
      title: "This Week in Grapevine",
      series: "live-music-guide",
      platform: "Instagram",
      url: "https://www.instagram.com/p/DaMro4CjV06/",
      date: "Jun 30, 2026",
      description:
        "The earliest currently visible Instagram guide introduces GRL’s local music roundup.",
    },
  ],
};

// Each pick points to a first-party post. Dates and post formats come from
// the Instagram index. Outing dates describe the local night of the show.
const littleQueenAtTolberts = {
  code: "DhSR2aGNDaJ", artist: "Little Queen", venue: "tolberts",
  note: "Gary and Melissa caught Little Queen on stage at Tolbert’s.",
};
window.GRLSocial.programs = {
  "garys-rock-run": {
    title: ["Gary’s", "Rock Run"],
    intro: "If you’ve walked into Tolbert’s, Gary may have been the first to say hello. Give him a camera and a Friday night and he’ll take you from the beer garden at Hop & Sting to the dance floor on Main Street. Missed a show? Gary might’ve caught it for you.",
    groups: [
      // The last clip was posted just after midnight. Keep the stops in run order.
      { name: "One night with Gary", night: "2026-12-18", sequence: true, picks: [
        { code: "DhHK0E8tnaf", artist: "Jacob Furr", venue: "hop-and-sting" },
        { code: "DhHkzgmNOiI", artist: "Reanimate 1988", venue: "third-rail" },
        { code: "DhHm8PKt9NI", artist: "Brendon Preece", venue: "ajs-on-main" },
        { code: "DhHpbhItK5D", artist: "The Songs Remain", venue: "tolberts" },
      ] },
      { name: "At Tolbert’s", picks: [
        littleQueenAtTolberts,
        { code: "DhPiISJtbo3", artist: "Trinity River Ramblers", venue: "tolberts", note: "Gary caught the Trinity River Ramblers at Tolbert’s during Christmas week." },
      ] },
      { name: "Five stops with Gary", night: "2026-12-11", picks: [
        { code: "Dg1Uftptr8f", artist: "Green Lincoln", venue: "hop-and-sting", note: "First stop, the Hop & Sting beer garden for a bluegrass set." },
        { code: "Dg1W336NRIq", artist: "Gen X Blossoms", venue: "third-rail", note: "Back to the ’90s with “Hey Jealousy” at Harvest Hall." },
        { code: "Dg1hUucty4-", artist: "Corey Breedlove", venue: "hotel-vin-lobby", note: "Gary ducks into Hotel Vin for Live in the Living Room." },
        { code: "Dg1kTm9tYpT", artist: "Darron Williams", venue: "ajs-on-main", note: "Gary and Melissa catch the crowd spilling out onto Main Street." },
        { code: "Dg2eLuItqnd", artist: "Fossil Rock", venue: "tolberts", note: "A night of ’70s rock classics from the stage at Tolbert’s." },
      ] },
      { name: "Behind the camera", picks: [
        { code: "Dg09YnmjcKQ", title: "Gary’s Friday lineup", image: "series/Dg09YnmjcKQ.webp", note: "Swipe through the original Dec 11 announcement for the night’s schedule." },
        { code: "DcHfKxExSq5", title: "Meet Gary", image: "series/gary-at-the-door-v2.webp", venue: "tolberts", note: "Step up to the host stand at Tolbert’s and meet the man who photographs so many of our shows." },
        { code: "Dd_32adNwnf", title: "The first Rock Run invitation", image: "series/Dd_32adNwnf.webp", note: "Gary invites Grapevine out for the launch of his Friday night rounds." },
        { code: "DbNA6WHtFmB", artist: "The Alternatives", venue: "tolberts", image: "dispatch/the-alternatives-tolberts-33s21-restored-v1-240.webp", note: "Before the first Rock Run, Gary was already up front filming The Alternatives." },
      ] },
    ],
  },
  "melissa-on-main": {
    title: ["Melissa", "on Main"],
    intro: "When Gary headed to Terlingua for the chili cookoff, Melissa Bass picked up the camera. She already knew the bands by heart. Ask her about Ashmore or 90 Proof Country and you’ll see why.",
    groups: [
      { name: "Christmas weekend coverage", picks: [
        { code: "DhckgOotrXd", artist: "90 Proof Country", venue: "tolberts", note: "Melissa and Elexis capture 90 Proof Country bringing the party to Tolbert’s." },
        { code: "DhcFUEvt4Oe", artist: "Little Queen", venue: "third-rail", note: "Melissa shares Little Queen’s second Grapevine show that week, this time at Third Rail." },
      ] },
      { name: "At Tolbert’s", picks: [
        littleQueenAtTolberts,
      ] },
      { name: "Saturday with Melissa", night: "2026-12-12", sequence: true, picks: [
        { code: "Dg4CDT4tPpG", artist: "Graceland Ninjaz", venue: "third-rail", note: "Melissa starts at Harvest Hall with mashups and a little Elvis swagger." },
        { code: "Dg4IY07NEBe", image: "series/Dg4IY07NEBe.webp", artist: "Brendon Preece", venue: "ajs-on-main", note: "A patio set with a little camera help from Lauren and Cody." },
        { code: "Dg4OYoKNBLS", artist: "Incognito", venue: "tolberts", note: "Melissa covers the stage while Elexis gets the view from the dance floor." },
        { code: "Dg4eKPfNcqV", artist: "One Last Remedy", venue: "willhoites", note: "Kelly Wheeler joins Melissa for the show, with Donaven and the crew behind the bar." },
      ] },
      { name: "More from Melissa", picks: [
        { code: "Dg3TozEFHzg", title: "Melissa’s Saturday lineup", image: "series/Dg3TozEFHzg.webp", note: "The original Dec 12 guide includes the acts at each venue and set times." },
        { code: "DfX5C0ItDbp", title: "Meet Melissa Bass", image: "series/melissa-portrait-v4.webp", note: "From Johnny Cash to Ashmore, get to know the music Melissa loves." },
        { code: "DgCVYKWNRak", artist: "Cherry Bomb", venue: "tolberts", note: "A tribute to the women of rock on Main Street." },
        { code: "Df9K4tntCbB", artist: "Ashmore", venue: "tolberts", image: "dispatch/Df9K4tntCbB.jpg", note: "Gary and Melissa team up to film one of Melissa’s favorite bands." },
        { code: "DfxKCfYNUvn", artist: "Mission 5", venue: "willhoites", image: "dispatch/DfxKCfYNUvn.jpg", note: "The crowd asks for an encore. Mission 5 obliges." },
        { code: "7718538617685052685", title: "Melissa’s Saturday picks", image: "series/melissa-on-location-v4.webp" },
      ] },
    ],
  },
  "party-like-kelly": {
    title: ["Party Like", "Kelly"],
    intro: "Kelly Wheeler was the subject of GRL’s first mini rock documentary. Now she’s the one with the mic, whether she’s out on the lake with four bands or hosting an ugly sweater contest at Willhoite’s.",
    groups: [
      { name: "Kelly on location", picks: [
        { code: "DhTYZFlt_Cc", title: "Willhoite’s Christmas bash", venue: "willhoites", note: "Kelly Wheeler hosts the ugly sweater contest during karaoke with DJ Mike Wilson, with birthday wishes for Laura and a send-off for Sarah’s last shift." },
        { code: "Dgx_B3dT7DG", title: "Parade of Lights", note: "Kelly catches the lights, the bubbles, and the crowd lining Main Street." },
        { code: "DgTWY-XtAjK", image: "photos/shows/sleigher-502552da.webp", title: "Sleigher at Carol of Lights", artist: "Sleigher", note: "Kelly and Nolin Wheeler cover the start of Sleigher’s holiday season." },
        { code: "Dg5pIB1NNqy", image: "series/Dg5pIB1NNqy.webp", title: "From karaoke to lead singer", artist: "Red Solo Cup Tx.", venue: "grapevine-elks", note: "Kelly helps capture Chris Eric’s Grapevine debut with Red Solo Cup Texas after his karaoke start at Willhoite’s." },
        { code: "DfFKxopN1Co", title: "Kelly’s Halloween dispatch", note: "Costumes on, ride home sorted. Kelly checks in with a Halloween safety message." },
        { code: "DbjkgazNVc4", title: "Meet Kelly Wheeler", image: "series/DbjkgazNVc4.webp", note: "GRL’s first mini rock documentary introduces the local real estate agent you’ll spot at shows all over town." },
        { code: "DeXfdHstnIH", title: "Concert on Lake Grapevine", image: "dispatch/DeXfdHstnIH.jpg", note: "Four bands and daylight for a change. Kelly reports from the waterfront." },
      ] },
    ],
  },
  "real-bartenders": {
    title: ["The Real Bartenders", "of Grapevine"],
    intro: "Donaven Richie of Willhoite’s wanted the people who hear everyone else’s stories to get a turn behind the microphone. His coworkers started with him.",
    groups: [
      { name: "Episodes", picks: [
        // GRL original, 00:49.55. Runtime rounded to the nearest second.
        { code: "DhZazeiNezO", still: "series/james-chez-fabien-DhZazeiNezO.jpg", runtime: "2:55", title: "James C. of Chez Fabien", venue: "chez-fabien", image: "series/DhZazeiNezO.jpg", note: "The Christmas Day episode introduces James C. of Chez Fabien." },
        { code: "Df3BniVt2Sc", title: "Alister King", venue: "airport-cities-vfw", also: "grapevine-elks", image: "series/Df3BniVt2Sc.webp", note: "Meet the Grapevine dad and soccer coach who makes people feel at home at both the VFW and the Elks Lodge." },
        { code: "De-TDy1N-Iy", title: "Donaven Richie", venue: "willhoites", image: "series/real-bartenders-v1.webp", note: "In the premiere, Sarah, Jess, and Dawn tell us what makes Donaven special." },
      ] },
      { name: "Series trailer", picks: [
        { code: "DeuUFDIN-_T", title: "The series trailer", image: "bartenders.webp", note: "See the original announcement and tag a bartender you’d like GRL to interview." },
      ] },
    ],
  },
  "late-night-lauren": {
    title: ["Late Night", "Lauren"],
    intro: "Lauren Jackson hands the microphone to the people who came to see the show. Start at AJ’s karaoke night, then meet the neighbors raising money to pay off students’ lunch debt.",
    groups: [
      { name: "Episodes and features", picks: [
        // GRL original, 00:03.69.
        { code: "DhRZGXNt2tD", still: "series/lauren-main-street-DhRZGXNt2tD.jpg", runtime: "2:36", title: "The Christmas Episode", note: "Lauren Jackson takes the mic to Main Street in search of live music and Christmas cheer." },
        { code: "DgxkU5WNjxr", title: "Elevate Our City", note: "Kathleen Bryant talks with Lauren about raising money to pay off local students’ lunch debt." },
        { code: "DgOsee7NEvl", title: "Thanksgiving on Main", venue: "tolberts", also: "chill", additional: "ajs-on-main", note: "Lauren catches up with Andy Pearce at Tolbert’s, Darron Williams at AJ’s, and DJ Junior at Chill." },
        { code: "DfG8YTAtmhG", title: "Karaoke with DJ Mike", venue: "ajs-on-main", note: "Rylee Burk and Chris McPike join Lauren for karaoke." },
        { code: "De6HA6JN9w8", title: "Episode 2 at AJ’s", venue: "ajs-on-main", note: "Lauren turns the microphone over to the local rock stars at AJ’s on Main." },
        { code: "DeV2YqUtEEp", title: "Meet Lauren Jackson", image: "dispatch/DeV2YqUtEEp.jpg", venue: "willhoites", also: "chill", note: "Lauren’s first two stops take her from Willhoite’s to Chill." },
        { code: "DeUm_G3ty5J", title: "The Late Night Lauren trailer", note: "Meet Lauren Jackson before her first night on Main Street with the GRL microphone." },
      ] },
      { name: "Coverage shared by Lauren", picks: [
        { code: "DhdogQLtTjL", title: "Not That Band at Willhoite’s", artist: "Not That Band", venue: "willhoites", image: "series/DhdogQLtTjL.jpg", note: "Lauren and friends share the dance-floor view as Not That Band brings a ’90s party to Willhoite’s." },
        { code: "Dhdkr1gtEaL", title: "Sylvester Jones Jr. at PIAF", artist: "Sylvester Jones Jr.", venue: "piaf", image: "series/Dhdkr1gtEaL.jpg", note: "Lauren shares Sylvester Jones Jr. playing on the rooftop patio at PIAF." },
      ] },
    ],
  },
  "live-music-guide": {
    title: ["Live Music", "Guide"],
    intro: "Find GRL’s weekday, weekend and holiday guides here. Check the current listings and venue schedules before heading out.",
    groups: [
      { name: "Guide editions", picks: [
        // Dated editions also link from the guide while they are current in Grapevine.
        { code: "DhOdaT2tWqr", startDate: "2026-12-21", endDate: "2026-12-27", title: "Dec 21–27, 2026", note: "Santa’s Live Music Guide covers Christmas week, including music bingo, karaoke and Saturday’s full lineup." },
        { code: "Dg773s_NX4e", image: "series/Dg773s_NX4e.webp", title: "Dec 14–17, 2026", note: "Weeknight rock, country, holiday concerts, open jams, karaoke, and music bingo." },
        { code: "DgvggLnFJmm", title: "Dec 11–13, 2026", note: "Dueling pianos, blues, and Chris Eric’s first Grapevine show with Red Solo Cup Texas." },
        { code: "Df6zjpSFMKI", image: "series/Df6zjpSFMKI.webp" },
        { code: "DeQ9vHUtQfw", title: "A Friday Rock Run", image: "series/DeQ9vHUtQfw.webp", note: "The illustrated Oct 9 lineup pairs the evening’s set times with a heads-up about Gary’s Rock Run." },
        { code: "DdWfQ6hlHMA" },
        { code: "DaMro4CjV06", title: "The June roundup", note: "See how GRL put the week’s music on one calendar in June 2026." },
      ] },
    ],
  },
  "band-of-the-month": {
    title: ["Band of", "the Month"],
    intro: "Who should Grapevine hear next? Send GRL a local act and the one song you’d play for a friend who’s never heard them.",
    groups: [],
  },
};
