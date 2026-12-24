export type AiProviderName = 'openai' | 'openrouter' | 'groq' | 'gemini' | 'ollama' | 'anthropic' | 'custom';

export interface AiConfig {
  live: boolean;
  provider: AiProviderName;
  apiKey: string;
  baseUrl: string;
  model: string;
  timeoutMs: number;
}

export interface PublicAiStatus {
  mode: 'live' | 'demo';
  provider: AiProviderName | null;
  model: string | null;
  label: string;
  detail: string;
}

const PROVIDER_DEFAULTS: Record<AiProviderName, { baseUrl: string; model: string }> = {
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
  groq: { baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
  gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-3.5-flash-lite' },
  ollama: { baseUrl: 'http://localhost:11434/v1', model: 'llama3.2' },
  anthropic: { baseUrl: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-5' },
  custom: { baseUrl: '', model: 'gpt-4o-mini' }
};

function normalizeProvider(raw: string | undefined): AiProviderName {
  const value = (raw ?? 'openai').trim().toLowerCase();
  return value in PROVIDER_DEFAULTS ? (value as AiProviderName) : 'openai';
}

function isLocalUrl(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/|$)/i.test(url);
}

export function getAiConfig(): AiConfig {
  // Accept AI_API_KEY first. If it is not set, accept common Google Gemini key
  // names (GEMINI_API_KEY, GOOGLE_API_KEY) and use the Gemini provider.
  const explicitProvider = process.env.AI_PROVIDER?.trim();
  const explicitKey = process.env.AI_API_KEY?.trim() || '';
  const googleKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim() || '';
  const provider: AiProviderName = explicitProvider
    ? normalizeProvider(explicitProvider)
    : explicitKey
      ? 'openai'
      : googleKey
        ? 'gemini'
        : 'openai';
  const defaults = PROVIDER_DEFAULTS[provider];
  const baseUrl = (process.env.AI_BASE_URL?.trim() || defaults.baseUrl).replace(/\/+$/, '');
  const model = process.env.AI_MODEL?.trim() || defaults.model;
  const apiKey = explicitKey || (provider === 'gemini' ? googleKey : '');
  const timeoutSeconds = Number(process.env.AI_TIMEOUT_SECONDS || 60);

  // Local endpoints (Ollama, LM Studio, vLLM) may not need a key.
  const keyOptional = provider === 'ollama' || (provider === 'custom' && isLocalUrl(baseUrl));
  const live = Boolean(baseUrl) && (keyOptional || Boolean(apiKey));

  return {
    live,
    provider,
    apiKey,
    baseUrl,
    model,
    timeoutMs: Math.min(Math.max(Number.isFinite(timeoutSeconds) ? timeoutSeconds : 60, 10), 180) * 1000
  };
}

export function getPublicAiStatus(): PublicAiStatus {
  const config = getAiConfig();
  if (config.live) {
    return {
      mode: 'live',
      provider: config.provider,
      model: config.model,
      label: 'AI live',
      detail: `Connected to ${config.provider} (${config.model}). Answers come from a live language model.`
    };
  }
  return {
    mode: 'demo',
    provider: null,
    model: null,
    label: 'Demo mode',
    detail:
      'No LLM is connected. Chat answers come from built-in study notes. Code and log checks use local rules. Set AI_API_KEY (or GOOGLE_API_KEY for Gemini) on the server to enable live AI.'
  };
}
