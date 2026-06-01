const { withIsolatedDb } = require("../fixtures");
const { oneRow } = require("../helpers/db");

describe("GET /books search", () => {
  test("returns matching books and stable ordering", async () => {
    await withIsolatedDb("books.search", async ({ app, db }) => {
      const catalogSize = process.env.EXTRA_SEED_VARIANT === "1" ? 7 : 5;
      expect(oneRow(db, "SELECT COUNT(*) AS c FROM books").c).toBe(catalogSize);
      expect(oneRow(db, "SELECT COUNT(*) AS c FROM books WHERE title = 'Building Microservices'").c).toBe(1);
      expect(oneRow(db, "SELECT COUNT(*) AS c FROM books WHERE author LIKE '%Fowler%'").c).toBeGreaterThan(0);

      const response = await app.inject({ method: "GET", url: "/books?search=fowler" });
      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(Array.isArray(body.items)).toBe(true);
      expect(body.items.length).toBeGreaterThan(0);

      const ids = body.items.map((row) => row.id);
      expect(ids).toEqual([...ids].sort((a, b) => a - b));

      const fixtureHit = await app.inject({ method: "GET", url: "/books?search=microservices" });
      const fixtureBody = JSON.parse(fixtureHit.payload);
      expect(fixtureBody.items.length).toBe(1);
      expect(fixtureBody.items[0].title).toBe("Building Microservices");
    });
  });
});
