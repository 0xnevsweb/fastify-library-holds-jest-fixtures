function bookExists(db, bookId) {
  return !!db.prepare("SELECT id FROM books WHERE id = ?").get(bookId);
}

module.exports = { bookExists };
