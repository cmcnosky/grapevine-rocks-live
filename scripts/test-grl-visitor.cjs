// Offline Playwright regression for the public entry points, including a
// visitor outside Central time. Set GRL_PREVIEW_DIR to capture local previews.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("playwright-core")); }

const root = path.resolve(__dirname, "..");
const base = "https://grl.test/";
const api = "https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site";
const catalog = structuredClone(require("../owner-content.json"));
// Keep dates fixed even as the automated catalog mirror adds new shows.
catalog.edition = {startDate:"2026-12-18", endDate:"2026-12-23", sourceCheckedDate:"2026-12-18", label:"Fixture week"};
const past = {id:"fixture", title:"Live band", artist:"Live band", date:"2026-12-20", time:"19:00",
  venueId:"willhoites", genres:"Rock", cover:"Free", verifiedAt:"2026-12-18",
  sources:[{label:"Venue",url:"https://example.org/lineup"}]};
catalog.shows = [
  {...past, sources:[{label:"GRL weekend guide",url:"https://www.instagram.com/p/Guide123/"}]},
  {...past, id:"called-off", date:"2026-12-21", status:"cancelled", artist:"Ashmore", title:"Ashmore"},
  {...past, id:"karaoke", venueId:"chill", artist:"Karaoke", title:"Karaoke",
    mediaLinks:[{url:"https://www.instagram.com/reel/Show123/", label:"Coverage"}]},
];
const posts = [
  ["late-night-lauren", "DhdogQLtTjL", "willhoites", "2026-12-27"],
  ["late-night-lauren", "Dhdkr1gtEaL", "piaf", "2026-12-27"],
  ["real-bartenders", "DhZazeiNezO", "chez-fabien", "2026-12-25"],
];
const reel = code => "https://www.instagram.com/reel/" + code + "/";
const features = [["DhZazeiNezO","2:55"],["DhRZGXNt2tD","2:36"]];
const weekly = "https://www.instagram.com/p/DhOdaT2tWqr/";
const previews = process.env.GRL_PREVIEW_DIR;

