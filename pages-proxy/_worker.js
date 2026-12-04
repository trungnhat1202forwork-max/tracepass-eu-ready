// TRACEPASS short URL gateway for Cloudflare Pages.
// All requests (HTML, assets, API, QR and demo paths) go to the existing
// Cloudflare Worker by a same-account Service binding (no external redirect).
export default {
  async fetch(request, env) {
    if (!env.TRACEPASS_WORKER || typeof env.TRACEPASS_WORKER.fetch !== "function") {
      return new Response(
        "TRACEPASS Pages has not been connected to the TRACEPASS Worker. Check the TRACEPASS_WORKER Service binding.",
        { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } },
      );
    }

    try {
      return await env.TRACEPASS_WORKER.fetch(request);
    } catch (error) {
      console.error("TRACEPASS Pages → Worker forwarding failed", error);
      return new Response(
        "The TRACEPASS application is temporarily unavailable. Check the connected Worker deployment.",
        { status: 502, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } },
      );
    }
  },
};
