#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");

const { migrationSql } = require("../src/db/migrate");

const dbPath = process.env.DB_FILE || path.join(__dirname, "..", "data", "library.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
}

const db = new Database(dbPath);
db.exec(migrationSql());
const defaultSeed = fs.readFileSync(
  path.join(__dirname, "..", "seeds", "default_books.sql"),
  "utf8",
);
db.exec(defaultSeed);
if (process.env.EXTRA_SEED_VARIANT === "1") {
  const variantSeed = fs.readFileSync(
    path.join(__dirname, "..", "seeds", "variant_books.sql"),
    "utf8",
  );
  db.exec(variantSeed);
}
db.close();
process.stdout.write(`reset ${dbPath}\n`);
