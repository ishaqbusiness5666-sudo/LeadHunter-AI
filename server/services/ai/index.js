export class ProviderNotConfiguredError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ProviderNotConfiguredError';
  }
}

const getProvider = () => {
  if (process.env.OPENAI_API_KEY) {
    return {
      name: 'openai',
      url: `${(process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`,
      key: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      headers: {},
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return {
      name: 'openrouter',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      key: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
      headers: {},
    };
  }
  return null;
};

export const isAIConfigured = () => Boolean(getProvider());

export const generateCompletion = async ({ system, prompt, temperature = 0.6, maxTokens = 900 }) => {
  const provider = getProvider();
  if (!provider) {
    throw new ProviderNotConfiguredError(
      'AI provider is not configured. Add OPENAI_API_KEY or OPENROUTER_API_KEY to server/.env to generate AI content.'
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(provider.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.key}`,
        ...provider.headers,
      },
      body: JSON.stringify({
        model: provider.model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`AI provider error (${response.status}): ${text.slice(0, 300)}`);
    }
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('AI provider returned an empty response.');
    return { content: content.trim(), provider: provider.name, model: provider.model };
  } finally {
    clearTimeout(timeout);
  }
};

export const parseJSONResponse = (text) => {
  const cleaned = text
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end !== -1) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error('AI response was not valid JSON.');
  }
};
