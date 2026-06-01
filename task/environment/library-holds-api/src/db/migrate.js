const fs = require("node:fs");
const path = require("node:path");
const { createDb } = require("./connection");

function migrationSql() {
  return fs.readFileSync(
    path.join(__dirname, "..", "..", "migrations", "001_init.sql"),
    "utf8",
  );
}

function runMigrations(db) {
  db.exec(migrationSql());
}

if (require.main === module) {
  const db = createDb();
  runMigrations(db);
  db.close();
}

module.exports = { runMigrations, migrationSql };
