#!/usr/bin/env bash
# One-time bootstrap for the Let's Encrypt cert.
#
# nginx/nginx.conf's 443 block expects a real cert to already exist, but
# certbot can only obtain one via nginx serving the ACME HTTP-01 challenge
# on port 80 — and nginx won't start without a cert on disk first. This
# script breaks that deadlock: issue a throwaway self-signed cert so nginx
# can start, swap it for the real one, then reload.
#
# Safe to re-run: skips straight to exit if a real cert is already present.
set -euo pipefail

domain="hopelessopus.istemanipal.com"
email="${CERTBOT_EMAIL:?Set CERTBOT_EMAIL=you@example.com and re-run}"
data_path="./certbot/conf"

if [ -d "$data_path/live/$domain" ]; then
  echo "Certificate already exists for $domain, nothing to do."
  exit 0
fi

echo "### Creating dummy certificate for $domain ..."
mkdir -p "$data_path/live/$domain"
docker compose run --rm --entrypoint "sh -c '\
  openssl req -x509 -nodes -newkey rsa:2048 -days 1 \
    -keyout /etc/letsencrypt/live/$domain/privkey.pem \
    -out /etc/letsencrypt/live/$domain/fullchain.pem \
    -subj /CN=localhost'" certbot

echo "### Starting nginx ..."
docker compose up -d nginx

echo "### Deleting dummy certificate ..."
docker compose run --rm --entrypoint "sh -c '\
  rm -rf /etc/letsencrypt/live/$domain \
         /etc/letsencrypt/archive/$domain \
         /etc/letsencrypt/renewal/$domain.conf'" certbot

echo "### Requesting real certificate for $domain ..."
docker compose run --rm --entrypoint "\
  certbot certonly --webroot -w /var/www/certbot \
    -d $domain --email $email --agree-tos --no-eff-email" certbot

echo "### Reloading nginx ..."
docker compose exec nginx nginx -s reload

echo "### Done. https://$domain should now have a valid cert."
