const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const Database = require("better-sqlite3");
const { createApp } = require("../../src/app");
const { runMigrations } = require("../../src/db/migrate");

// PR #412: exec suite sql before createApp so duplicate seed titles never happen.
const FIXTURE_MAP = {
  "books.search": ["fixture_books.sql"],
  "holds.lifecycle": ["fixture_books.sql", "fixture_holds.sql"],
  "holds.limit": ["fixture_books.sql", "fixture_holds.sql"],
};

function execSqlFile(db, filePath) {
  const sql = fs.readFileSync(filePath, "utf8");
  db.exec(sql);
}

function fixtureSqlPath(name) {
  return path.join(__dirname, "..", "sql", name);
}

async function withIsolatedDb(name, fn) {
  const priorDbFile = process.env.DB_FILE;
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), `library-holds-${name}-`));
  const dbPath = path.join(tmpRoot, "test.db");
  process.env.DB_FILE = dbPath;

  const bootstrap = new Database(dbPath);
  runMigrations(bootstrap);
  for (const file of FIXTURE_MAP[name] || []) {
    execSqlFile(bootstrap, fixtureSqlPath(file));
  }
  bootstrap.close();

  const app = createApp({ dbFile: dbPath });
  await app.ready();

  try {
    await fn({ app, db: app.db, dbPath });
  } finally {
    await app.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
    if (priorDbFile === undefined) delete process.env.DB_FILE;
    else process.env.DB_FILE = priorDbFile;
  }
}

module.exports = { withIsolatedDb, execSqlFile, fixtureSqlPath, createApp, Database, FIXTURE_MAP };
