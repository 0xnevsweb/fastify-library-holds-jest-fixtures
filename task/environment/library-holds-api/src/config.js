const path = require("node:path");

const dbFile = process.env.DB_FILE || path.join(__dirname, "..", "data", "library.db");
const holdLimit = Number(process.env.HOLD_LIMIT || 2);

module.exports = { dbFile, holdLimit };
