FROM node:22-bookworm-slim@sha256:7af03b14a13c8cdd38e45058fd957bf00a72bbe17feac43b1c15a689c029c732

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        make \
        g++ \
        python3 \
        tmux \
        asciinema \
    && rm -rf /var/lib/apt/lists/*

RUN curl -LsSf https://astral.sh/uv/0.5.11/install.sh | sh
ENV PATH="/root/.local/bin:${PATH}"

RUN uv venv /opt/venv \
    && uv pip install --python /opt/venv/bin/python \
        pytest==8.4.1 \
        pytest-json-ctrf==0.3.5

ENV PATH="/opt/venv/bin:${PATH}"

WORKDIR /app/library-holds-api

COPY library-holds-api/package.json ./

RUN npm install --no-fund --no-audit \
        fastify@4.28.1 \
        better-sqlite3@9.6.0 \
        jest@29.7.0 \
        supertest@7.0.0

WORKDIR /app

COPY library-holds-api /app/library-holds-api
