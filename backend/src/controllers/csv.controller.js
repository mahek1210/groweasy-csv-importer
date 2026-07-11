const { parseCsv } = require('../services/csvParser.service');
const { extractCrmRecords } = require('../services/aiExtraction.service');

/**
 * POST /api/csv/process
 * Accepts a multipart "file" field containing the CSV. Parses it, sends the
 * rows to the AI extraction pipeline in batches, and returns the structured
 * CRM result. This is only ever called after the user has previewed the CSV
 * client-side and clicked "Confirm" — no AI cost is spent before that.
 */
async function processCsv(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded. Attach it as "file".' });
    }

    const csvText = req.file.buffer.toString('utf-8');
    const { rows, headers, errors } = parseCsv(csvText);

    if (rows.length === 0) {
      return res.status(400).json({ error: 'CSV file has no data rows.' });
    }

    const startedAt = Date.now();
    const result = await extractCrmRecords(rows);
    const processingTimeMs = Date.now() - startedAt;

    return res.status(200).json({
      sourceHeaders: headers,
      totalRowsInFile: rows.length,
      totalImported: result.totalImported,
      totalSkipped: result.totalSkipped,
      records: result.records,
      skipped: result.skipped,
      parseWarnings: errors,
      processingTimeMs,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { processCsv };
