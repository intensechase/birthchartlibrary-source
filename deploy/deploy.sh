#!/bin/bash
# BCL deploy, run on Helsinki by .github/workflows/deploy.yml through
# /root/deploy-bcl.sh (deploy/deploy-wrapper.sh: git pull, then this file).
# GitHub's deploy key can run ONLY that wrapper (authorized_keys forced command).
# The migration login (GitHub secret MIGRATE_DATABASE_URL) arrives on stdin.
#
# Secrets: /root/secrets/bcl.env (mode 600) is the only copy. Compose loads it
# at runtime (env_file, /root/docker-compose.yml); the build gets it as a
# BuildKit secret. Never add --build-arg or -e with a secret value.
# Change a value with: set-secret bcl NAME
#
# Blue/green: the new image is started on 127.0.0.1:3001 and must pass
# /api/health before it replaces the live container. If it fails, the live
# site is untouched and this script exits 1 (the workflow fails and alerts).
set -euo pipefail
ENV_FILE=/root/secrets/bcl.env
cd /root/bcl

val() { sed -n "s/^$1=//p" "$ENV_FILE"; }   # public values only

# Pending SQL migrations, BEFORE the new image is built. The migration login
# comes on stdin (one line); it goes to the container through a mode-600 env
# file that is deleted right after, never on a command line.
MIG=""
[ -t 0 ] || IFS= read -r -t 10 MIG || true
if [ -n "$MIG" ]; then
  MIG_ENV=$(mktemp /root/secrets/.migrate.XXXXXX)
  trap 'rm -f "$MIG_ENV"' EXIT
  printf 'MIGRATE_DATABASE_URL=%s\n' "$MIG" > "$MIG_ENV"
  unset MIG
  docker run --rm -v /root/bcl:/app -w /app --env-file "$MIG_ENV" node:22-alpine \
    sh -c "npm install --silent --no-save --no-audit --no-fund tsx pg dotenv && npm run migrate"
  rm -f "$MIG_ENV"
else
  echo "No migration login on stdin; skipping migrations"
fi

docker build \
  --secret id=bcl_env,src="$ENV_FILE" \
  --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY="$(val NEXT_PUBLIC_TURNSTILE_SITE_KEY)" \
  --build-arg NEXT_PUBLIC_APP_URL="$(val NEXT_PUBLIC_APP_URL)" \
  -t birthchartlibrary:next .

# Health-check the new image before it goes live, on the same private network as the live one (bcl-net, where Redis
# answers by name). /api/health covers the database; the ping covers Redis, which was unreachable Dec 27 to 30, 2026
# without anyone knowing.
docker rm -f birthchartlibrary-next >/dev/null 2>&1 || true
docker run -d --name birthchartlibrary-next --network bcl-net -p 127.0.0.1:3001:3000 \
  --env-file "$ENV_FILE" birthchartlibrary:next >/dev/null
healthy=0
for i in $(seq 1 30); do
  sleep 2
  if curl -sf http://127.0.0.1:3001/api/health >/dev/null 2>&1; then healthy=1; echo "New build healthy after $((i * 2))s"; break; fi
done
if [ "$healthy" -eq 1 ] && ! docker exec birthchartlibrary-next node -e '
  const u = new URL(process.env.REDIS_URL), s = require("net").connect(+u.port || 6379, u.hostname)
  s.setTimeout(3000, () => process.exit(1)).on("error", () => process.exit(1))
  s.on("connect", () => s.write("PING\r\n")).on("data", d => process.exit(String(d).startsWith("+PONG") ? 0 : 1))'; then
  echo "ERROR: the new build cannot reach Redis"
  healthy=0
fi
if [ "$healthy" -ne 1 ]; then
  echo "ERROR: new build failed its health check; the live site is unchanged"
  docker logs birthchartlibrary-next --tail 50 2>&1 || true
  docker rm -f birthchartlibrary-next >/dev/null 2>&1 || true
  exit 1
fi
docker rm -f birthchartlibrary-next >/dev/null

# Swap: the checked image becomes :latest and compose recreates the live container.
docker tag birthchartlibrary:next birthchartlibrary:latest
# -t 3: the old container gets 3 seconds to finish its open requests. The Cloudflare connector keeps its connections open, so it
# never exits by itself, and the default 10 seconds were spent with the site down (12 seconds in all, measured 12/31/2026).
cd /root && docker compose up -d --no-deps -t 3 birthchartlibrary-app
cd /root/bcl

# Scheduled jobs (deploy/cron/): reinstalled every deploy so the schedule stays in git.
install -d -m 700 /root/cron-jobs
install -m 700 /root/bcl/deploy/cron/bcl-daily.sh /root/cron-jobs/bcl-daily.sh
install -m 644 -o root -g root /root/bcl/deploy/cron/birthchartlibrary.cron /etc/cron.d/birthchartlibrary

# Keep the build cache near 1 GB (it grew ~350 MB per build; disk hit 76% 2026-05-25).
# -a is needed: without it only unreferenced cache is pruned, and on 2026-11-21 the
# cache reached 9.7 GB after four deploys in one day (disk alert at 84%).
docker builder prune -a --reserved-space 1GB -f | tail -1 || echo "builder prune failed (non-fatal)"
# Re-tagging :latest leaves the previous image untagged (~750 MB each deploy).
# Nothing rolls back to it, so remove dangling images now instead of at 05:00.
docker image prune -f | tail -1 || echo "image prune failed (non-fatal)"

# Warm the 50 most recently updated celebrity pages (cold ~765 ms vs warm ~162 ms).
# The cron secret goes to curl on stdin, never on the command line.
sleep 5
printf 'Authorization: Bearer %s\n' "$(val CRON_SECRET)" | \
  curl -sS --max-time 90 -H @- "http://127.0.0.1:3000/api/cron/warm-celebs?limit=50" \
  || echo "warm-celebs ping failed (non-fatal)"
echo

# IndexNow: send Bing only the pages whose sitemap lastmod changed since the last run
# (start date kept in /root/.indexnow-bcl-last; see scripts/indexnow.mjs)
node /root/bcl/scripts/indexnow.mjs --state=/root/.indexnow-bcl-last || echo "IndexNow ping failed (non-fatal)"
