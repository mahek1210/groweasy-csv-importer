const config = require('../config');

/**
 * The AI is instructed to follow the schema strictly, but LLM output can
 * still drift (wrong enum casing, stray newlines, missing keys, non-string
 * types). This sanitizer is a deterministic safety net so the API contract
 * is guaranteed regardless of model behaviour.
 */
function sanitizeRecord(raw) {
  const record = {};

  for (const field of config.crmFields) {
    const value = raw && raw[field] !== undefined && raw[field] !== null ? String(raw[field]) : '';
    // Guard against raw newlines breaking CSV re-export downstream.
    record[field] = value.replace(/\r\n|\r|\n/g, '\\n').trim();
  }

  if (record.crm_status && !config.allowedCrmStatus.includes(record.crm_status)) {
    record.crm_status = '';
  }

  if (record.data_source && !config.allowedDataSource.includes(record.data_source)) {
    record.data_source = '';
  }

  if (record.created_at) {
    const parsed = new Date(record.created_at);
    if (Number.isNaN(parsed.getTime())) {
      record.created_at = '';
    }
  }

  return record;
}

module.exports = { sanitizeRecord };
