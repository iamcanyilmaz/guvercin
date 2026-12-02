# Güvercin web (PWA) — Coolify: Build Pack = Dockerfile, port 80
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV CI=1 EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1
RUN npx expo export --platform web --output-dir dist && node scripts/pwa.mjs dist

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
