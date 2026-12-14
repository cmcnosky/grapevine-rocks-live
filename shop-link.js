// Optional static destination for installations without the publishing service.
(() => {
  const shopURL = "";
  function connect() {
    const value = window.GRLStorefront?.merch?.storeUrl || shopURL;
    let shop;
    try { shop = new URL(value); } catch { return; }
    if (shop.protocol !== "https:" || shop.username || shop.password || shop.origin === location.origin) return;
    document.querySelectorAll('a[href="shop/"],a[href="../shop/"],.grl-shop #primary a[href="./"]').forEach(link => {
      link.href = shop.href;
      link.removeAttribute("aria-current");
    });
    if (!document.body.classList.contains("grl-shop")) return;
    // Show the destination on old bookmarks. Never forward an unsolicited visit.
    const main = document.getElementById("main");
    if (!main || main.querySelector(".external-store")) return;
    const link = document.createElement("a");
    link.className = "merch-button external-store";
    link.href = shop.href;
    link.textContent = "Shop GRL merch ↗";
    const wrapper = document.createElement("div");
    wrapper.className = "wrap";
    const message = document.createElement("p");
    message.textContent = "Visit our store at " + shop.hostname + " for the current collection.";
    wrapper.append(message, link);
    for (const element of main.children) element.hidden = true;
    const heading = document.createElement("h1");
    heading.textContent = "GRL Merch";
    wrapper.prepend(heading);
    main.prepend(wrapper);
  }
  window.GRLShop = { connect };
  window.addEventListener("grl:storefront-ready", connect);
  connect();
})();
