const Fastify = require("fastify");
const { createDb } = require("./db/connection");
const { runMigrations } = require("./db/migrate");
const { seedBooks } = require("./db/seed");
const { createBookService } = require("./services/bookService");
const { createHoldService } = require("./services/holdService");
const { registerBookRoutes } = require("./routes/books");
const { registerHoldRoutes } = require("./routes/holds");
const { registerHealthRoute } = require("./routes/health");

function createApp({ dbFile } = {}) {
  const fastify = Fastify({ logger: false });
  const db = createDb(dbFile);
  runMigrations(db);
  const count = db.prepare("SELECT COUNT(*) AS count FROM books").get().count;
  if (count === 0) {
    seedBooks(db);
  }

  fastify.decorate("db", db);
  fastify.decorate("bookService", createBookService(db));
  fastify.decorate("holdService", createHoldService(db));

  fastify.register(registerHealthRoute);
  fastify.register(registerBookRoutes);
  fastify.register(registerHoldRoutes);

  fastify.addHook("onClose", (instance, done) => {
    instance.db.close();
    done();
  });

  return fastify;
}

module.exports = { createApp };
