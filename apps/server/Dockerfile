# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
# The one image: the server, with the built web app it serves and the voices it speaks with. Build context: the
# repository root (see package.json "docker:build").
#
# Debian, not Alpine: ONNX Runtime's binaries need glibc.
#
# Everything but the last stage runs on the builder's own platform, never emulated (the runner is arm64, the cluster
# amd64): nothing is compiled for the target, and the one dependency with binaries ships them for every platform.
ARG NODE_IMAGE=node:26.15.1-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e
ARG PNPM_VERSION=12.30.1
ARG TURBO_VERSION=2.11.17

# ------ voices: the enabled ones, checked against voices.json; downloaded again only when it changes ------
FROM --platform=$BUILDPLATFORM ${NODE_IMAGE} AS voices
WORKDIR /repo/apps/server
COPY apps/server/voices.json ./
COPY apps/server/scripts/fetch-voices.mjs ./scripts/
RUN VOICES_DIR=/voices node scripts/fetch-voices.mjs

# ------ pnpm: shared by the stages below (npm/npx refuse the repo's pnpm-only devEngines) ------
FROM --platform=$BUILDPLATFORM ${NODE_IMAGE} AS pnpm
ARG PNPM_VERSION
ENV CI=true HUSKY=0 TURBO_TELEMETRY_DISABLED=1
RUN npm install -g pnpm@${PNPM_VERSION}

# ------ prune: only the server and the workspace packages it depends on (the domain, the web app) ------
FROM pnpm AS prune
ARG TURBO_VERSION
WORKDIR /repo
COPY . .
RUN pnpm dlx turbo@${TURBO_VERSION} prune @mimimi/server --docker

# ------ build, then deploy: production dependencies only, workspace packages injected ------
FROM pnpm AS build
ARG TARGETARCH
WORKDIR /repo
COPY --from=prune /repo/out/json/ ./
# Sources aren't here yet, so skip prepare hooks; the build runs what it needs.
RUN PACKAGED=true pnpm install --frozen-lockfile
COPY --from=prune /repo/out/full/ ./
# ONNX Runtime's binaries for every platform are 300 MB: only the target's stay (node calls amd64 x64).
RUN pnpm exec turbo run build --filter=@mimimi/server \
 && pnpm --filter=@mimimi/server deploy --prod /prod/server \
 && find /prod/server/node_modules/.pnpm/onnxruntime-node@*/node_modules/onnxruntime-node/bin -mindepth 3 -maxdepth 3 \
      -type d -not -path "*/linux/$(echo "$TARGETARCH" | sed s/amd64/x64/)" -exec rm -rf {} + \
 && test -n "$(find /prod/server/node_modules/.pnpm/onnxruntime-node@*/ -name onnxruntime_binding.node)"

# ------ runtime: non-root; what lasts is in PostgreSQL and on the audio volume ------
FROM ${NODE_IMAGE} AS runtime
# The server runs on node alone: without npm, its own dependencies (and their vulnerabilities) aren't in the image.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx \
 && mkdir -p /data/audio && chown -R node:node /data
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 VOICES_DIR=/voices AUDIO_DIR=/data/audio
WORKDIR /app
COPY --from=voices /voices /voices
COPY --from=build --chown=node:node /prod/server/node_modules ./node_modules
COPY --from=build --chown=node:node /prod/server/package.json /prod/server/voices.json ./
COPY --from=build --chown=node:node /prod/server/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
