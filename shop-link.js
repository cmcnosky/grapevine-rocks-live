// Optional static destination for installations without the publishing service.
(() => {
  const shopURL = "";
  function connect() {
    const value = window.GRLStorefront?.merch?.storeUrl || shopURL;
    let shop;
    try { shop = new URL(value); } catch { return; }
    if (shop.protocol !== "https:" || shop.username || shop.password || shop.origin === location.origin) return;
    document.querySelectorAll('a[href="shop/"],a[href="../shop/"],.grl-shop a[href="./"][aria-current="page"]').forEach(link => {
      link.href = shop.href;
      link.removeAttribute("aria-current");
    });
    if (!document.body.classList.contains("grl-shop")) return;
    // Show the destination on old bookmarks. Never forward an unsolicited visit.
    const previous = document.getElementById("merch-destination");
    if (!previous || previous.classList.contains("external-store")) return;
    const link = document.createElement("a");
    link.id = previous.id;
    link.className = "merch-button external-store";
    link.href = shop.href;
    link.textContent = "Shop GRL merch ↗";
    document.getElementById("store-message").textContent = "See the current collection, sizes, and prices at " + shop.hostname + ".";
    previous.replaceWith(link);
  }
  window.GRLShop = { connect };
  window.addEventListener("grl:storefront-ready", connect);
  connect();
})();
