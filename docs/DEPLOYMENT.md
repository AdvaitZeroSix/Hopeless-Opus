# Deployment — Runbook

> **Author**: sparrow7559
> **Date modified**: 2026-10-10
> **Status**: Implemented
> **Classification**: ops / runbook
> **Summary**: How to deploy this project to an AWS Lightsail instance using Docker Compose (backend + static-SPA frontend + Nginx edge proxy), with MongoDB Atlas as the database. Covers first deploy over plain HTTP and the follow-up steps once a domain + SSL are available.
>
> **References — files this doc documents or depends on:**
> - `docker-compose.yml`
> - `server/Dockerfile`, `server/.env.example`, `server/server.js`
> - `client/Dockerfile`, `client/nginx.conf`
> - `nginx/nginx.conf`
> - Related docs: [SETUP-AND-PLAN.md](./SETUP-AND-PLAN.md) §1.9 (original intent this implements)
>
> **Change log:**
> - 2026-10-10 sparrow7559 — initial runbook, first deploy to Lightsail (no domain yet, HTTP only)

---

## 1. Overview

The app is two independent packages — `client/` (React 19 + Vite, builds to a static SPA) and `server/` (Express 5 + Mongoose API) — with no shared runtime. Production runs them as three Docker containers behind an Nginx edge proxy:

```
Internet ──▶ nginx:80 ──▶ /api/*  ──▶ backend  (Node, port 8000)
                      └─▶ /*      ──▶ frontend (Nginx serving client/dist, port 3000)
```

`backend` talks to MongoDB Atlas over the internet (no Mongo container). There is no CI/CD — deploys are a manual SSH session running `docker compose up -d --build`.

This mirrors the shape used in last year's sibling project (docker-compose + nginx + certbot), adapted to this repo's actual port (`8000`, not `5000`) and env vars.

## 2. One-time AWS setup

### 2.1 Create the Lightsail instance
1. AWS Console → Lightsail → Create instance.
2. Platform **Linux/Unix**, blueprint **OS Only → Ubuntu 22.04 LTS** (not the Node.js blueprint — Docker brings its own Node).
3. Plan: **$20/mo (4 GB RAM / 2 vCPU)**. The 512MB/1GB tiers risk OOM during the client's Vite build stage.
4. Name it, create it.
5. Instance → **Networking tab** → attach a **static IP** (free while attached to a running instance).
6. **Networking tab → Firewall**: open `22` (SSH, restrict source if possible), `80` (HTTP), `443` (HTTPS — open now for later).

### 2.2 SSH access

**Browser SSH (no local setup):** Lightsail console → instance → **Connect tab** → **Connect using SSH**.

**From your own machine (Windows/PowerShell):**
```powershell
# Lightsail console → Connect tab → "Download default key" → save e.g. to:
#   C:\Users\viraj\.ssh\LightsailDefaultKey.pem

# Windows OpenSSH refuses a key readable by other users:
icacls "C:\Users\viraj\.ssh\LightsailDefaultKey.pem" /inheritance:r
icacls "C:\Users\viraj\.ssh\LightsailDefaultKey.pem" /grant:r "$($env:USERNAME):(R)"

ssh -i "C:\Users\viraj\.ssh\LightsailDefaultKey.pem" ubuntu@<STATIC_IP>
```
Optional `~/.ssh/config` shortcut:
```
Host hopeless-opus
  HostName <STATIC_IP>
  User ubuntu
  IdentityFile C:\Users\viraj\.ssh\LightsailDefaultKey.pem
```
then just `ssh hopeless-opus`. To copy a file up instead of editing over SSH:
```powershell
scp -i "C:\Users\viraj\.ssh\LightsailDefaultKey.pem" .\server.env ubuntu@<STATIC_IP>:/home/ubuntu/hopeless-opus/server/.env
```

### 2.3 Install Docker on the instance
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER   # re-login or `newgrp docker` after this
sudo apt install -y git
docker compose version
```

### 2.4 MongoDB Atlas
1. Create a cluster at cloud.mongodb.com.
2. Database Access → add a user (strong password, read/write on the target DB).
3. Network Access → allow-list the Lightsail **static IP** specifically (not `0.0.0.0/0`).
4. Connect → Drivers → Node.js → copy the connection string:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority`

## 3. Deploying

```bash
git clone <repo-url> hopeless-opus
cd hopeless-opus
nano server/.env
```
```
PORT=8000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority
JWT_SECRET=<openssl rand -hex 32>
CORS_ORIGINS=http://<STATIC_IP>
RESEND_API_KEY=<resend key>
CLOUDINARY_CLOUD_NAME=<...>
CLOUDINARY_KEY=<...>
CLOUDINARY_SECRET=<...>
```
`server/.env.example` lists all required keys — keep it in sync if new ones are added.

```bash
docker compose up -d --build
docker compose ps                 # all 3 containers should show "Up"
docker compose logs -f backend    # confirm Mongo connected, no crash loop
```

Visit `http://<STATIC_IP>` — site should load, and `http://<STATIC_IP>/api/health` should return `{ ok: true }`.

