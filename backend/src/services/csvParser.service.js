const Papa = require('papaparse');

/**
 * Parses raw CSV text into an array of row objects, preserving whatever
 * headers the source file happens to use. We deliberately do NOT assume any
 * fixed column names here — that mapping problem is solved later by the AI
 * extraction layer, not by this parser.
 *
 * @param {string} csvText - raw CSV file contents
 * @returns {{ rows: object[], headers: string[], errors: object[] }}
 */
function parseCsv(csvText) {
  const result = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
    transformHeader: (h) => h.trim(),
  });

  const rows = (result.data || []).filter((row) =>
    Object.values(row).some((val) => val !== null && val !== undefined && String(val).trim() !== '')
  );

  return {
    rows,
    headers: result.meta && result.meta.fields ? result.meta.fields : [],
    errors: result.errors || [],
  };
}

module.exports = { parseCsv };
