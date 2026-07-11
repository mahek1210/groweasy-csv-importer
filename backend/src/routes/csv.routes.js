const express = require('express');
const upload = require('../middleware/upload');
const { processCsv } = require('../controllers/csv.controller');

const router = express.Router();

router.post('/process', upload.single('file'), processCsv);

module.exports = router;
