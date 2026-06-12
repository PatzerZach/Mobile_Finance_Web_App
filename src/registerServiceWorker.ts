export function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || !import.meta.env.PROD) {
    return;
  }

  window.addEventListener("load", () => {
    const baseUrl = new URL(import.meta.env.BASE_URL, window.location.href);
    const swUrl = new URL("sw.js", baseUrl);

    navigator.serviceWorker.register(swUrl.toString(), {
      scope: baseUrl.pathname
    });
  });
}
