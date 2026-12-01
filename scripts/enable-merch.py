#!/usr/bin/env python3
"""Validate commerce config after the public checkout has been manually verified."""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--verified-checkout", action="store_true", required=True,
                    help="Confirm the store and every product path are buyable through guest checkout.")
parser.parse_args()
catalog = json.loads((ROOT / "shop/catalog.json").read_text())
host = catalog.get("checkoutHost", "")
if not re.fullmatch(r"[a-z0-9-]+(?:\.[a-z0-9-]+)+", host):
    raise SystemExit("Missing or invalid verified checkout hostname.")

def verified_https(address):
    url = urlparse(address)
    return url.scheme == "https" and url.netloc == host and not url.fragment

products = catalog.get("products", [])
store = catalog.get("storeUrl", "")
if not products and not store:
    raise SystemExit("A store or products are required before exposing the shop.")
if store and not verified_https(store):
    raise SystemExit("The store URL is not HTTPS on the verified checkout hostname.")
urls = []
for product in products:
    if not product.get("title", "").strip() or not verified_https(product.get("url", "")):
        raise SystemExit("Every product needs a title and an HTTPS URL on the checkout hostname.")
    if product["url"] in urls or product["url"] == store:
        raise SystemExit("Product URLs must be unique product pages, not the general store.")
    urls.append(product["url"])
    image = product.get("image", "")
    if image and (not re.fullmatch(r"\.\./assets/merch/[a-z\d][a-z\d_-]*\.(avif|webp|jpg|png)", image, re.I)
                  or not (ROOT / "shop" / image).is_file()):
        raise SystemExit("Missing or invalid local preview: " + image)
print("Verified checkout config is ready for a locally tested release.")
