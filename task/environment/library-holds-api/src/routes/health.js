async function registerHealthRoute(fastify) {
  fastify.get("/health", async (_request, reply) => reply.code(200).send({ ok: true }));
}

module.exports = { registerHealthRoute };
