const config = require('../config');
const { complete } = require('../providers');
const { buildSystemPrompt, buildUserPrompt } = require('./promptBuilder');
const { sanitizeRecord } = require('./recordValidator');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Strips markdown code fences some models add despite instructions not to. */
function stripFences(text) {
  return text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/, '')
    .replace(/```\s*$/, '');
}

function chunk(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * Backoff before the next retry. HTTP 429s get a much longer wait than other
 * errors (network blips, parse failures) since retrying a rate limit quickly
 * just burns the retry budget without the limit having lifted. A provider's
 * Retry-After header, when present, is authoritative and wins over the
 * computed default.
 */
function backoffMs(attempt, err) {
  if (err && err.status === 429) {
    if (typeof err.retryAfterMs === 'number') return err.retryAfterMs;
    return 2 ** attempt * 2000; // 4s, 8s, 16s...
  }
  return 2 ** attempt * 300; // 600ms, 1200ms, 2400ms...
}

/**
 * Calls the configured AI provider for a single batch, with retry + backoff.
 * Returns { records, skipped } already parsed from the model's JSON response.
 */
async function extractBatchWithRetry(batch, batchNumber) {
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(batch);

  let lastError;
  for (let attempt = 1; attempt <= config.aiMaxRetries; attempt += 1) {
    try {
      const rawText = await complete(systemPrompt, userPrompt);
      const parsed = JSON.parse(stripFences(rawText));

      if (!parsed || !Array.isArray(parsed.records)) {
        throw new Error('AI response missing a valid "records" array');
      }

      const skipped = Array.isArray(parsed.skipped) ? parsed.skipped : [];
      const accountedFor = parsed.records.length + skipped.length;
      if (accountedFor < batch.length) {
        // The model silently dropped rows instead of mapping or skipping
        // them (seen in practice with smaller/overloaded free models). Treat
        // this like any other failure so it retries/eventually reports the
        // batch as skipped, rather than losing rows with no trace.
        throw new Error(
          `AI response only accounted for ${accountedFor}/${batch.length} rows (some were silently dropped)`
        );
      }

      return { records: parsed.records, skipped };
    } catch (err) {
      lastError = err;
      const isLastAttempt = attempt === config.aiMaxRetries;
      const rateLimited = err && err.status === 429;
      // eslint-disable-next-line no-console
      console.warn(
        `[aiExtraction] batch ${batchNumber} attempt ${attempt}/${config.aiMaxRetries} failed` +
          `${rateLimited ? ' (rate limited)' : ''}: ${err.message}`
      );
      if (!isLastAttempt) {
        await sleep(backoffMs(attempt, err));
      }
    }
  }

  throw new Error(
    `Batch ${batchNumber} failed after ${config.aiMaxRetries} attempts: ${lastError.message}`
  );
}

/**
 * Splits all rows into AI-sized batches, processes them (in parallel, capped),
 * and merges results. A single failed batch does not fail the whole import —
 * its rows are reported back as skipped with the error reason, so the user
 * still gets partial results instead of a total failure.
 *
 * @param {object[]} rows - parsed CSV rows (plain objects, header: value)
 * @returns {{ records: object[], skipped: object[], totalImported: number, totalSkipped: number }}
 */
async function extractCrmRecords(rows) {
  const indexedRows = rows.map((data, index) => ({ index, data }));
  const batches = chunk(indexedRows, config.aiBatchSize);

  const allRecords = [];
  const allSkipped = [];

  // Process batches with limited concurrency, pausing between groups, to
  // avoid provider rate limits (large CSVs can produce dozens of batches —
  // firing them all as fast as possible reliably trips free-tier limits).
  const CONCURRENCY = config.aiConcurrency;
  for (let i = 0; i < batches.length; i += CONCURRENCY) {
    const slice = batches.slice(i, i + CONCURRENCY);
    const results = await Promise.allSettled(
      slice.map((batch, idx) => extractBatchWithRetry(batch, i + idx + 1))
    );

    results.forEach((result, idx) => {
      const batch = slice[idx];
      if (result.status === 'fulfilled') {
        result.value.records.forEach((rec) => allRecords.push(sanitizeRecord(rec)));
        result.value.skipped.forEach((s) => allSkipped.push(s));
      } else {
        // Whole batch failed even after retries — report every row in it as skipped.
        batch.forEach(({ index }) =>
          allSkipped.push({ row_index: index, reason: `AI processing failed: ${result.reason.message}` })
        );
      }
    });

    const isLastGroup = i + CONCURRENCY >= batches.length;
    if (!isLastGroup && config.aiBatchDelayMs > 0) {
      await sleep(config.aiBatchDelayMs);
    }
  }

  return {
    records: allRecords,
    skipped: allSkipped,
    totalImported: allRecords.length,
    totalSkipped: allSkipped.length,
  };
}

module.exports = { extractCrmRecords };