(async () => {
  const browser = await chromium.launch({executablePath: process.env.GRL_CHROME_EXECUTABLE || undefined});
  try {
    const page = await browser.newPage({
      serviceWorkers: "block", timezoneId: "Asia/Tokyo", viewport: {width: 390, height: 844},
    });
    const errors = [], frames = [];
    let simulateEpisode=false, extraPosts=[];
    page.on("pageerror", error => errors.push(error.message));
    page.setDefaultTimeout(6000);
    await page.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin + "/" === base && url.pathname === "/tv-posts.js") {
        const items = require("./scout/tv/library.cjs").read().filter(row => !row.series?.some(s=>["late-night-lauren","real-bartenders"].includes(s.id)));
        if(simulateEpisode){
          const example=items[0];
          items.push({...example,code:"DemoLatest1",series:[{id:"late-night-lauren",extra:false}],title:"A new full episode",date:"2027-01-03",published:1799010000});
          items.push({...example,code:"DemoClip123",series:[{id:"late-night-lauren",extra:true}],title:"An even newer preview",date:"2027-01-04",published:1799096400});
        }
        return route.fulfill({contentType:"text/javascript",body:"window.GRLTVPosts="+JSON.stringify(items)});
      }
      if (url.origin + "/" === base && /^\/assets\/series\/tv\/Demo/.test(url.pathname))
        return route.fulfill({path:path.join(root,"assets/series/lauren-main-street-DhRZGXNt2tD.jpg")});
      if (url.origin === api && url.pathname === "/public/dispatch.json") return route.fulfill({json:{posts:[
        ...extraPosts,
        {platform:"YouTube",url:"https://www.youtube.com/watch?v=Old123",label:"TV library only"},
        {platform:"Threads",url:"https://www.threads.com/@grapevinerockslive/post/Old123",label:"Retired post"},
        {platform:"Instagram",url:"https://www.threads.net/@grapevinerockslive/post/Old123",label:"Wrong host"},
        {platform:"Threads",url:"https://www.instagram.com/p/Old123/",label:"Wrong label"},
        {platform:"Instagram",url:"https://www.instagram.com/p/New123/",label:"Active post"},
      ]}});
      if (url.origin === api && url.pathname === "/public/catalog.json") return route.fulfill({json: catalog});
      if (url.origin === api && url.pathname === "/public/monetization.json") {
        return route.fulfill({json: {version:0, sponsor:null, features:[], venues:[], tickets:[], intake:{}}});
      }
      if (url.origin === api && url.pathname === "/public/storefront.json") {
        return route.fulfill({json: {version:0, merch:{products:[]}}});
      }
      if (posts.some(([, code]) => url.href === reel(code) + "embed/") ||
          features.some(([code]) => url.href === reel(code) + "embed/")) {
        frames.push(url.href);
        return route.fulfill({contentType:"text/html",body:"<p>Offline embed</p>"});
      }
      if (url.origin + "/" === base && request.method() === "GET") {
        const file = path.resolve(root, "." + (url.pathname === "/" ? "/index.html" : url.pathname));
        if (file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
          return route.fulfill({path: file});
        }
      }
      errors.push("Blocked " + request.method() + " " + url.pathname);
      return route.abort();
    });

    const find = selector => page.locator(selector);
    const open = async (hash, selector) => {
      await page.goto(base + "#" + hash);
      await page.evaluate(() => window.GRLGuide.ready);
      await find(selector).first().waitFor();
    };
    async function layout(view) {
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(Array.from(document.querySelectorAll(".ed-shot img, .ed-video img, .tv-cut img"), image => {
          image.loading = "eager";
          return image.decode();
        }));
      });
      const width = page.viewportSize().width;
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), view + " at " + width);
      if (previews && [390,1280].includes(width)) {
        fs.mkdirSync(previews, {recursive:true});
        await page.screenshot({path:path.join(previews,view+"-"+width+".png")});
      }
    }
    // The published guide stops on the 20th. In Grapevine it is still Sunday
    // the 27th, despite the visitor being a day ahead.
    await page.clock.setFixedTime(new Date("2026-12-28T05:59:00Z"));
    await open("home", ".ed-opening");
    assert.equal(await find(".grl-posted-guide").getAttribute("href"), weekly);
    assert.match(await find(".home-guide").innerText(), /Dec 20, 2026/);
    assert.equal(await find(".ed-list article").count(), 0);
    await find('.ed-quick a[href="#guide"]').click();
    await find(".grl-last-date").waitFor();
    assert.equal(await find(".grl-posted-guide").getAttribute("href"), weekly);
    assert.equal(await find("[data-event-id]").count(), 0);
    assert.equal(await find("[data-grl-calendar-download]").count(), 0, "An expired calendar should not offer old shows as a new edition");
    assert.equal(await find("[data-grl-calendar-subscribe]").count(), 1);
    await open("updates", ".calendar-card");
    assert.equal(await find("[data-grl-calendar-download]").count(), 0);
    assert.equal(await find(".calendar-card a").count(), 1);
    await open("guide/tomorrow",".grl-guide-page");
    assert.equal(await find(".grl-posted-guide").count(), 0, "Sunday’s post cannot cover Monday");
    await open("guide/weekend",".grl-guide-page");
    assert.equal(await find(".grl-posted-guide").count(), 1);
    await page.clock.setFixedTime(new Date("2026-12-28T06:00:00Z"));
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await find(".grl-posted-guide").waitFor({state:"detached"});
    await find('.grl-card-actions a[href="#venues"]').click();
    await find(".grl-venue-card").first().waitFor();
    for (const [venue, networks] of [["tolberts",2],["ajs-on-main",1],["willhoites",2]]) {
      await open("venue/" + venue, ".grl-venue-meta");
      const accounts = await find(".grl-venue-meta a").evaluateAll(links =>
        links.map(a => a.href).filter(link => /^https:\/\/www\.(instagram|facebook)\.com\//.test(link)));
      assert.equal(accounts.length, networks);
      assert.equal(new Set(accounts).size, networks);
    }
    await find(".brand").click();
    await find(".ed-opening").waitFor();
    assert.equal(await find(".grl-posted-guide").count(), 0);
    const verifyEpisodes = async () => assert.deepEqual(
      await find(".ed-video").evaluateAll(cards => cards.map(card => card.dataset.post)),
      features.map(([code]) => code), "Full episodes lead even when a newer clip has a thumbnail");
    await verifyEpisodes();
    assert.equal(await page.evaluate(() => window.GRLGuide.getShows().length), catalog.shows.length);
    console.log("PASS Local midnight, dated social guide, no invented dates, venue fallback.");
    await find('.mast-shortcuts a[href="#tv"]').click();
    await find(".tv-page").waitFor();
    await verifyEpisodes();
    assert.equal(await find(".tv-page .ed-episode-name,.tv-page a.channel").count(), 6);
    assert.equal(await find(".channels .tv-cover img").count(),4);
    assert.equal(await find(".channels .tv-lettering").count(),4);
    assert.ok(!(await find(".channel.melissa-on-main .tv-latest").textContent()).includes("Melissa’s Saturday picks"),"Order dates across networks");
    for (const [code, runtime] of features) {
      const button = find('.ed-video[data-post="'+code+'"] [data-reel]');
      await button.scrollIntoViewIfNeeded();
      const still = button.locator(".tv-still");
      assert.ok((await still.getAttribute("src")).includes(code));
      assert.ok(await still.evaluate(async img => { await img.decode(); return img.naturalWidth >= 640; }));
      assert.ok(await button.locator(".tv-lettering").isVisible());
      assert.equal(await button.locator(".tv-playmark").textContent(), runtime);
      await button.press("Enter");
      const player = find("dialog.ed-player");
      await player.locator("iframe").waitFor();
      assert.equal(await player.locator("iframe").getAttribute("src"), reel(code)+"embed/");
      assert.equal(await player.locator("a").getAttribute("href"), reel(code));
      await page.keyboard.press("Escape");
      await player.waitFor({state:"detached"});
      assert.ok(await button.evaluate(el => document.activeElement === el));
    }
    assert.deepEqual(frames.splice(0), features.map(([code]) => reel(code)+"embed/"));
    console.log("PASS Episode stills, durations, keyboard playback links and focus return.");
    for (const [series, code, venue, date] of posts) {
      await open("tv",".tv-page");
      const feature = find(".ed-video").filter({has:find('[href="#series/'+series+'"]')});
      assert.equal(await feature.locator("[data-reel]").count(), 1);
      await feature.locator(".ed-episode-name").click();
      const card = find('.tv-cut[data-post="'+code+'"]');
      await card.waitFor();
      assert.equal(await card.locator(".tv-original").getAttribute("href"), reel(code));
      assert.equal(await card.locator('a[href="#venue/'+venue+'"]').count(), 1);
      assert.ok((await card.locator(".tv-meta").innerText()).toLowerCase().includes("dec "+date.slice(-2)+", 2026"));
      assert.equal(await find(".post-reader iframe").count(), 0);
      await card.locator("[data-tv-open]").click();
      await card.locator("iframe").waitFor();
      assert.equal(await card.locator("[data-tv-open]").getAttribute("aria-expanded"),"true");
      assert.equal(await card.locator("iframe").getAttribute("src"), reel(code) + "embed/");
      await card.locator("summary").click();
      await card.locator("iframe").waitFor({state:"detached"});
      await find('.tv-actions a[href="#archive/'+series+'"]').click();
      await find('#archive-rows a[href="'+reel(code)+'"]').waitFor();
      assert.equal(await find('#archive-rows a[href="'+reel(code)+'"]').count(), 1);
      assert.ok(await page.evaluate(() => new Set(window.GRLPostIndex.map(row=>row[0])).size === window.GRLPostIndex.length));
    }
    assert.equal(frames.length,3);
    console.log("PASS Homepage to GRL TV, three dated reels, episode readers, venue and archive links.");
    await find('footer a[href="#partners"]').click();
    await find(".grl-audience").waitFor();
    assert.equal(await find(".grl-audience time").getAttribute("datetime"), "2026-12-27");
    const counts = await find(".grl-audience a").evaluateAll(links =>
      links.map(a => [a.hostname, a.querySelector("strong").textContent]));
    assert.deepEqual(counts, [["www.instagram.com","1,818"],["www.facebook.com","4,495"],
      ["www.tiktok.com","1,447"]]);
    assert.equal(await find("a[href*='stripe.com']").count(), 0);
    await page.evaluate(() => { window.GRLSocial.audience.date = ""; });
    await open("tv", ".tv-page");
    await open("partners", ".ed-business");
    assert.equal(await find(".grl-audience").count(), 0, "No undated counts");
    await page.reload();
    await find(".grl-audience").waitFor();
    console.log("PASS Linked platform counts, date requirement and no checkout.");
    for (const width of [320,390,768,980,1280,1536]) {
      await page.setViewportSize({width, height:width<600 ? 844 : 960});
      for (const [hash,selector] of [["home",".ed-opening"],["tv",".tv-page"],["guide",".grl-guide-page"],
        ["partners",".grl-audience"],["series/late-night-lauren",".tv-late-night-lauren"],
        ["series/real-bartenders",".tv-real-bartenders"],["series/melissa-on-main",".tv-melissa-on-main"],
        ["series/garys-rock-run",".tv-garys-rock-run"],["series/party-like-kelly",".tv-party-like-kelly"],
        ["series/band-of-the-month",".tv-band-of-the-month"]]) {
        await open(hash,selector);
        await layout(hash.replace("series/",""));
      }
    }
    for (const width of [390,1280]) {
      await page.setViewportSize({width,height:920});
      await open("shows-archive","#grl-archive-title");
      for (const [id, href] of [["fixture","https://www.instagram.com/p/Guide123/"],["karaoke","https://www.instagram.com/reel/Show123/"],["called-off",null]]) {
        const row = find('article[data-event-id="' + id + '"]');
        await row.locator(".grl-details-toggle").click();
        await row.locator(".grl-inline-details").waitFor();
        const image = row.locator(".grl-detail-shot img");
        if (href) {
          assert.equal(await image.count(),0);
          assert.equal(await row.locator('.grl-artist-links a[href="' + href + '"]').count(),1);
        } else {
          assert.match(await row.innerText(),/cancelled/i);
          assert.match(await image.getAttribute("alt"),/Ashmore/i);
          await image.evaluate(img => img.decode());
        }
        await layout("archive-"+id);
        await row.locator(".grl-details-toggle").click();
      }
      await open("tv",".tv-page");
    }
    console.log("PASS Past Shows uses identified artists or the linked Instagram source, including cancelled listings.");
    await open("social","#ed-network");
    assert.equal(await find(".ed-social-page h1").textContent(),"Recent Posts");
    await find(".ed-wire a").first().waitFor();
    assert.deepEqual(await find("#ed-network option").allTextContents(),["All networks","Instagram","Facebook","TikTok"]);
    assert.deepEqual(await find(".ed-wire strong").allTextContents(),["Active post"]);
    await find("#ed-network").selectOption("Facebook");
    await find('[data-dispatch="all"] [role="status"]').waitFor();
    await find("#ed-network").selectOption("Instagram");
    await find(".ed-wire a").first().waitFor();
    assert.equal(await find(".ed-wire a").count(),1);
    console.log("PASS Social filter, legacy records, host checks and empty-state recovery.");
    simulateEpisode=true;
    await page.reload();
    await open("tv",".tv-page");
    const latest=find('.ed-video.late-night-lauren');
    assert.equal(await latest.getAttribute("data-post"),"DemoLatest1");
    assert.ok((await latest.locator("img").getAttribute("src")).includes("DemoLatest1"));
    await open("series/late-night-lauren",".tv-late-night-lauren");
    assert.equal(await find(".tv-cut").first().getAttribute("data-post"),"DemoLatest1");
    assert.equal(await find('.tv-cut[data-post="DemoClip123"]').count(),1);
    await open("archive/late-night-lauren","#archive-rows");
    assert.equal(await find('#archive-rows a[href="'+reel("DemoLatest1")+'"]').count(),1);
    assert.deepEqual(errors,[]);
    console.log("PASS Fresh episode leads, later clips retained, archive updated.");
    // Cover long results with a fixed catalog, including days with two shows.
    await page.setViewportSize({width:320,height:710});
    catalog.shows = Array.from({length:14},(_,i)=>({
      ...past, id:"demo-"+i, artist:"Fixture Artist "+(i+10), title:"Set "+(i+10),
      date:"2026-12-"+(10+Math.floor(i/2)), time:i%2?"20:00":"17:00"
    }));
    await page.goto("about:blank");
    await page.goto(base+"#artists");
    await page.evaluate(()=>window.GRLGuide.ready);
    const pages = find(".guide-pager select");
    await pages.waitFor();
    await find("#grl-artist-search").fill("Fixture Artist");
    assert.equal(await find(".grl-artist-card").count(),12);
    await find(".guide-pager").last().getByRole("button",{name:"Next"}).press("Enter");
    assert.equal(await find(".grl-artist-card").count(),2);
    await find("#grl-artist-search").fill("Fixture Artist 10");
    assert.equal(await find(".grl-artist-card").count(),1);
    assert.equal(await pages.count(),0);
    await open("shows-archive",".grl-day");
    assert.equal(await find(".grl-day").count(),5);
    assert.equal(await find(".bill-show").count(),10);
    await pages.selectOption("1");
    assert.equal(await find(".bill-show").count(),4);
    await find("#grl-filter-query").fill("Fixture Artist 23");
    assert.equal(await find(".bill-show").count(),1);
    assert.equal(await pages.count(),0);
    console.log("PASS Complete nights and full-list searches across directory and archive pages.");

    extraPosts=Array.from({length:10},(_,i)=>({
      platform:"Instagram",label:"Story "+i,url:reel("Story"+i),published:1799010000-i
    }));
    extraPosts.push({...extraPosts[0],platform:"Facebook",url:"https://www.facebook.com/GRL/posts/Story0"});
    await page.goto("about:blank");
    await page.goto(base+"#social");
    await find("[data-next-posts]").click();
    assert.equal(await find(".ed-story").count(),11);
    assert.equal(await find(".ed-story a").count(),12);
    await find("#ed-network").selectOption("Facebook");
    assert.equal(await find(".ed-story").count(),1);
    assert.equal(await find(".ed-story a").getAttribute("href"),extraPosts.at(-1).url);
    await find("#ed-network").selectOption("");
    assert.equal(await find(".ed-story").count(),9);
    await find(".foot-more").click();
    assert(await find('footer a[href="#about"]').isVisible());
    assert.deepEqual(errors,[]);
    console.log("PASS Grouped originals, network changes after load-more and compact navigation.");
    console.log("PASS Ten views at six widths (320–1536 px), loadable art, no unexpected requests or script errors.");
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
