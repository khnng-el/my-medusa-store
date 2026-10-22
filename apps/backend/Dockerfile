# syntax=docker/dockerfile:1
# Build context: repository root (docker build -f apps/backend/Dockerfile .)
ARG NODE_IMAGE=node:22-bookworm-slim@sha256:c3de60bf2f9dd0ac6370e6117950ff62d6e339527e7472301c9c78a017978392

FROM ${NODE_IMAGE} AS build
ENV CI=1
RUN corepack enable && corepack prepare pnpm@10.11.1 --activate
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/backend/package.json apps/backend/package.json
RUN mkdir -p apps/storefront
COPY apps/storefront/package.json apps/storefront/package.json
RUN pnpm install --frozen-lockfile --filter @dtc/backend...
COPY apps/backend apps/backend
RUN cd apps/backend && pnpm run build
RUN cd apps/backend/.medusa/server && pnpm install --prod --ignore-workspace --no-frozen-lockfile

FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production
RUN useradd --system --uid 10002 --create-home --shell /usr/sbin/nologin medusa
WORKDIR /app
COPY --from=build --chown=10002:10002 /repo/apps/backend/.medusa/server /app
USER 10002
EXPOSE 9000
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --retries=10 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:9000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node_modules/.bin/medusa", "start"]
