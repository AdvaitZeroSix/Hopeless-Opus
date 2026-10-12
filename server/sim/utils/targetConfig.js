import https from "https";
import http from "http";

// Resolves --base-url (+ TLS/Netdata settings) the same, careful way for
// every sim script, so scripts that hit a live server all get the fixes
// already learned the hard way on register-load-test.js:
//   - a missing/invalid scheme fails with a clear message, not a raw
//     unhandled-exception stack trace
//   - a bare-IP target auto-disables TLS hostname validation (a cert can
//     only ever validate against a domain name, never an IP — otherwise
//     every request fails ERR_TLS_CERT_ALTNAME_INVALID before reaching
//     the app at all)
//   - a Netdata dashboard URL is derived so scripts can print it
export function resolveTargetConfig(cliArgs, { defaultBaseUrl, flagPrefix = "" } = {}) {
  const baseUrlFlag = `${flagPrefix}base-url`;
  const insecureTlsFlag = `${flagPrefix}insecure-tls`;
  const netdataUrlFlag = `${flagPrefix}netdata-url`;

  const rawBaseUrl = (
    cliArgs[baseUrlFlag] ||
    process.env.LOAD_TEST_BASE_URL ||
    defaultBaseUrl
  ).replace(/\/$/, "");

  let parsed;
  try {
    parsed = new URL(rawBaseUrl);
  } catch {
    console.error(
      `Invalid --${baseUrlFlag} "${rawBaseUrl}" — it needs a scheme, e.g. ` +
        `--${baseUrlFlag}=https://13.55.30.233 or --${baseUrlFlag}=http://localhost:8000`
    );
    process.exit(1);
  }

  const isIpLiteral = /^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname);
  const insecureTls =
    cliArgs[insecureTlsFlag] !== undefined
      ? cliArgs[insecureTlsFlag] !== "false"
      : isIpLiteral;

  // Always a custom agent with keepAlive — Node's default agent has
  // keepAlive: false, which means every single request (scripts here make
  // many sequential ones per simulated team) opens a brand-new TCP
  // connection and, over HTTPS, does a full TLS handshake from scratch.
  // At hundreds of concurrent teams each making dozens of calls, that's
  // thousands of needless handshakes competing for CPU — easily the
  // dominant cost, dwarfing actual server-side work. maxSockets is set
  // high since many teams' connections share one process-wide agent.
  const agentOptions = { keepAlive: true, keepAliveMsecs: 1000, maxSockets: 2000 };
  const httpsAgent = new https.Agent({
    ...agentOptions,
    rejectUnauthorized: !insecureTls,
  });
  const httpAgent = new http.Agent(agentOptions);

  const netdataUrl = cliArgs[netdataUrlFlag]
    ? cliArgs[netdataUrlFlag].replace(/\/$/, "")
    : process.env.NETDATA_URL
    ? process.env.NETDATA_URL.replace(/\/$/, "")
    : `http://${parsed.hostname}:19999`;

  return { baseUrl: rawBaseUrl, parsedBaseUrl: parsed, isIpLiteral, insecureTls, httpsAgent, httpAgent, netdataUrl };
}

export function parseArgs(argv) {
  const args = {};
  for (const raw of argv) {
    const match = /^--([^=]+)=(.*)$/.exec(raw);
    if (match) args[match[1]] = match[2];
  }
  return args;
}
