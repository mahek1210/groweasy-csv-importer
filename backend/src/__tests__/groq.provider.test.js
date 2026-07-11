describe('groq.provider.complete', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.resetModules();
    jest.clearAllMocks();
  });

  function mockConfig(overrides) {
    jest.doMock('../config', () => ({
      groq: { apiKey: 'test-key', model: 'llama-3.1-8b-instant', ...overrides },
    }));
  }

  test('returns the completion text on a successful call', async () => {
    mockConfig();
    const { complete } = require('../providers/groq.provider');

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: '{"records":[],"skipped":[]}' } }] }),
    });

    const text = await complete('sys', 'user');
    expect(text).toBe('{"records":[],"skipped":[]}');

    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(opts.headers.Authorization).toBe('Bearer test-key');
    const body = JSON.parse(opts.body);
    expect(body.model).toBe('llama-3.1-8b-instant');
    expect(body.response_format).toEqual({ type: 'json_object' });
  });

  test('throws with status + retryAfterMs attached on a 429', async () => {
    mockConfig();
    const { complete } = require('../providers/groq.provider');

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      headers: { get: (name) => (name === 'retry-after' ? '20' : null) },
      text: async () => 'rate limit exceeded',
    });

    await expect(complete('sys', 'user')).rejects.toMatchObject({
      status: 429,
      retryAfterMs: 20000,
    });
  });

  test('throws a plain error (no status) for a non-HTTP failure like an empty response', async () => {
    mockConfig();
    const { complete } = require('../providers/groq.provider');

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: {} }] }),
    });

    await expect(complete('sys', 'user')).rejects.toThrow('Groq returned an empty response');
  });

  test('throws if GROQ_API_KEY is not set', async () => {
    mockConfig({ apiKey: '' });
    const { complete } = require('../providers/groq.provider');

    await expect(complete('sys', 'user')).rejects.toThrow('GROQ_API_KEY is not set');
  });
});
