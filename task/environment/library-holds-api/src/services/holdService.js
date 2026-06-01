const { holdLimit } = require("../config");
const { nowIso } = require("../utils/time");
const { bookExists } = require("../db/queries/meta");
const {
  countActiveHoldsForPatron,
  insertHold,
  getHold,
  deleteHold,
  listHoldsByPatron,
} = require("../db/queries/holds");

function createHoldService(db) {
  return {
    listByPatron(patronId) {
      return listHoldsByPatron(db, patronId);
    },
    placeHold(bookId, patronId) {
      if (!bookExists(db, bookId)) {
        return { error: "book_not_found", statusCode: 404 };
      }
      const activeCount = countActiveHoldsForPatron(db, patronId);
      if (activeCount >= holdLimit) {
        return { error: "hold_limit_exceeded", statusCode: 409 };
      }
      const id = insertHold(db, bookId, patronId, nowIso());
      return { hold: getHold(db, id), statusCode: 201 };
    },
    cancelHold(holdId) {
      const deleted = deleteHold(db, holdId);
      if (!deleted) {
        return { error: "hold_not_found", statusCode: 404 };
      }
      return { statusCode: 204 };
    },
  };
}

module.exports = { createHoldService };
