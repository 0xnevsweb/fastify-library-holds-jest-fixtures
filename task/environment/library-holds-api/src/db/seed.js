const fs = require("node:fs");
const path = require("node:path");

function seedBooks(db) {
  const defaultSql = fs.readFileSync(
    path.join(__dirname, "..", "..", "seeds", "default_books.sql"),
    "utf8",
  );
  db.exec(defaultSql);
  if (process.env.EXTRA_SEED_VARIANT === "1") {
    const variantSql = fs.readFileSync(
      path.join(__dirname, "..", "..", "seeds", "variant_books.sql"),
      "utf8",
    );
    db.exec(variantSql);
  }
}

module.exports = { seedBooks };