**Redeploying after a code change:**
```bash
cd hopeless-opus
git pull
docker compose up -d --build
```

## 4. Adding a domain + SSL (do this once the domain is available)

1. DNS: A record for the domain (and `www`) → the Lightsail static IP.
2. `nginx/nginx.conf`: change `server_name _;` to `server_name yourdomain.com www.yourdomain.com;`.
3. `server/.env`: `CORS_ORIGINS=https://yourdomain.com`.
4. Add a `certbot` service to `docker-compose.yml`:
   ```yaml
     certbot:
       image: certbot/certbot
       container_name: certbot
       volumes:
         - ./certbot/conf:/etc/letsencrypt
         - ./certbot/www:/var/www/certbot
       entrypoint: "/bin/sh -c 'trap exit TERM; while :; do sleep 12h & wait $${!}; certbot renew; done;'"
   ```
   Mount the same two volumes into `nginx`, add a `/.well-known/acme-challenge/` location block, and expose `443:443`.
5. Run certbot's webroot flow to obtain the cert, then add a `listen 443 ssl` block (`ssl_certificate` / `ssl_certificate_key` pointing at the issued files) and have `listen 80` redirect to 443.
6. `docker compose up -d --build`.

## 5. Checklist

### 5.1 AWS account
- [ ] AWS credit code redeemed (Billing → Credits → Redeem credit) and confirmed to cover Lightsail
- [ ] Billing budget/alert created so you're notified before the credit runs out

### 5.2 Lightsail instance
- [ ] Instance created — Ubuntu 22.04 LTS, OS Only blueprint, $20/mo (4GB/2vCPU) plan
- [ ] Static IP attached
- [ ] Firewall rules open: 22 (SSH), 80 (HTTP), 443 (HTTPS)
- [ ] Can SSH in (browser SSH or local key, §2.2)
- [ ] Docker + Compose plugin installed (`docker compose version` works)
- [ ] git installed

### 5.3 MongoDB Atlas
- [ ] Cluster created
- [ ] DB user created with read/write on the target database
- [ ] Lightsail static IP added to Network Access allow-list (not `0.0.0.0/0`)
- [ ] Connection string copied

### 5.4 Repo on the server
- [ ] Repo cloned to the instance
- [ ] `server/.env` created with all keys from `server/.env.example` filled in (`MONGO_URI`, `JWT_SECRET`, `CORS_ORIGINS`, `RESEND_API_KEY`, `CLOUDINARY_*`)
- [ ] `CORS_ORIGINS` set to `http://<STATIC_IP>` (or the domain once added)

### 5.5 First deploy
- [ ] `docker compose up -d --build` completes without errors
- [ ] `docker compose ps` shows `backend`, `frontend`, `nginx` all `Up`
- [ ] `docker compose logs backend` shows Mongo connected, no crash loop
- [ ] `http://<STATIC_IP>/api/health` returns `{ ok: true }`
- [ ] Site loads at `http://<STATIC_IP>`; refreshing on a non-root client route doesn't 404
- [ ] Login/signup works end-to-end (Mongo + JWT)
- [ ] Image upload works (Cloudinary env vars correct)
- [ ] Password-reset email sends (Resend key correct)

### 5.6 Domain + SSL (once the domain is available — §4)
- [ ] DNS A record(s) point at the static IP
- [ ] `nginx/nginx.conf` `server_name` updated to the real domain
- [ ] `CORS_ORIGINS` updated to `https://yourdomain.com`
- [ ] `certbot` service added to `docker-compose.yml`, volumes mounted into `nginx`
- [ ] Cert issued, `listen 443 ssl` block added, `listen 80` redirects to 443
- [ ] Site loads over `https://` with a valid cert; `http://` redirects

## 6. Notes / Gotchas

- **`trust proxy`**: `server/server.js` sets `app.set("trust proxy", 1)` — required because Nginx sits in front of Node on the same box. Without it, `express-rate-limit` and any IP-based logic see `127.0.0.1` for every request. The `X-Forwarded-*` headers set in `nginx/nginx.conf` are what make this work — don't drop them if you edit the proxy config.
- **No CI/CD.** Deploys are manual (`git pull` + `docker compose up -d --build` over SSH). If this becomes painful, the next step is a GitHub Actions workflow that SSHes in and runs the same two commands.
- **Vite build happens inside the `frontend` image build**, not on the host — it's the single biggest memory spike in the stack, which is why the instance plan is 4GB and not smaller.
- **Client calls the API same-origin** (`/api/...`, proxied by Nginx to `backend:8000`) — there is no `VITE_API_URL` build arg in play. If the frontend and backend ever need to live on different origins, that'll need to be introduced.
- **Secrets**: `server/.env` is never committed (gitignored). `server/.env.example` documents the keys without values — keep it updated whenever a new env var is introduced (Cloudinary's three vars were missing from it until this doc's initial pass).
- **Atlas IP allow-list** is scoped to the single Lightsail static IP, not `0.0.0.0/0` — if the instance is ever recreated without preserving the static IP, update the Atlas allow-list too.
