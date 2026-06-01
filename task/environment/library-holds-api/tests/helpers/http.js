async function json(app, method, url, body) {
  const response = await app.inject({
    method,
    url,
    payload: body,
    headers: { "content-type": "application/json" },
  });
  const payload = response.payload ? JSON.parse(response.payload) : null;
  return { statusCode: response.statusCode, body: payload, raw: response };
}

module.exports = { json };
