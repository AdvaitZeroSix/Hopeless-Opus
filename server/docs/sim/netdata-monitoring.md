# Watching Server Metrics During a Sim Run (Netdata)

> **Author**: Prasang Motwani
> **Date modified**: 2026-10-11
> **Status**: Implemented
> **Classification**: stress-test runbook
> **Summary**: How to install Netdata on the deployment host and have sim
> scripts point you at its live dashboard while a run is in flight.
>
> **References — files this doc documents or depends on:**
> - Script: [`server/sim/phase1/register-load-test.js`](../../sim/phase1/register-load-test.js)
> - Related docs: [`server/docs/sim/phase1-register-load-test.md`](./phase1-register-load-test.md)
>
> **Change log:**
> - 2026-10-11 Prasang Motwani — initial setup + script integration.

---

## 1. Overview

Sim scripts measure what the *client side* sees (status codes, latency).
They can't tell you *why* the server behaved a certain way — whether it was
CPU-bound, out of memory, or saturating its DB connections. [Netdata](https://www.netdata.cloud/)
is a free, real-time system-monitoring agent that runs on the server host
itself and gives you that view (CPU, RAM, disk I/O, network, per-process
stats) in a live dashboard, with ~1s resolution.

This integration is deliberately shallow: Netdata runs independently on the
host, and the sim script just prints its dashboard URL at the start of a
run so you can have it open in a browser tab while requests fire. No API
polling or report embedding — Netdata's own UI already shows history across
the run window.

## 2. One-time setup on the server host

Only needed on a host you control (a VPS/Lightsail instance with SSH
access — this will not work on a managed PaaS with no shell access to the
underlying machine).

1. SSH into the instance.
2. Install Netdata:
   ```bash
   curl https://get.netdata.cloud/kickstart.sh > /tmp/netdata-kickstart.sh
   sh /tmp/netdata-kickstart.sh --stable-channel --disable-telemetry
   ```
   This registers and starts a systemd service listening on port `19999`.
3. Open port `19999` in the host's firewall so you can reach the dashboard
   from your machine. On Lightsail: instance → **Networking** tab → add a
   firewall rule, TCP, port `19999` (restrict the source to your own IP
   unless you want it public — the dashboard has no auth by default).
4. Visit `http://<host>:19999` to confirm it's up.

Netdata persists across reboots as a systemd service — this is a one-time
setup per host, not a per-run step.

## 3. Using it from a sim script

Every script under `server/sim/` that hits a live server accepts
`--netdata-url` (or env var `NETDATA_URL`). If omitted, it defaults to the
same hostname as `--base-url` on port `19999` — i.e. if your server and
Netdata run on the same host (the normal case), you don't need to pass
anything extra:

```bash
node server/sim/phase1/register-load-test.js \
  --users=500 \
  --base-url=https://your-lightsail-domain.example
```

prints, before firing any requests:

```
Watch live server metrics: http://your-lightsail-domain.example:19999
```

Open that link, then run the script — watch CPU/RAM/network spike (or not)
in real time as the 500 requests land.

Override when Netdata lives elsewhere (different host/port, SSH tunnel,
reverse proxy):

```bash
node server/sim/phase1/register-load-test.js --users=500 \
  --base-url=https://your-domain.example \
  --netdata-url=http://127.0.0.1:19999   # e.g. via an SSH tunnel
```

The resolved URL is also saved in the run's JSON report (`netdataUrl`
field) purely so you remember which dashboard you were watching for a given
run — it is not fetched or embedded.

## 4. Notes / Gotchas

- Netdata's dashboard has **no authentication by default** — don't leave
  port 19999 open to `0.0.0.0/0` on a long-lived production host; restrict
  the firewall rule to your IP, or tunnel over SSH instead of opening the
  port at all (`ssh -L 19999:localhost:19999 user@host`, then use
  `--netdata-url=http://127.0.0.1:19999`).
- Netdata's own history is short-lived in-memory by default (the dashboard
  keeps recent data; it isn't a long-term metrics store). Watch it live
  during the run — don't expect to review a run's metrics days later unless
  you've configured a backend (not covered here).
- This gives you host-level metrics (CPU/RAM/network/disk), not
  application-level ones (e.g. Mongo query time, Node event-loop lag) unless
  you install additional Netdata collectors for those — out of scope for
  this basic setup.
