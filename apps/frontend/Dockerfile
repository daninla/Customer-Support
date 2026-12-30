FROM node:24-alpine AS build
WORKDIR /repository
RUN npm install --global pnpm@12.29.0
COPY . .
# "false" leaves the demo accounts out of the build (A43).
ARG VITE_SHOW_DEMO_ACCOUNTS=true
RUN pnpm install --frozen-lockfile \
  && pnpm --filter @support-desk/shared build \
  && pnpm --filter @support-desk/frontend build

FROM nginx:1.29-alpine
COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repository/apps/frontend/dist /usr/share/nginx/html
