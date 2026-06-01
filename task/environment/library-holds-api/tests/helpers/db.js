function allRows(db, sql, params = []) {
  return db.prepare(sql).all(...params);
}

function oneRow(db, sql, params = []) {
  return db.prepare(sql).get(...params);
}

module.exports = { allRows, oneRow };
