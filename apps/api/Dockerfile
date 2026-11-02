# Build context: repository root (see docker-compose.yml).
FROM node:24-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.23.0 --activate
WORKDIR /repo

FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2.11.10 prune @focus-sash/api --docker

FROM base AS builder
COPY --from=pruner /repo/out/json/ .
RUN pnpm install --frozen-lockfile
COPY --from=pruner /repo/out/full/ .
RUN pnpm turbo run build --filter=@focus-sash/api
# Production-only node_modules; workspace packages are copied in with their built dist (and db migrations).
RUN pnpm --filter @focus-sash/api deploy --prod --legacy /prod/api

FROM node:24-alpine AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder --chown=node:node /prod/api .
USER node
EXPOSE 4000
CMD ["node", "dist/src/main.js"]
