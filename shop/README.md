# GRL merch

The public gallery lives at `/shop/` and is part of the same GitHub Pages guide. It shows small WebP renderings of the original designs, never product mockups, and loads a larger WebP on request. Keep original full-resolution production artwork, Printify draft IDs, accounts, and pricing notes outside this repository.

## Gallery
`gallery.json` contains the public designs in display order. Each has a title, category, short description, artwork and larger detail asset paths, the thumbnail's dimensions, and alt text. Both artwork files are under `assets/merch/`. The display title must be unique.

## Future checkout
1. Confirm the authorized hosted storefront, published art, prices and stock, and order/return information. Use real customer-facing links only.
2. Test guest availability and representative variants, prices, shipping information and checkout on the public site. Do not submit a paid order without approval.
3. Set `checkoutHost` to the verified hostname and `storeUrl` to the public HTTPS storefront (optional with direct product links). Add product links to `catalog.json` using the exact corresponding gallery title. Run `python scripts/enable-merch.py --verified-checkout` and review all final links before deployment. No credentials or private Printify data belong in that file.
4. The gallery always works independently of checkout. If `catalog.json` is blank, invalid, or unreachable, all buy links stay hidden and the page says online ordering isn’t open yet. When using a verified link, choose variants and pay in the hosted store. Never substitute a provider setup screen or an unverified redirect.
