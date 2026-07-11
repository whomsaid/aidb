# Deployment Guide

Two supported paths — pick one. Both end with the same result: your API live behind Nginx with HTTPS.

- **Path A — Docker** (recommended): one `docker compose up`, MySQL + app + Nginx all containerized.
- **Path B — Bare-metal**: Node + PM2 directly on the VPS, MySQL installed separately, Nginx as a system service.

Either way, start with a VPS (DigitalOcean, Hetzner, Linode, AWS Lightsail — anything with a public IP and SSH access) running Ubuntu 22.04+, and a domain pointed at it (an A record for `api.yourdomain.com`).

---

## Path A — Docker Compose

### 1. Prerequisites on the VPS
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # log out/in after this
sudo apt install docker-compose-plugin -y
```

### 2. Get the code onto the server
```bash
git clone <your-repo-url> notemind-ai
cd notemind-ai/backend
cp .env.example .env
nano .env   # fill in real DB password, JWT secrets, OPENAI_API_KEY
```
Also set `DB_PASSWORD` / `DB_ROOT_PASSWORD` / `DB_USER` / `DB_NAME` in `.env` — `docker-compose.yml` reads them from the same file.

### 3. Edit the Nginx server name
In `deploy/nginx.conf`, replace `api.yourdomain.com` with your real domain.

### 4. Bring the stack up
```bash
docker compose up -d --build
docker compose logs -f app   # confirm "NoteMind AI backend listening..."
```
MySQL auto-runs everything in `database/migrations/` on first boot (via the mounted `docker-entrypoint-initdb.d`), so the schema is ready immediately. To seed demo data:
```bash
docker compose exec app npm run seed
```

### 5. Add HTTPS
```bash
sudo apt install certbot python3-certbot-nginx -y
```
Since Nginx is inside a container here, the simplest approach is to run a second, host-level Nginx that terminates TLS and proxies to the container's port 80 — or use a swappable approach like adding a `certbot/certbot` container with a shared volume for `/etc/letsencrypt`. For a single-domain setup, the host-Nginx approach is simplest:
```bash
sudo apt install nginx -y
# stop the container's port 80 mapping conflict by changing docker-compose.yml's nginx port to "8080:80"
# then point host Nginx at 127.0.0.1:8080, and run:
sudo certbot --nginx -d api.yourdomain.com
```

### 6. Updating after a code change
```bash
git pull
docker compose up -d --build app
docker compose exec app npm run migrate   # if there's a new migration file
```

---

## Path B — Bare-metal (Node + PM2 + system MySQL + system Nginx)

### 1. Install Node.js, MySQL, Nginx, PM2
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs mysql-server nginx
sudo npm install -g pm2
```

### 2. Set up MySQL
```bash
sudo mysql_secure_installation
sudo mysql -u root -p
```
```sql
CREATE DATABASE notemind_ai;
CREATE USER 'notemind_user'@'localhost' IDENTIFIED BY 'a-strong-password';
GRANT ALL PRIVILEGES ON notemind_ai.* TO 'notemind_user'@'localhost';
FLUSH PRIVILEGES;
```

### 3. Get the code and configure
```bash
git clone <your-repo-url> notemind-ai
cd notemind-ai/backend
npm ci --omit=dev
cp .env.example .env
nano .env   # DB_HOST=127.0.0.1, real DB creds, JWT secrets, OPENAI_API_KEY, NODE_ENV=production
npm run migrate
npm run seed   # optional demo data
```

### 4. Start with PM2 using the provided ecosystem file
```bash
pm2 start deploy/ecosystem.config.js --env production
pm2 save
pm2 startup   # follow the printed command to enable boot-start
```
Check it's alive: `pm2 status`, `pm2 logs notemind-api`, `curl localhost:5000/api/v1/health`.

### 5. Nginx
```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/notemind
# edit /etc/nginx/sites-available/notemind:
#   - replace "server app:5000;" with "server 127.0.0.1:5000;" (uncomment the bare-metal line)
sudo ln -s /etc/nginx/sites-available/notemind /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 6. HTTPS
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d api.yourdomain.com
```

### 7. Updating after a code change
```bash
cd notemind-ai/backend
git pull
npm ci --omit=dev
npm run migrate
pm2 reload deploy/ecosystem.config.js --env production
```

---

## CI/CD (GitHub Actions) — automatic deploy on push to `main`

Two workflow files are included in `.github/workflows/`:

- **`ci.yml`** — runs on every push/PR: installs deps, runs the full test suite. Also reusable
  (`workflow_call`) so `deploy.yml` can depend on it.
- **`deploy.yml`** — on push to `main`, waits for tests to pass, then SSHes into your VPS,
  pulls the latest code, reinstalls deps, runs any new migrations, and does a zero-downtime
  `pm2 reload`.

This wires up **Path B (bare-metal + PM2)** out of the box. If you're on Path A (Docker), swap
the `script:` block in `deploy.yml` for:
```bash
cd ${{ secrets.APP_DIR }}
git pull origin main
cd backend
docker compose up -d --build app
docker compose exec -T app npm run migrate
```

### Required GitHub repo secrets
Go to **Settings → Secrets and variables → Actions** on your GitHub repo and add:

| Secret | Value |
|---|---|
| `SSH_HOST` | Your VPS's public IP or hostname |
| `SSH_USERNAME` | The SSH user (e.g. `ubuntu`, `deploy`) |
| `SSH_PRIVATE_KEY` | The **private** key matching a public key already in that user's `~/.ssh/authorized_keys` on the VPS |
| `SSH_PORT` | Usually `22` (optional — defaults to 22) |
| `APP_DIR` | Absolute path to where you `git clone`d the repo on the VPS, e.g. `/home/deploy/notemind-ai` |

Generate a deploy-only SSH key pair locally (`ssh-keygen -t ed25519 -f notemind_deploy_key`), add
the `.pub` to the VPS user's `authorized_keys`, and paste the private key's contents into the
`SSH_PRIVATE_KEY` secret. Don't reuse your personal SSH key.

Once those secrets exist, every push to `main` that passes tests deploys automatically.

---

## Post-deploy checklist
- [ ] `curl https://api.yourdomain.com/api/v1/health` returns `{ "success": true, "data": { "status": "ok" } }`
- [ ] `.env` has production JWT secrets (not the example placeholders) and `NODE_ENV=production`
- [ ] `CLIENT_ORIGINS` in `.env` matches your real app/web origins (tightens CORS)
- [ ] Firewall (`ufw`) allows only 80/443/22, MySQL port not exposed publicly (Path A: don't publish `3306` externally in `docker-compose.yml` once confirmed working — remove that `ports:` mapping)
- [ ] A real `OPENAI_API_KEY` with billing enabled is set
- [ ] `pm2 startup` / Docker's `restart: unless-stopped` confirmed to survive a server reboot (`sudo reboot`, then check it's back up)
