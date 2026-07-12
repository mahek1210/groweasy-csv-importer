const realConfig = require('../config');

function mockConfig(overrides) {
  jest.doMock('../config', () => ({ ...realConfig, ...overrides }));
}

/**
 * Responds with one importable record per row it was actually sent, echoing
 * each row's original index back — matching the contract the real prompt asks
 * for, so reconciliation in the service sees a complete response.
 */
function echoingProvider() {
  return jest.fn((systemPrompt, userPrompt) => {
    const indexes = [...userPrompt.matchAll(/"row_index":\s*(\d+)/g)].map((m) => Number(m[1]));
    return Promise.resolve(
      JSON.stringify({
        records: indexes.map((i) => ({
          row_index: i,
          name: `Row ${i}`,
          email: `row${i}@example.com`,
        })),
        skipped: [],
      })
    );
  });
}

describe('aiExtraction.service rate-limit and pacing behavior', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  test('pauses between concurrency groups but not after the last group', async () => {
    mockConfig({ aiBatchSize: 1, aiConcurrency: 2, aiBatchDelayMs: 40, aiMaxRetries: 2 });
    jest.doMock('../providers', () => ({ complete: echoingProvider() }));

    const { extractCrmRecords } = require('../services/aiExtraction.service');

    // 5 rows @ batchSize=1 => 5 batches; concurrency=2 => groups of [2,2,1]
    // => 2 inter-group pauses of ~40ms each, none after the final group.
    const start = Date.now();
    const result = await extractCrmRecords([{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }, { n: 5 }]);
    const elapsed = Date.now() - start;

    expect(result.totalImported).toBe(5);
    expect(elapsed).toBeGreaterThanOrEqual(70);
  }, 10000);

  test('skips pacing entirely when everything fits in a single group', async () => {
    mockConfig({ aiBatchSize: 10, aiConcurrency: 3, aiBatchDelayMs: 5000, aiMaxRetries: 2 });
    jest.doMock('../providers', () => ({ complete: echoingProvider() }));

    const { extractCrmRecords } = require('../services/aiExtraction.service');

    const start = Date.now();
    const result = await extractCrmRecords([{ n: 1 }, { n: 2 }]);
    const elapsed = Date.now() - start;

    expect(result.totalImported).toBe(2);
    expect(elapsed).toBeLessThan(1000); // would be >=5000ms if it paced needlessly
  });

  test('uses a longer, Retry-After-aware backoff for HTTP 429s than for generic errors', async () => {
    mockConfig({ aiBatchSize: 10, aiConcurrency: 3, aiBatchDelayMs: 5000, aiMaxRetries: 2 });

    let attempt = 0;
    const completeMock = jest.fn().mockImplementation(() => {
      attempt += 1;
      if (attempt === 1) {
        const err = new Error('Groq API error (429): rate limited');
        err.status = 429;
        err.retryAfterMs = 60;
        return Promise.reject(err);
      }
      return Promise.resolve(
        JSON.stringify({
          records: [{ row_index: 0, name: 'Recovered', email: 'r@example.com' }],
          skipped: [],
        })
      );
    });
    jest.doMock('../providers', () => ({ complete: completeMock }));

    const { extractCrmRecords } = require('../services/aiExtraction.service');

    const start = Date.now();
    const result = await extractCrmRecords([{ n: 1 }]);
    const elapsed = Date.now() - start;

    expect(result.totalImported).toBe(1);
    expect(completeMock).toHaveBeenCalledTimes(2);
    expect(elapsed).toBeGreaterThanOrEqual(55); // honored err.retryAfterMs (60ms), not the ~600ms default
    expect(elapsed).toBeLessThan(500);
  });

  test('a generic (non-429) error uses the short default backoff, not the 429 backoff', async () => {
    mockConfig({ aiBatchSize: 10, aiConcurrency: 3, aiBatchDelayMs: 5000, aiMaxRetries: 2 });

    let attempt = 0;
    const completeMock = jest.fn().mockImplementation(() => {
      attempt += 1;
      if (attempt === 1) return Promise.reject(new Error('transient network error'));
      return Promise.resolve(
        JSON.stringify({
          records: [{ row_index: 0, name: 'Recovered', email: 'r@example.com' }],
          skipped: [],
        })
      );
    });
    jest.doMock('../providers', () => ({ complete: completeMock }));

    const { extractCrmRecords } = require('../services/aiExtraction.service');

    const start = Date.now();
    const result = await extractCrmRecords([{ n: 1 }]);
    const elapsed = Date.now() - start;

    expect(result.totalImported).toBe(1);
    expect(elapsed).toBeLessThan(2000); // default 429 backoff alone (2^1*2000=4000ms) would blow this
  });
});
