// Offline social-branding regression check. Requires playwright-core and Chrome.
// Run with node scripts/test-social-icons.cjs from the project directory.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright-core");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 650 } });
    await page.route("**/*", route => route.fulfill({
      contentType: "text/html",
      body: '<a href="../#archive">Archive</a><a id="profile" href="https://ig.me/m/grapevinerockslive">Message GRL</a>',
    }));
    await page.goto("https://grl.test/shop/");
    await page.addStyleTag({ path: path.resolve(__dirname, "../social-brand.css") });
    await page.addScriptTag({ path: path.resolve(__dirname, "../social-icons.js") });
    const icons = () => page.locator("a").evaluateAll(links => links.map(link =>
      [...link.querySelectorAll("svg.grl-social-mark")].map(mark => {
        if (mark.getAttribute("aria-hidden") !== "true" || mark.getAttribute("focusable") !== "false" ||
            !mark.querySelector("path[d]") || !mark.getBoundingClientRect().width) throw Error(link.href);
        return mark.dataset.platform;
      })
    ));
    assert.deepEqual(await icons(), [["instagram"], ["instagram"]]);
    const profile = page.locator("#profile");
    await profile.evaluate(a => { a.href = "https://m.me/GrapevineRocksLive"; a.textContent = "Send a message"; });
    assert.deepEqual(await icons(), [["instagram"], ["facebook"]]);
    await profile.evaluate(a => { a.href = "#shows-archive"; });
    assert.deepEqual(await icons(), [["instagram"], []]);

    const cases = {
      "www.instagram.com": "instagram", "www.facebook.com": "facebook", "youtu.be": "youtube",
      "youtube.com": "youtube", "threads.com": "threads", "tiktok.com": "tiktok",
      "music.apple.com": "applemusic", "podcasts.apple.com": "applepodcasts", "open.spotify.com": "spotify",
      "www.linkedin.com": "linkedin", "x.com": "x", "twitter.com": "x", "linktr.ee": "linktree",
      "www.reverbnation.com": "reverbnation", "artist.bandcamp.com": "bandcamp", "bandsintown.com": "bandsintown",
      "notinstagram.com": "", "facebook.com.example.org": "", "example.org/?url=https://instagram.com": "",
    };
    await page.evaluate(hosts => {
      const panel = document.createElement("section");
      for (const host of hosts) {
        const link = document.createElement("a");
        link.href = "https://" + host;
        link.textContent = "Original post";
        panel.append(link);
      }
      document.body.replaceChildren(panel);
      document.body.append(panel);
    }, Object.keys(cases));
    assert.deepEqual(await icons(), Object.values(cases).map(name => name ? [name] : []));

    const labels = ["Instagram", "Facebook", "TikTok", "Threads", "YouTube"];
    await page.evaluate(labels => {
      const profiles = labels.map(label => ({ label, url: "https://" + label.toLowerCase() + ".com/" }));
      document.body.innerHTML = window.GRLProfileIcons(profiles);
    }, labels);
    assert.deepEqual(await icons(), labels.map(label => [label.toLowerCase()]));
    const buttons = await page.locator(".grl-social-icon").evaluateAll(links => links.map(link => {
      const mark = link.querySelector("svg");
      const css = getComputedStyle(mark);
      return [link.getAttribute("aria-label"), link.querySelectorAll("svg").length, css.marginInlineEnd,
        css.fill, css.backgroundImage, css.backgroundColor];
    }));
    assert.deepEqual(buttons.map(b => b.slice(0, 3)), labels.map(label => [label, 1, "0px"]));
    assert.match(buttons[0][4], /gradient/);
    assert.equal(buttons[1][3], "rgb(8, 102, 255)");
    assert.equal(buttons[2][5], "rgb(8, 8, 8)");
    assert.equal(buttons[3][5], "rgb(0, 0, 0)");
    assert.equal(buttons[4][3], "rgb(255, 0, 51)");
    console.log("Social marks passed for archive links, changed destinations, dynamic panels, lookalike domains and profile buttons.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
