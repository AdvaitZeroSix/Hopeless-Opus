import axios from "axios";
import { performance } from "perf_hooks";

// Thin axios wrapper shared by sim scripts that need to make many
// sequential, authenticated calls per simulated team (register, advance
// story, start/complete a minigame, ...). Centralizes the same safety
// rules register-load-test.js needed:
//   - validateStatus: () => true — never throw on 4xx/5xx, the caller
//     decides what counts as a failure
//   - maxRedirects: 0 — a redirect-following client silently downgrades
//     POST to GET on a 301/302, which would hit a completely different
//     (and differently-authed) route than the one actually requested;
//     surfacing the raw redirect is far less confusing than that
export function createApiClient({ baseUrl, httpsAgent, httpAgent, timeoutMs }) {
  const instance = axios.create({
    baseURL: baseUrl,
    timeout: timeoutMs,
    httpsAgent,
    httpAgent,
    maxRedirects: 0,
    validateStatus: () => true,
  });

  // method: "get" | "post". path: e.g. "/api/story/current/me".
  // token: accessToken to send as a Bearer header, omit for public routes.
  async function call(method, path, { token, body } = {}) {
    const start = performance.now();
    try {
      const res = await instance.request({
        method,
        url: path,
        data: body,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        data: res.data,
        headers: res.headers,
        latencyMs: performance.now() - start,
      };
    } catch (err) {
      return {
        ok: false,
        status: 0, // never got a response — network error, timeout, TLS failure, etc.
        data: null,
        error: err.code || err.message,
        latencyMs: performance.now() - start,
      };
    }
  }

  return { call };
}
