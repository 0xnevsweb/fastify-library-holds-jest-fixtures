function countActiveHoldsForPatron(db, patronId) {
  return db
    .prepare("SELECT COUNT(*) AS count FROM holds WHERE patron_id = ? AND status = 'active'")
    .get(patronId).count;
}

function insertHold(db, bookId, patronId, createdAt) {
  const result = db
    .prepare(
      "INSERT INTO holds (book_id, patron_id, status, created_at) VALUES (?, ?, 'active', ?)",
    )
    .run(bookId, patronId, createdAt);
  return Number(result.lastInsertRowid);
}

function getHold(db, holdId) {
  return db
    .prepare("SELECT id, book_id AS bookId, patron_id AS patronId, status FROM holds WHERE id = ?")
    .get(holdId);
}

function deleteHold(db, holdId) {
  return db.prepare("DELETE FROM holds WHERE id = ?").run(holdId).changes;
}

function listHoldsByPatron(db, patronId) {
  return db
    .prepare(
      `SELECT id, book_id AS bookId, patron_id AS patronId, status, created_at AS createdAt
       FROM holds
       WHERE patron_id = ?
       ORDER BY id ASC`,
    )
    .all(patronId);
}

module.exports = {
  countActiveHoldsForPatron,
  insertHold,
  getHold,
  deleteHold,
  listHoldsByPatron,
};
