const config = require('../config');
const { buildHttpError } = require('./httpError');

/**
 * Calls Groq's OpenAI-compatible Chat Completions API with JSON-mode forced.
 */
async function complete(systemPrompt, userPrompt) {
  if (!config.groq.apiKey) {
    throw new Error('GROQ_API_KEY is not set');
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.groq.apiKey}`,
    },
    body: JSON.stringify({
      model: config.groq.model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw buildHttpError(`Groq API error (${res.status}): ${errText}`, res);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('Groq returned an empty response');
  return text;
}

module.exports = { complete };
