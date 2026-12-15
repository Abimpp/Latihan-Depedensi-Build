const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;
const APP_NAME = process.env.APP_NAME || 'latihan-dependensi-build';

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    app: APP_NAME,
    nodeVersion: process.version,
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({ healthy: true });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`${APP_NAME} running on port ${PORT}`);
  });
}

module.exports = app;
