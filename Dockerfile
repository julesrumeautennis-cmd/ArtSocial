FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
LABEL org.opencontainers.image.source="https://github.com/julesrumeautennis-cmd/ArtSocial"
WORKDIR /app
ENV NODE_ENV=production PORT=4173 ARTSOCIAL_DATA_DIR=/data
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY package.json ./
COPY server/ ./server/
COPY src/core/types.ts src/core/catalogue.ts src/core/layout.ts src/core/rooms.ts src/core/museums.ts ./src/core/
RUN mkdir /data && chown node:node /data
VOLUME ["/data"]
USER node
EXPOSE 4173
CMD ["node", "server/index.ts"]
