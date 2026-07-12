const mockComplete = jest.fn();
jest.mock('../providers', () => ({
  complete: (...args) => mockComplete(...args),
}));

const { extractCrmRecords } = require('../services/aiExtraction.service');

describe('aiExtraction.service.extractCrmRecords', () => {
  afterEach(() => jest.clearAllMocks());

  test('merges records and skipped rows from a successful AI batch', async () => {
    mockComplete.mockResolvedValue(
      JSON.stringify({
        records: [
          { row_index: 0, name: 'John Doe', email: 'john@example.com', crm_status: 'SALE_DONE' },
        ],
        skipped: [{ row_index: 1, reason: 'No email or mobile number found' }],
      })
    );

    const result = await extractCrmRecords([
      { name: 'John Doe', email: 'john@example.com' },
      { name: 'No Contact Info' },
    ]);

    expect(result.totalImported).toBe(1);
    expect(result.totalSkipped).toBe(1);
    expect(result.records[0].name).toBe('John Doe');
  });

  test('strips markdown code fences if the model adds them despite instructions', async () => {
    mockComplete.mockResolvedValue(
      '```json\n' +
        JSON.stringify({
          records: [{ row_index: 0, name: 'Jane', email: 'jane@example.com' }],
          skipped: [],
        }) +
        '\n```'
    );

    const result = await extractCrmRecords([{ name: 'Jane' }]);
    expect(result.totalImported).toBe(1);
    expect(result.records[0].name).toBe('Jane');
  });

  test('retries on failure and eventually reports the batch as skipped rather than throwing', async () => {
    mockComplete.mockRejectedValue(new Error('provider timeout'));

    const result = await extractCrmRecords([{ name: 'Persisted Failure' }]);

    expect(result.totalImported).toBe(0);
    expect(result.totalSkipped).toBe(1);
    expect(result.skipped[0].reason).toMatch(/AI processing failed/);
    // default AI_MAX_RETRIES is 2
    expect(mockComplete).toHaveBeenCalledTimes(2);
  }, 15000);

  test('treats a response that silently drops rows as a failure instead of losing them', async () => {
    mockComplete.mockResolvedValue(
      // 3 rows sent in, but the model only accounts for 1 (no error, no skip entry for the rest)
      JSON.stringify({
        records: [{ row_index: 0, name: 'Only One', email: 'one@example.com' }],
        skipped: [],
      })
    );

    const result = await extractCrmRecords([
      { name: 'Row A' },
      { name: 'Row B' },
      { name: 'Row C' },
    ]);

    expect(result.totalImported).toBe(0);
    expect(result.totalSkipped).toBe(3);
    expect(result.skipped.every((s) => /AI processing failed/.test(s.reason))).toBe(true);
    // default AI_MAX_RETRIES is 2 — retried, still incomplete, whole batch reported skipped
    expect(mockComplete).toHaveBeenCalledTimes(2);
  });

  test('never imports a lead with neither an email nor a mobile, even if the model returns one', async () => {
    // Observed live: the model returned a contactless row as an imported record.
    mockComplete.mockResolvedValue(
      JSON.stringify({
        records: [
          { row_index: 0, name: 'Has Phone', mobile_without_country_code: '9876543210' },
          { row_index: 1, name: 'No Contact Person' },
        ],
        skipped: [],
      })
    );

    const result = await extractCrmRecords([{ name: 'Has Phone' }, { name: 'No Contact Person' }]);

    expect(result.totalImported).toBe(1);
    expect(result.records[0].name).toBe('Has Phone');
    expect(result.totalSkipped).toBe(1);
    expect(result.skipped[0]).toEqual({
      row_index: 1,
      reason: 'No usable email or mobile number',
    });
  });

  test('a row claimed in BOTH records and skipped is counted exactly once', async () => {
    // Observed live: 5 rows in → model reported 5 imported + 2 skipped (= 7).
    mockComplete.mockResolvedValue(
      JSON.stringify({
        records: [
          { row_index: 0, name: 'Rajesh', mobile_without_country_code: '9876543212' },
          { row_index: 1, name: 'Priya', email: 'priya@example.com' },
        ],
        skipped: [
          { row_index: 0, reason: 'No email address' }, // contradicts the record above
          { row_index: 1, reason: 'No email address' }, // also contradicts
        ],
      })
    );

    const result = await extractCrmRecords([{ name: 'Rajesh' }, { name: 'Priya' }]);

    // The record wins when the row genuinely has contact details.
    expect(result.totalImported).toBe(2);
    expect(result.totalSkipped).toBe(0);
    expect(result.totalImported + result.totalSkipped).toBe(2);
  });

  test('recovers from one bad batch while succeeding on others (partial failure isolation)', async () => {
    let call = 0;
    mockComplete.mockImplementation(() => {
      call += 1;
      if (call <= 3) return Promise.reject(new Error('batch 1 down'));
      return Promise.resolve(
        JSON.stringify({
          records: [{ row_index: 0, name: 'Batch Two OK', email: 'two@example.com' }],
          skipped: [],
        })
      );
    });

    const failing = await extractCrmRecords([{ name: 'Row A' }]);
    expect(failing.totalSkipped).toBe(1);

    const succeeding = await extractCrmRecords([{ name: 'Row B' }]);
    expect(succeeding.totalImported).toBe(1);
  }, 15000);
});
