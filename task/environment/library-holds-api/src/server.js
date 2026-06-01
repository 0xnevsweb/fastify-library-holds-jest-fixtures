const { createApp } = require("./app");

const app = createApp();
const port = Number(process.env.PORT || 3000);

app.listen({ port, host: "0.0.0.0" }).catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exit(1);
});
