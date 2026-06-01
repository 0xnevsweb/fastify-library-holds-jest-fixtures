#!/bin/bash
set -euo pipefail

cd /app/library-holds-api

cat <<'EOF' > tests/fixtures/index.js
const path = require("node:path");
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

const FIXTURE_MAP = {
  "books.search": ["fixture_books.sql"],
  "holds.lifecycle": ["fixture_books.sql", "fixture_holds.sql"],
  "holds.limit": ["fixture_books.sql", "fixture_holds.sql"],
};

async function withIsolatedDb(name, fn) {
  const originalDbFile = process.env.DB_FILE;
  const unique = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const dbPath = path.join(os.tmpdir(), `library-holds-${name}-${unique}.db`);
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
EOF

cat <<'EOF' > tests/integration/books.search.test.js
const { withIsolatedDb } = require("../fixtures");
const { oneRow } = require("../helpers/db");

describe("GET /books search", () => {
  test("returns matching books and stable ordering", async () => {
    await withIsolatedDb("books.search", async ({ app, db }) => {
      const catalogSize = process.env.EXTRA_SEED_VARIANT === "1" ? 7 : 5;
      expect(oneRow(db, "SELECT COUNT(*) AS c FROM books").c).toBe(catalogSize);
      expect(oneRow(db, "SELECT COUNT(*) AS c FROM books WHERE title = 'Building Microservices'").c).toBe(1);
      expect(oneRow(db, "SELECT COUNT(*) AS c FROM books WHERE author LIKE '%Fowler%'").c).toBeGreaterThan(0);

      const response = await app.inject({ method: "GET", url: "/books?search=fowler" });
      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(Array.isArray(body.items)).toBe(true);
      expect(body.items.length).toBeGreaterThan(0);

      const ids = body.items.map((row) => row.id);
      expect(ids).toEqual([...ids].sort((a, b) => a - b));

      const fixtureHit = await app.inject({ method: "GET", url: "/books?search=microservices" });
      const fixtureBody = JSON.parse(fixtureHit.payload);
      expect(fixtureBody.items.length).toBe(1);
      expect(fixtureBody.items[0].title).toBe("Building Microservices");
    });
  });
});
EOF

cat <<'EOF' > tests/integration/holds.lifecycle.test.js
const { withIsolatedDb } = require("../fixtures");
const { oneRow } = require("../helpers/db");

describe("POST /holds and DELETE /holds/:id lifecycle", () => {
  test("places and cancels a hold with DB side effects", async () => {
    await withIsolatedDb("holds.lifecycle", async ({ app, db }) => {
      const book = oneRow(
        db,
        "SELECT id FROM books WHERE title != 'Building Microservices' ORDER BY id ASC LIMIT 1",
      );
      expect(book).toBeTruthy();

      const create = await app.inject({
        method: "POST",
        url: "/holds",
        payload: { bookId: book.id, patronId: "patron-qa" },
      });
      expect(create.statusCode).toBe(201);
      const hold = JSON.parse(create.payload);

      const list = await app.inject({ method: "GET", url: "/holds?patronId=patron-qa" });
      expect(list.statusCode).toBe(200);
      expect(JSON.parse(list.payload).items.some((item) => item.id === hold.id)).toBe(true);

      const remove = await app.inject({ method: "DELETE", url: `/holds/${hold.id}` });
      expect(remove.statusCode).toBe(204);
      expect(remove.payload).toBe("");

      expect(oneRow(db, "SELECT COUNT(*) AS c FROM holds WHERE id = ?", [hold.id]).c).toBe(0);
    });
  });
});
EOF

cat <<'EOF' > tests/integration/holds.limit.test.js
const { withIsolatedDb } = require("../fixtures");
const { allRows, oneRow } = require("../helpers/db");

describe("hold limit regression", () => {
  test("enforces max active holds per patron", async () => {
    await withIsolatedDb("holds.limit", async ({ app, db }) => {
      const patronId = "patron-limit";
      expect(
        oneRow(
          db,
          "SELECT COUNT(*) AS c FROM holds WHERE patron_id = ? AND status = 'active'",
          [patronId],
        ).c,
      ).toBe(1);

      const books = allRows(
        db,
        `SELECT id FROM books
         WHERE id NOT IN (
           SELECT book_id FROM holds WHERE patron_id = ? AND status = 'active'
         )
         ORDER BY id ASC LIMIT 2`,
        [patronId],
      );
      expect(books.length).toBe(2);

      const first = await app.inject({
        method: "POST",
        url: "/holds",
        payload: { bookId: books[0].id, patronId },
      });
      const second = await app.inject({
        method: "POST",
        url: "/holds",
        payload: { bookId: books[1].id, patronId },
      });

      expect(first.statusCode).toBe(201);
      expect(second.statusCode).toBe(409);
      expect(JSON.parse(second.payload).error).toBe("hold_limit_exceeded");

      expect(
        oneRow(
          db,
          "SELECT COUNT(*) AS c FROM holds WHERE patron_id = ? AND status = 'active'",
          [patronId],
        ).c,
      ).toBe(2);
    });
  });
});
EOF
