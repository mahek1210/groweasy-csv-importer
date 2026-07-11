const express = require('express');
const cors = require('cors');
const config = require('./config');
const csvRoutes = require('./routes/csv.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: config.frontendOrigin }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', aiProvider: 'groq' });
});

app.use('/api/csv', csvRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorHandler);

module.exports = app;
