# syntax=docker/dockerfile:1.7
#
# Build expects `dist/server.cjs` to already exist on the host
# (run `npm run build:bundle` first).
#
# The bundle is a single self-contained CommonJS file produced by esbuild
# with all npm dependencies inlined, so this image needs NO `npm install`.
# That avoids npm-registry TLS failures behind corporate proxies
# (e.g. Zscaler / Netskope).

FROM node:20-alpine

ENV NODE_ENV=production

WORKDIR /app

# Bundled, dependency-free server
COPY dist/server.cjs ./server.cjs

# Run as non-root user
USER node

# MCP servers communicate over stdio – no ports exposed.
ENTRYPOINT ["node", "server.cjs"]
