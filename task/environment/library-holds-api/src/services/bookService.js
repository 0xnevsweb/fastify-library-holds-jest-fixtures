const { searchBooks } = require("../db/queries/books");

function createBookService(db) {
  return {
    search(search) {
      return searchBooks(db, search || "");
    },
  };
}

module.exports = { createBookService };
