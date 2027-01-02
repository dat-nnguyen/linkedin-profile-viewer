FROM node:24.14.0-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json ./client/
RUN npm ci --include=dev
COPY client ./client
COPY src ./src
RUN npm run build

FROM node:24.14.0-bookworm-slim AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends memcached \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json ./client/
RUN npm ci --omit=dev
COPY src ./src
COPY --from=build /app/client/dist ./client/dist
COPY docker/start.sh ./docker/start.sh
ENV NODE_ENV=production MEMCACHED_SERVER=127.0.0.1:11211
USER node
EXPOSE 3000
CMD ["sh", "docker/start.sh"]
