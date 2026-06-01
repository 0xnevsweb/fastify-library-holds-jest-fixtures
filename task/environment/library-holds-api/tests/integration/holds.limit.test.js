const { withIsolatedDb } = require("../fixtures");
const { allRows, oneRow } = require("../helpers/db");

describe("hold limit regression", () => {
  test("enforces max active holds per patron", async () => {
    await withIsolatedDb("holds.limit", async ({ app, db }) => {
      const patronId = "patron-limit";
      expect(
        oneRow(
          db,
          "SELECT COUNT(*) AS c FROM holds WHERE patron_id = ? AND status = 'active'",
          [patronId],
        ).c,
      ).toBe(1);

      const books = allRows(
        db,
        `SELECT id FROM books
         WHERE id NOT IN (
           SELECT book_id FROM holds WHERE patron_id = ? AND status = 'active'
         )
         ORDER BY id ASC LIMIT 2`,
        [patronId],
      );
      expect(books.length).toBe(2);

      const first = await app.inject({
        method: "POST",
        url: "/holds",
        payload: { bookId: books[0].id, patronId },
      });
      const second = await app.inject({
        method: "POST",
        url: "/holds",
        payload: { bookId: books[1].id, patronId },
      });

      expect(first.statusCode).toBe(201);
      expect(second.statusCode).toBe(409);
      expect(JSON.parse(second.payload).error).toBe("hold_limit_exceeded");

      expect(
        oneRow(
          db,
          "SELECT COUNT(*) AS c FROM holds WHERE patron_id = ? AND status = 'active'",
          [patronId],
        ).c,
      ).toBe(2);
    });
  });
});
