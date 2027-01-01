# Hosting MatrikaOS at matrikaos.akkharlabs.com

MatrikaOS is one static HTML page, served by nginx on the same VPS as akkharlabs.com
(see `akkharlabs/DEPLOYMENT_RUNBOOK.md`). Nothing runs on the server.

## First time

1. **DNS (Cloudflare dashboard):** add an `A` record, name `matrikaos`,
   content `217.216.110.6`, **Proxied** (orange cloud). SSL mode stays **Full**.
2. **Build on the workstation:**
   ```bash
   cd nirdeshika-sdk/npm
   npm run build:web
   ```
3. **Upload the page and the vhost:**
   ```bash
   ssh truck-pai 'sudo mkdir -p /var/www/matrikaos && sudo chown rahathasan: /var/www/matrikaos'
   rsync -az --delete web-dist/ truck-pai:/var/www/matrikaos/
   scp deploy/matrikaos.akkharlabs.com.nginx truck-pai:/tmp/
   ssh truck-pai 'sudo mv /tmp/matrikaos.akkharlabs.com.nginx /etc/nginx/sites-available/matrikaos.akkharlabs.com \
     && sudo ln -sf /etc/nginx/sites-available/matrikaos.akkharlabs.com /etc/nginx/sites-enabled/ \
     && sudo nginx -t && sudo systemctl reload nginx'
   ```
4. **Check:**
   ```bash
   ssh truck-pai 'curl -sS -o /dev/null -w "%{http_code}\n" -H "Host: matrikaos.akkharlabs.com" http://127.0.0.1/'
   curl -sS https://matrikaos.akkharlabs.com/ | grep -o '<title>[^<]*'
   ```
   The title must say `মাতৃকা ওএস`. If you get the Brud admin page instead, the vhost
   is not loaded (the shared default vhost answers unknown hosts).

## Updating

```bash
npm run build:web && rsync -az --delete web-dist/ truck-pai:/var/www/matrikaos/
```
No nginx reload needed.
