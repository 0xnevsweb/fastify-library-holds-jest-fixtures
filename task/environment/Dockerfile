FROM node:22-bookworm-slim@sha256:7af03b14a13c8cdd38e45058fd957bf00a72bbe17feac43b1c15a689c029c732 AS node-builder

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        make \
        g++ \
        python3 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/library-holds-api

COPY library-holds-api/package.json ./

RUN npm install --no-fund --no-audit \
        fastify@4.28.1 \
        better-sqlite3@9.6.0 \
        jest@29.7.0 \
        supertest@7.0.0

FROM python:3.13-slim-bookworm@sha256:e4fa1f978c539608a10cdf74700ac32a3f719dfc6e8b6b6001da82deb36302a2

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        python3-pip \
        tmux \
        asciinema \
    && rm -rf /var/lib/apt/lists/*

COPY --from=node-builder /usr/local/bin/node /usr/local/bin/node
COPY --from=node-builder /usr/local/bin/npm /usr/local/bin/npm
COPY --from=node-builder /usr/local/bin/npx /usr/local/bin/npx
COPY --from=node-builder /usr/local/lib/node_modules /usr/local/lib/node_modules

RUN mkdir -p /opt/verifier/wheels \
    && pip3 download --no-cache-dir -d /opt/verifier/wheels \
        pytest==8.4.1 \
        pytest-json-ctrf==0.3.5

WORKDIR /app

COPY library-holds-api /app/library-holds-api
COPY --from=node-builder /app/library-holds-api/node_modules /app/library-holds-api/node_modules
