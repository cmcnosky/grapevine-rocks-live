# GRL merch
The public, browse-only gallery lives at `/shop/` on the same GitHub Pages site. It shows local WebP copies of the exact Printify digital product mockups, with different views only where they have been verified. The separate design-art link shows local WebP artwork, not a photograph or a printer proof. Keep full-resolution production artwork, private provider URLs, draft IDs, accounts, and pricing notes outside this repository.

## Gallery
`gallery.json` contains products in display order. Each record has a title, category, short description, original art and larger design paths, optionally verified product details and an array of exact mockup views. Use optimised assets under `assets/merch/`, named after the public product title. Only add details based on that item's provider variant; do not infer availability from draft stock, and don't show guessed size or pricing.

## Checkout is off
There is no code to render payment or purchase links in this release, and `catalog.json` is intentionally empty. The catalog schema and validator remain for future work. If enabling hosted purchases is authorized later, confirm the authorized seller, public checkout, live prices and stock, and accurate product/shipping/return information, test an unpaid guest checkout path, then add explicitly approved checkout UI in a separate release. Never publish back-office IDs or link the Printify account setup screen.
