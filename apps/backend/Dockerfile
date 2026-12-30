FROM node:24-alpine
# Prisma's migration engine needs OpenSSL, which the Alpine image does not include.
RUN apk add --no-cache openssl
WORKDIR /repository
RUN npm install --global pnpm@12.29.0
COPY . .
# The backend build also generates the Prisma client.
RUN pnpm install --frozen-lockfile \
  && pnpm --filter @support-desk/shared build \
  && pnpm --filter @support-desk/backend build
WORKDIR /repository/apps/backend
EXPOSE 3000
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
