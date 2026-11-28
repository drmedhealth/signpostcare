# SignpostCare relay as a plain Node 22 container.
# Build from the relay/ folder (it is self-contained):
#   docker build -t signpostcare-relay relay
#   docker run -p 8787:8787 -e API_KEY=... -e ALLOWED_ORIGINS=https://www.example-clinic.org signpostcare-relay

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY src src
RUN npm run build:node

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8787
COPY --from=build /app/dist/node.mjs ./node.mjs
USER node
EXPOSE 8787
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- http://127.0.0.1:8787/v1/health >/dev/null || exit 1
CMD ["node", "node.mjs"]
