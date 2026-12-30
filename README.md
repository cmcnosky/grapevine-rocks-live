# Grapevine Rocks Live

The Grapevine live music guide is published on [GitHub Pages](https://cmcnosky.github.io/grapevine-rocks-live/).

## Editing the guide

Select **Log in** in the main navigation (under **Menu** on phones) or the footer, or open the [login page](https://cmcnosky.github.io/grapevine-rocks-live/login/), then sign in with the account details supplied privately. **Overview** summarizes the current edition, shows the schedule for a selected date and collects the publication controls. **Shows** starts with today and upcoming dates in Grapevine, followed by recent past dates. Search by artist, show or venue, filter by date and venue, or choose a different sort order. **Venues** can be searched, sorted and opened with their scheduled shows. **Edition** controls the public guide’s date range and label.

Use **Edit** to change a record, **Duplicate** to create a separate repeat booking from an existing show or **Add show** and **Add venue** to create records. A show or venue form can also use an HTTPS photo URL with a description, credit and source link. Complete all four photo fields, or clear all four to restore the standard guide photo when one is available.

Saving a form saves a private account draft. Sign in on another device to continue editing. The editor keeps a pending copy on this device when the connection drops and retries automatically. Record badges distinguish published, edited and new entries, and **View live** appears only for records that already exist on the public site. Review the pending changes from **Overview**, then select **Publish changes** to update the shared guide. Publication creates a numbered revision in the hosted database. If another editor publishes first, reload the current revision before publishing again.

## Public data and calendars

- `owner-source.js` specifies the public catalog and subscription feed. The login verifier and session records are held by the publishing service.
- `guide.js` validates and displays the current catalog, builds individual and full calendar downloads, and provides an embedded fallback.
- `owner-content.json` is the GitHub copy of the published catalog. The scheduled **Mirror published catalog** workflow updates it and the legacy `calendar.ics` subscription. GitHub also allows a manual workflow run.
- `media.js`, `archive-data.js` and `archive.js` supply the featured stories, social links and searchable Instagram archive.
- The [recent post feed](https://cmcnosky.github.io/grapevine-rocks-live/#social) reads the latest 90 links from the publishing service. Homepage and TV each highlight three distinct headlines. Open **More posts** or search by network to see every recent cross-post.
- `app.js` contains visitor routes and the contact-message forms. The visitor chooses where to send a prepared message.
- `listing-photos.js` associates the standard performer and venue photographs with their public source, credit, description and local files under `assets/photos/`.
- `show-media.js` maps credited photos and public links to performers. Use a venue ID and exact show title for rotating hosts, and an event ID for dated posters. The guide loads the full photo when a visitor opens a listing. Approved photo overrides take priority. Run `node scripts/test-show-media.cjs` to check local files, credits, link formats, and aliases.
- `assets/` also contains artwork, fonts and their license files.

### Weekly workflow

- **Import shows** accepts a typed list, CSV or TSV, starting with date, time, venue and artist. Use Grapevine local time, the venue’s listed name or ID, and a public source URL on every imported row. The venue submission form can take a lead without a source; imports cannot. The review shows new, changed and skipped rows. Leave **Set guide edition dates** off when adding dates to the current edition: turning it on replaces both edition dates with the selected rows’ range. Re-importing the same list does not duplicate rows, and an import never reinstates a cancellation.
- **Submission inbox** receives venue and band updates. A band request can include a bio, music and site links, and a credited photo. Check the official link, preview any uploaded photo privately, and stage the profile. Submitted material stays private until the owner explicitly publishes; mark completed requests separately.
- **Publish changes** applies approved content to the live site. It does not change the site's design. **Published history** restores old content as a new revision and preserves shows already in the archive. Cancellation is separate from deletion; the show remains accessible at the same link and calendar subscriptions receive a cancellation status.
- **Tonight** shows confirmed listings by Grapevine date. If there is no confirmed listing, the site says so and, when available, shows the next listed date. Past shows remain separately filterable at `#shows-archive`.
- The photo gallery reuses credited GRL images and links to original coverage. Prefer original, permission-cleared files, accurately credit the photographer, and distinguish previously recorded footage from current events.
- The published lineup caption is a copy-and-paste social aid; no external accounts are connected for automatic posts. Each approved product or service can use its own external checkout link. No payment is collected on GitHub Pages.

## Commercial placements and official tickets

The public guide reads the publishing service's monetization configuration. Active sponsor placements follow the unmodified Tonight lineup. Paid features are labeled separately from chronological listings. Venue upgrades add reservation links and a compact live lineup without changing ordinary venue pages.

The compact lineup may be shared or embedded only once a venue's upgrade is active. Use an iframe whose source is `https://cmcnosky.github.io/grapevine-rocks-live/venue-lineup.html?venue=VENUE-ID` and title is the venue's name plus “live music lineup.” A height around 36rem fits the list; users can scroll within the frame as needed. It reads the same published catalog and does not ask you to post the lineup twice.

Official ticket buttons link out rather than selling tickets in GRL. They do not measure sales or imply availability. Organizer links bucketed by exact show ID were verified December 11, 2026: Graceland Ninjaz (Dec. 12, Eventbrite 2005309364290), Reanimate 1988 (Dec. 18, 2003930752826), and Justin Ross and Deadwood Revival (Dec. 19, 2003931174086). On the Dec. 11 Gen X Blossoms listing the organizer reported online sales closed, so its existing source remains but no buy button is shown. The Elks concert retains its source listing without an unverified checkout link.

Local browser checks: `node scripts/test-commercial.cjs` with Playwright and Chromium installed. They exercise fixture response data without modifying either live catalog.


## Social refresh

The **GRL social feed** GitHub workflow and the installed Mac backup both request checks at 15-minute intervals. GitHub can queue or skip scheduled runs and the Mac must be awake. A separate calendar job handles listings. A social post alone never creates a show. An authorized publishing integration can trigger an additional refresh with the repository dispatch event `grl-post-published`.

Check **Social feeds** after logging in. A public read can miss posts. Each scan keeps links from earlier successful reads, including during outages. The publishing service retains the latest 500 links. It stores short captions and permalinks, with a sorting hint or first-seen time when the platform does not provide a posting time. Removing a post at its source does not automatically remove its link.

Use **Run workflow** on **GRL social feed** for a manual retry. Check individual channel warnings in the last step even when the job passes. Confirm the expected link on the live page. For account access, use the publishing service’s Instagram connection or the optional GitHub Actions secrets `GRL_INSTAGRAM_TOKEN`, `GRL_FACEBOOK_PAGE_TOKEN`, `GRL_THREADS_TOKEN` and `GRL_TIKTOK_TOKEN`. Keep credentials out of website files. YouTube uses the channel’s public feed.

After changing the collector, run `node scripts/scout/social-test.cjs` and `node scripts/scout/backup-test.cjs`. Keep the private installation of the reader and sender in sync with the repository. A run with `--inbox-only` never invokes a publishing step.

## December guide and operations

**Guide and saved music.** The guide uses Central time for Playing now, Tonight, Tomorrow, and This weekend. The venue map uses a street layer and approximate pins. Use the directions link to open the actual street address. Stars save artists, venues, and shows on the current browser. An exported calendar is a snapshot. Calendar subscriptions refresh published shows and cancellations for the selection in the subscription URL. Replace the subscription when changing the saved selection.

**Editing.** After signing in, open Operations to review incoming shows, band updates, and business inquiries, check possible duplicate shows, create recurring dates, manage photos, or view reports. Check each occurrence before publishing. Schedule changes go through review and publishing. Saving storefront settings or photo replacements updates them directly. A conflicting storefront version requires a refresh before retrying.

**Partnerships.** The public site accepts inquiries. The editor’s partner records track a venue, tier, status, amount, contact, renewal date and notes. Saving a record does not send a contract or start billing. For public recognition, edit the venue and check **Highlight as a confirmed venue partner**, then publish. Review that checkbox at renewal. The daily lineup and social flyers list Tolbert’s, AJ’s on Main and Willhoite’s first, followed by other venues alphabetically, with Chill last. The next set is selected by start time. Featured shows, sponsor placements, booking forms and official ticket links remain under Revenue & bookings.

**Shop.** In Operations, choose Merchandise → Store link to send visitors directly to the public shop. Check the destination, then save it. Clearing the link restores the GRL catalog. Edit the matching product under Operations to change prices, sale labels, availability, imagery, and external purchase links. Keep product details, available sizes, and price in sync with the destination store. An outbound click cannot confirm an order.

**Reports.** Choose a month and a venue, then use Export CSV or Print / PDF. A visitor can produce multiple views. Browsing time counts focused activity and pauses after a minute without input. Browser opt-outs, network interruptions, ad blockers, inactivity, and the start date of tracking affect totals. The guide stores aggregate counters without a persistent ID for each person. Payment activity requires a separate signed Stripe webhook connection to the publishing service. Do not put Stripe keys, passwords, contact information, or unapproved pricing in this repository.

**Regression checks.** Run `node scripts/test-insights.cjs` and `node scripts/test-ticket-status.cjs`. For browser tests with installed Chrome and Playwright Core, use `GRL_CHROME_CHANNEL=chrome node scripts/test-commercial.cjs`.

### Schedule reliability

Open the guide on a phone and choose **Report a change** on an upcoming listing. The original time and venue travel with the note to the private inbox. Review the source and open the matching record in Operations. For a called-off show, mark it canceled and publish so shared links and subscribed calendars can reflect the change. Reserve removal for errors and duplicates.

Open schedule views check the publishing service every minute while visible and when the tab returns. A newer revision replaces the displayed guide. A failed request shows a retry option and keeps the last valid schedule. Run `node scripts/test-guide-refresh.cjs` to check these cases with local data. The Instagram archive is a curated snapshot. Review the post tags and credit before refreshing it.

### Gary’s Rock Run

The Gary’s music posts workflow checks @shotsfromgary on Instagram and the Shots From Gary and Tolberts Music By Gary Facebook pages every 15 minutes. A manual run or a `gary-post-published` repository dispatch starts the same check. Scheduled runs can be delayed. The independent Mac backup runs `scripts/scout/gary-backup.cjs` while the Mac is awake.

The reader accepts dated public posts from those accounts, skips profile and cover changes and links to the original. It cannot see every post behind a login. The publisher merges into `gary-posts.json` only. Existing posts survive source outages. The page filters out Instagram links already featured as episodes and lists the latest shows from the guide. Jaime’s catalog and the GRL TV episode importer stay independent.

Run `node scripts/scout/gary-test.cjs` to check source matching, link validation, repeat scans and concurrent updates. To preview links without publishing, run `node scripts/scout/gary.cjs collect /tmp/gary-preview.json` with Chrome and the scout dependencies installed. Use a fresh output path.

### Crew profiles and updates

The GRL crew posts workflow runs at minutes 11, 26, 41 and 56 each hour. It also listens for the repository events `grl-post-published` and `crew-post-published`. The optional Mac backup runs `scripts/scout/crew-backup.cjs` every 900 seconds. Both publish through the same file-specific merge and retry logic. Only `crew-posts.json` is written. The owner catalog, show times and curated bios remain independent.

The reader looks for public mentions, bylines and collaborations on GRL’s social feed and checks public Instagram embeds for GRL, Melissa, Lauren and Kelly. Individual accounts must post a GRL or series reference to qualify. The newest six GRL Instagram captions get another pass for edited credits and older unread captions rotate through the queue. If a source is inaccessible, the last working links stay visible. A private, uncredited or inaccessible post may never appear. The schedule is a polling target and delivery depends on the networks and GitHub Pages.

The site puts the contributor’s newest available link on their card. Videos already present in a collection take priority over duplicated links. Gary’s dedicated source list and the existing GRL TV poster workflow continue independently.

Run `node scripts/scout/crew-test.cjs` for source and publication checks. To inspect an unpublished batch, use `node scripts/scout/crew.cjs /tmp/grl-preview.json crew-posts.json` with a new output filename.
