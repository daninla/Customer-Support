FROM node:24-alpine AS base
# Prisma's migration engine needs OpenSSL, which the Alpine image does not include.
RUN apk add --no-cache openssl
RUN npm install --global pnpm@12.29.0
WORKDIR /repository

FROM base AS build
COPY . .
# The backend build also generates the Prisma client.
RUN pnpm install --frozen-lockfile \
  && pnpm --filter @support-desk/shared build \
  && pnpm --filter @support-desk/backend build

# The image that runs: compiled code, migrations, seed and production dependencies only.
FROM base
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json apps/backend/
COPY apps/frontend/package.json apps/frontend/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --prod --filter "@support-desk/backend..."
COPY --from=build /repository/packages/shared/dist packages/shared/dist
COPY --from=build /repository/apps/backend/dist apps/backend/dist
# The seed is run from its sources and imports the generated client from `src`.
COPY --from=build /repository/apps/backend/src/generated apps/backend/src/generated
COPY apps/backend/prisma apps/backend/prisma
COPY apps/backend/prisma.config.ts apps/backend/
WORKDIR /repository/apps/backend
# Without this `pnpm db:seed` first tries to install again, which this user may not do.
ENV pnpm_config_verify_deps_before_run=false
USER node
EXPOSE 3000
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
