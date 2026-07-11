const app = require('./app');
const config = require('./config');

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`GrowEasy CSV Importer backend listening on port ${config.port}`);
  // eslint-disable-next-line no-console
  console.log(`AI provider: groq (${config.groq.model})`);
});
