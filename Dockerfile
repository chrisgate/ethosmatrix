# Production image for Coolify (or any Docker host).
# Needs at runtime: DATABASE_URL, SESSION_SECRET, SITE_URL (see README, "Deploy to Coolify").
# Mount a persistent volume at /app/uploads, otherwise uploaded images are lost on every deploy.
FROM node:22-bookworm-slim

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
# Retried because a dropped registry connection fails the deploy. npm also silently skips a
# platform binary (Tailwind, sharp) whose download fails, so loading them is part of each attempt.
ENV NPM_CONFIG_FETCH_RETRIES=5
RUN install() { npm ci && node -e "require('@tailwindcss/oxide'); require('lightningcss'); require('sharp')"; }; \
  install || (sleep 30 && install) || (sleep 60 && install)

COPY . .
RUN npm run build && npm prune --omit=dev && mkdir -p uploads

ENV NODE_ENV=production PORT=3000 UPLOAD_DIR=/app/uploads
VOLUME /app/uploads
EXPOSE 3000
# content migration first (runs once); the site still starts if it fails
CMD ["sh", "-c", "node scripts/migrate-services.mjs; exec npm start"]
