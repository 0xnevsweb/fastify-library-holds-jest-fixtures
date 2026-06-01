const Database = require("better-sqlite3");
const { dbFile } = require("../config");

function createDb(file = dbFile) {
  return new Database(file);
}

module.exports = { createDb };
