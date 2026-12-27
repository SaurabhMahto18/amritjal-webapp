// Coalesce identical authenticated reads only while the network request is pending.
// No results are cached. Writes invalidate pending entries before and after completion.
export function createCoalescedFetch({
  baseUrl,
  fetchImpl = (...args) => globalThis.fetch(...args),
  maxPending = 128,
}) {
  const origin = new URL(baseUrl).origin;
  const pending = new Map();
  let writes = 0;
  const allowedInit = new Set([
    "method", "headers", "signal", "body", "credentials", "mode", "cache",
    "redirect", "referrer", "referrerPolicy", "integrity", "keepalive"
  ]);

  return async function coalescedFetch(input, init = {}) {
    let url;
    try {
      url = new URL(input instanceof Request ? input.url : input, baseUrl);
    } catch {
      return fetchImpl(input, init);
    }
    if (url.origin !== origin) return fetchImpl(input, init);
    const method = (init.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
      pending.clear();
      writes++;
      try {
        return await fetchImpl(input, init);
      } finally {
        writes--;
        pending.clear();
      }
    }
    const isRead = (method === "GET" && url.pathname === "/auth/v1/user")
      || ((method === "GET" || method === "HEAD") && /^\/rest\/v1\/[^/]+$/.test(url.pathname)
          && url.pathname !== "/rest/v1/rpc");
    if (!isRead || writes || input instanceof Request || init.signal || init.body != null
        || Object.keys(init).some((key) => !allowedInit.has(key))) {
      return fetchImpl(input, init);
    }
    const headers = new Headers(init.headers);
    if (!/^Bearer\s+\S+/i.test(headers.get("authorization") || "")) {
      return fetchImpl(input, init);
    }
    // URL, bearer token, all headers, and transport options must match exactly.
    const options = Object.keys(init).filter((key) => key !== "headers" && key !== "method" && key !== "signal" && key !== "body")
      .sort().map((key) => [key, init[key]]);
    const key = JSON.stringify([method, url.href, Array.from(headers.entries()).sort(), options]);
    let request = pending.get(key);
    if (!request) {
      if (pending.size >= maxPending) return fetchImpl(input, init);
      request = Promise.resolve().then(() => fetchImpl(input, init));
      pending.set(key, request);
      const cleanup = () => { if (pending.get(key) === request) pending.delete(key); };
      request.then(cleanup, cleanup);
    }
    // Each Supabase caller parses its own response body.
    return (await request).clone();
  };
}
