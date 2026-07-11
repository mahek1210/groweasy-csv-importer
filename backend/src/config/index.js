require('dotenv').config();

const config = {
  port: parseInt(process.env.PORT, 10) || 8080,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendOrigin: process.env.FRONTEND_ORIGIN || '*',

  // Defaults are tuned for Groq's free tier (~30 requests/min AND only
  // ~6,000 tokens/min combined, whichever hits first). 10 rows/batch keeps
  // a single request (system prompt + batch + expected completion)
  // comfortably under ~4,000-5,000 tokens. Loosen these via env vars if
  // you're on a tier with more headroom.
  aiBatchSize: parseInt(process.env.AI_BATCH_SIZE, 10) || 10,
  aiMaxRetries: parseInt(process.env.AI_MAX_RETRIES, 10) || 2,
  // Serialized by default — concurrent requests share the same per-minute
  // token budget, so running them in parallel just hits the ceiling faster
  // without increasing real throughput.
  aiConcurrency: parseInt(process.env.AI_CONCURRENCY, 10) || 1,
  // Pause (ms) between each concurrency group of batches. The binding
  // constraint on a token-per-minute budget (not just request count) is
  // TOKENS, not requests — at ~5,000 tokens/batch and a 6,000 tokens/min
  // budget, only ~1.2 batches/min is sustainable, so ~50s spacing stays
  // safely under that even with zero generation latency.
  aiBatchDelayMs: parseInt(process.env.AI_BATCH_DELAY_MS, 10) || 50000,

  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
  },

  // Fixed enums the AI must respect (single source of truth, reused in prompt + validation)
  allowedCrmStatus: ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'],
  allowedDataSource: ['leads_on_demand', 'meridian_tower', 'eden_park', 'varah_swamy', 'sarjapur_plots'],

  crmFields: [
    'created_at',
    'name',
    'email',
    'country_code',
    'mobile_without_country_code',
    'company',
    'city',
    'state',
    'country',
    'lead_owner',
    'crm_status',
    'crm_note',
    'data_source',
    'possession_time',
    'description',
  ],
};

module.exports = config;
