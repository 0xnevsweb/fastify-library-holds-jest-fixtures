#!/bin/bash
set -euo pipefail

cd /app/library-holds-api

FIXTURE_FILE="tests/fixtures/index.js"

echo "==> Reading fixture harness: ${FIXTURE_FILE}"
if [ ! -f "${FIXTURE_FILE}" ]; then
  echo "ERROR: missing ${FIXTURE_FILE}" >&2
  exit 1
fi

echo "==> Diagnosing fixture load order relative to createApp seeding"
already_fixed=0
if python3 <<'PY'
import re
import sys
from pathlib import Path

content = Path("tests/fixtures/index.js").read_text()
ready_idx = content.find("await app.ready()")
if ready_idx == -1:
    print("BUG: missing await app.ready()", file=sys.stderr)
    sys.exit(2)

post_ready = content[ready_idx:]
if not re.search(r"execSqlFile\s*\(\s*app\.db\s*,", post_ready):
    print(
        "BUG: suite SQL must run through app.db after app.ready() so createApp seeds first",
        file=sys.stderr,
    )
    sys.exit(2)

print("OK: fixtures load after app bootstrap", file=sys.stderr)
PY
then
  already_fixed=1
fi

if [ "${already_fixed}" -eq 1 ]; then
  echo "==> Harness already correct; skipping patch"
else
  echo "==> Patching ${FIXTURE_FILE}"
  node <<'NODE'
const fs = require("node:fs");

const fixturePath = "tests/fixtures/index.js";
const src = fs.readFileSync(fixturePath, "utf8");

const mapMatch = src.match(/const FIXTURE_MAP = \{[\s\S]*?\};/);
if (!mapMatch) {
  throw new Error("FIXTURE_MAP block not found in existing harness");
}

const fixed = `const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { createApp } = require("../../src/app");

function execSqlFile(db, filePath) {
  const sql = fs.readFileSync(filePath, "utf8");
  db.exec(sql);
}

function fixtureSqlPath(name) {
  return path.join(__dirname, "..", "sql", name);
}

${mapMatch[0]}

async function withIsolatedDb(name, fn) {
  const originalDbFile = process.env.DB_FILE;
  const unique = \`\${Date.now()}-\${Math.random().toString(16).slice(2)}\`;
  const dbPath = path.join(os.tmpdir(), \`library-holds-\${name}-\${unique}.db\`);
  process.env.DB_FILE = dbPath;

  const app = createApp({ dbFile: dbPath });
  await app.ready();

  try {
    for (const sqlFile of FIXTURE_MAP[name] || []) {
      execSqlFile(app.db, fixtureSqlPath(sqlFile));
    }
    await fn({ app, db: app.db, dbPath });
  } finally {
    await app.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
    if (originalDbFile) {
      process.env.DB_FILE = originalDbFile;
    } else {
      delete process.env.DB_FILE;
    }
  }
}

module.exports = { withIsolatedDb, execSqlFile, fixtureSqlPath, createApp, FIXTURE_MAP };
`;

fs.writeFileSync(fixturePath, fixed);
console.log("Patched harness to layer suite SQL after createApp on app.db");
NODE
fi

echo "==> Verifying npm test (default seed)"
npm test -- --runInBand

echo "==> Verifying npm test (EXTRA_SEED_VARIANT=1)"
EXTRA_SEED_VARIANT=1 npm test -- --runInBand

echo "==> Done"
