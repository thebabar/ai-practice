# Hosting on C2

labs.prismskills.ai runs on Prism's C2 server, isolated from the other Prism apps.

| Piece | Where |
|---|---|
| Linux user | `labs-deploy` (no sudo, own group, password locked) |
| App | `/datadisk/labs/` → `repo/` (git clone of main), `releases/<sha>/`, `current` → live release, `deploy.log` |
| Config | `/home/labs-deploy/.config/labs.env` (600): `VITE_CLERK_PUBLISHABLE_KEY` only (public). No server API keys: chats use the visitor's own Anthropic key. |
| API | `server/api.mjs` on 127.0.0.1:3020, pm2 app `labs-api` under labs-deploy's own pm2 (`pm2-labs-deploy.service`) |
| Web | Apache vhost `labs.prismskills.ai` serves `current/dist`, proxies `/api/` to :3020. Template: `ops/apache-labs.conf` |
| Deploy | `/usr/local/bin/labs-deploy` (root-owned copy of `ops/labs-deploy`) |

## How a deploy happens

1. A push to `main` runs `.github/workflows/deploy.yml`.
2. It SSHes to C2 as `labs-deploy` with `LABS_DEPLOY_SSH_KEY` (secret in the `c2-production` environment, main only).
3. That key's `authorized_keys` line is `restrict,command="/usr/local/bin/labs-deploy"`, so the server runs its own script whatever the client sends: fetch `origin/main`, `npm ci`, build, switch `current`, restart `labs-api`, check `/api/healthz`, roll back if unhealthy.

Editing `ops/labs-deploy` or `ops/apache-labs.conf` here does not change the server: a server admin copies them over.

## Who can do what

- Anyone who can merge to `main` gets their code run as `labs-deploy` and could change what the site serves, including the page where visitors paste their Anthropic key. Keep `main` protected (PR + review).
- `labs-deploy` can't sudo or read the other apps on C2.

## Manual commands (on C2)

```bash
sudo -u labs-deploy /usr/local/bin/labs-deploy          # deploy main now
sudo -u labs-deploy tail -50 /datadisk/labs/deploy.log
sudo -u labs-deploy /home/labs-deploy/node/bin/pm2 logs labs-api --lines 50
```
