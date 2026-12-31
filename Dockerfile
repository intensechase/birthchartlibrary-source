FROM node:22.24.0-alpine3.25 AS base

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Build
# Build args (NEXT_PUBLIC_*) are inlined into client JS by Next.js, so
# they are public by design and safe to bake in.
#
# DATABASE_URL is required at build time because ~489 pages use
# getStaticProps to query Postgres, but is mounted as a BuildKit secret
# rather than passed as a --build-arg. It exists only on the temporary
# secret tmpfs inside this RUN step and is never written to any image
# layer — `docker history` will not reveal it.
#
# All other runtime secrets (JWT_SECRET, RESEND_API_KEY,
# TURNSTILE_SECRET_KEY, CRON_SECRET, S3_*) are loaded at container start
# by compose (env_file /root/secrets/bcl.env). The build secret is that same
# file (deploy/deploy.sh); only DATABASE_URL is read from it here.
COPY . .
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ARG NEXT_PUBLIC_APP_URL
RUN --mount=type=secret,id=bcl_env,required=true \
    DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' /run/secrets/bcl_env)" \
    npm run build
# The server's checkout has folders only root can open; the site below runs as "node" and must be able to read them.
RUN chmod -R a+rX .next/standalone .next/static public data

# Production
FROM node:22.24.0-alpine3.25 AS runner
WORKDIR /app
ENV NODE_ENV=production
# Longer than the 90 seconds the Cloudflare connector keeps idle connections. At the default 5 seconds it can reuse one
# the site has just closed, and that visitor gets an error (12/31/2026).
ENV KEEP_ALIVE_TIMEOUT=100000

COPY --from=base /app/.next/standalone ./
COPY --from=base /app/.next/static ./.next/static
COPY --from=base /app/public ./public
COPY --from=base /app/data ./data

# Runs as the image's own "node" user, not root (security check 12/30/2026). The code stays owned by root, so the
# running site cannot change it. The one folder it writes to is the cache of resized images.
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node

EXPOSE 3000
CMD ["node", "server.js"]
