(() => {
  "use strict";
  const origin = "https://grapevine-rocks-live-publishing.cmcnosky.chatgpt.site";
  window.GRL_OWNER_API = Object.freeze({
    request(path, options) {
      if (!["/login", "/logout", "/draft", "/catalog", "/submissions", "/revisions", "/commerce", "/commerce-requests", "/storefront", "/media", "/reports", "/scout", "/channels", "/newsletters", "/proposals"].includes(path) &&
          !/^\/submissions\/[a-zA-Z0-9_-]+\/(?:review|photo)$/.test(path) &&
          !/^\/revisions\/\d+\/restore$/.test(path) &&
          !/^\/commerce-requests\/[a-f0-9]{24}$/.test(path)) {
        throw new Error("Unknown owner operation");
      }
      return fetch(origin + "/owner" + path, {
        ...options,
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        redirect: "error",
      });
    },
  });
})();
