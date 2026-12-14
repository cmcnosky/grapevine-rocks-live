// Set this to GRL's approved HTTPS storefront when its shop is ready.
(() => {
  const shopURL = "";
  const connect = () => {
    if (!shopURL) return;
    const shop = new URL(shopURL);
    if (shop.protocol !== "https:" || shop.origin === location.origin) return;
    if (document.body.classList.contains("grl-shop")) return location.replace(shop.href);
    document.querySelectorAll('a[href="shop/"],a[href="../shop/"]').forEach(link => link.href = shop.href);
  };
  window.GRLShop = { connect };
  connect();
})();
