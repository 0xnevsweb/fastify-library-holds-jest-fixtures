async function registerBookRoutes(fastify) {
  fastify.get("/books", async (request, reply) => {
    const query = request.query || {};
    const items = fastify.bookService.search(query.search || "");
    return reply.code(200).send({ items });
  });
}

module.exports = { registerBookRoutes };
