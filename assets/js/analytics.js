/* Public site identifier only; never put account passwords or API keys here. */
(() => {
  "use strict";
  const endpoint = "https://bbsh.goatcounter.com/count";
  if (!/^https:\/\/[a-z0-9-]+\.goatcounter\.com\/count$/.test(endpoint)) return;
  if (!/^https?:$/.test(location.protocol) ||
      ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return;
  // Exclude the legacy redirect page to avoid counting a single navigation twice.
  if (document.querySelector('meta[http-equiv="refresh" i]')) return;

  const start = () => {
    if (document.querySelector("script[data-goatcounter]")) return;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://gc.zgo.at/count.js";
    script.dataset.goatcounter = endpoint;
    // Analytics failures must never interrupt navigation or other site features.
    script.addEventListener("error", () => script.remove(), { once: true });
    document.head.appendChild(script);
  };
  // Wait for the initial page render without waiting for large media downloads.
  if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 2000 });
  else window.setTimeout(start, 1000);
})();
