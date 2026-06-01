const { withIsolatedDb } = require("../fixtures");
const { oneRow } = require("../helpers/db");

describe("POST /holds and DELETE /holds/:id lifecycle", () => {
  test("places and cancels a hold with DB side effects", async () => {
    await withIsolatedDb("holds.lifecycle", async ({ app, db }) => {
      const book = oneRow(
        db,
        "SELECT id FROM books WHERE title != 'Building Microservices' ORDER BY id ASC LIMIT 1",
      );
      expect(book).toBeTruthy();

      const create = await app.inject({
        method: "POST",
        url: "/holds",
        payload: { bookId: book.id, patronId: "patron-qa" },
      });
      expect(create.statusCode).toBe(201);

      const hold = JSON.parse(create.payload);

      const list = await app.inject({ method: "GET", url: "/holds?patronId=patron-qa" });
      expect(list.statusCode).toBe(200);
      expect(JSON.parse(list.payload).items.some((item) => item.id === hold.id)).toBe(true);

      const remove = await app.inject({ method: "DELETE", url: `/holds/${hold.id}` });
      expect(remove.statusCode).toBe(204);
      expect(remove.payload).toBe("");

      expect(oneRow(db, "SELECT COUNT(*) AS c FROM holds WHERE id = ?", [hold.id]).c).toBe(0);
    });
  });
});
