async function registerHoldRoutes(fastify) {
  fastify.get("/holds", async (request, reply) => {
    const patronId = request.query?.patronId;
    if (!patronId) {
      return reply.code(400).send({ error: "patron_id_required" });
    }
    const items = fastify.holdService.listByPatron(patronId);
    return reply.code(200).send({ items });
  });

  fastify.post("/holds", async (request, reply) => {
    const body = request.body || {};
    if (!body.bookId || !body.patronId) {
      return reply.code(400).send({ error: "book_id_and_patron_id_required" });
    }
    const result = fastify.holdService.placeHold(Number(body.bookId), String(body.patronId));
    if (result.error) {
      return reply.code(result.statusCode).send({ error: result.error });
    }
    return reply.code(201).send(result.hold);
  });

  fastify.delete("/holds/:id", async (request, reply) => {
    const result = fastify.holdService.cancelHold(Number(request.params.id));
    if (result.error) {
      return reply.code(result.statusCode).send({ error: result.error });
    }
    return reply.code(204).send();
  });
}

module.exports = { registerHoldRoutes };
