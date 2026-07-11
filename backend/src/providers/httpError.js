/** Reads Retry-After as either delta-seconds or an HTTP-date, per the spec. */
function parseRetryAfterMs(res) {
  const header = res.headers.get('retry-after');
  if (!header) return undefined;
  const seconds = Number(header);
  if (!Number.isNaN(seconds)) return seconds * 1000;
  const dateMs = Date.parse(header);
  return Number.isNaN(dateMs) ? undefined : Math.max(0, dateMs - Date.now());
}

/**
 * Builds an Error carrying `.status` (and `.retryAfterMs` when known) so
 * aiExtraction.service's retry logic can give 429s a much longer backoff
 * than ordinary failures, regardless of which provider raised it.
 */
function buildHttpError(message, res, retryAfterMs) {
  const err = new Error(message);
  err.status = res.status;
  const fromHeader = retryAfterMs !== undefined ? retryAfterMs : parseRetryAfterMs(res);
  if (fromHeader !== undefined) err.retryAfterMs = fromHeader;
  return err;
}

module.exports = { parseRetryAfterMs, buildHttpError };
