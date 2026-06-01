function searchBooks(db, search) {
  const q = `%${search.toLowerCase()}%`;
  return db
    .prepare(
      `SELECT id, title, author
       FROM books
       WHERE lower(title) LIKE ? OR lower(author) LIKE ?
       ORDER BY id ASC`,
    )
    .all(q, q);
}

module.exports = { searchBooks };
