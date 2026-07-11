describe('config batching defaults (tuned for Groq free tier)', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    // Isolate from the real backend/.env file entirely — otherwise dotenv
    // would just re-read whatever values happen to be on disk right now.
    jest.doMock('dotenv', () => ({ config: () => {} }));
    process.env = { ...ORIGINAL_ENV };
    delete process.env.AI_BATCH_SIZE;
    delete process.env.AI_CONCURRENCY;
    delete process.env.AI_BATCH_DELAY_MS;
    delete process.env.GROQ_MODEL;
    delete process.env.GROQ_API_KEY;
  });

  afterEach(() => {
    process.env = ORIGINAL_ENV;
    jest.clearAllMocks();
  });

  test("AI_BATCH_SIZE defaults to 10 rows, small enough to stay under Groq's ~6k token/min budget", () => {
    const config = require('../config');
    expect(config.aiBatchSize).toBe(10);
  });

  test('AI_CONCURRENCY defaults to 1 (serialized) since concurrent requests share one token budget', () => {
    const config = require('../config');
    expect(config.aiConcurrency).toBe(1);
  });

  test('AI_BATCH_DELAY_MS defaults to 50s, keeping sustained throughput under ~1.2 batches/min', () => {
    const config = require('../config');
    expect(config.aiBatchDelayMs).toBe(50000);
  });

  test('groq config reads GROQ_API_KEY/GROQ_MODEL with a sane model default', () => {
    const config = require('../config');
    expect(config.groq.apiKey).toBe('');
    expect(config.groq.model).toBe('llama-3.1-8b-instant');
  });

  test('env vars still override every default, for tuning per environment/provider', () => {
    process.env.AI_BATCH_SIZE = '30';
    process.env.AI_CONCURRENCY = '3';
    process.env.AI_BATCH_DELAY_MS = '1000';
    process.env.GROQ_MODEL = 'llama-3.1-70b-versatile';
    const config = require('../config');
    expect(config.aiBatchSize).toBe(30);
    expect(config.aiConcurrency).toBe(3);
    expect(config.aiBatchDelayMs).toBe(1000);
    expect(config.groq.model).toBe('llama-3.1-70b-versatile');
  });
});
