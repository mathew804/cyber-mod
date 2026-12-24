import 'server-only';
import { getAiConfig, type AiProviderName } from './config';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export class AIProviderError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = 'AIProviderError';
    this.status = status;
  }
}

export interface LiveGeneration {
  provider: AiProviderName;
  model: string;
  text: AsyncIterable<string>;
}

interface StreamOptions {
  system: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  signal?: AbortSignal;
}

function friendlyStatus(status: number): string {
  if (status === 401 || status === 403) return 'The AI provider rejected the API key or permissions. Check AI_API_KEY and AI_PROVIDER on the server.';
  if (status === 404) return 'The configured AI model or endpoint was not found. Check AI_MODEL and AI_BASE_URL.';
  if (status === 429) return 'The AI provider is rate-limiting requests right now. Wait a moment and try again.';
  if (status === 400) return 'The AI provider rejected the request. Check that AI_MODEL is valid for the selected provider.';
  if (status >= 500) return 'The AI provider had a server error. Try again shortly.';
  return `The AI provider returned an error (HTTP ${status}).`;
}

async function readErrorSnippet(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text.slice(0, 400);
  } catch {
    return '';
  }
}

function timeoutSignal(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  if (!signal) return timeout;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([signal, timeout]);
  return signal;
}

async function* parseOpenAIStream(body: ReadableStream<Uint8Array>, fallbackError: () => AIProviderError): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finished = false;

  try {
    while (!finished) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newlineIndex).trim();
        buffer = buffer.slice(newlineIndex + 1);
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload) continue;
        if (payload === '[DONE]') {
          finished = true;
          break;
        }
        try {
          const json = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string | Array<{ text?: string }> }; message?: { content?: string } }>;
            error?: { message?: string };
          };
          if (json.error) throw new AIProviderError('The AI provider returned an error while streaming. Try again.');
          const content = json.choices?.[0]?.delta?.content;
          if (typeof content === 'string' && content) {
            yield content;
          } else if (Array.isArray(content)) {
            for (const part of content) if (part?.text) yield part.text;
          }
        } catch (error) {
          if (error instanceof AIProviderError) throw error;
          // Ignore malformed keep-alive or provider-specific lines.
        }
      }
    }
  } catch (error) {
    if (error instanceof AIProviderError) throw error;
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw fallbackError();
  } finally {
    reader.releaseLock();
  }
}

async function* parseAnthropicStream(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finished = false;

  try {
    while (!finished) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newlineIndex).trim();
        buffer = buffer.slice(newlineIndex + 1);
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload) continue;
        try {
          const json = JSON.parse(payload) as {
            type?: string;
            delta?: { type?: string; text?: string };
            error?: { message?: string };
          };
          if (json.type === 'error') throw new AIProviderError('The AI provider returned an error while streaming. Try again.');
          if (json.type === 'content_block_delta' && json.delta?.type === 'text_delta' && json.delta.text) {
            yield json.delta.text;
          }
          if (json.type === 'message_stop') finished = true;
        } catch (error) {
          if (error instanceof AIProviderError) throw error;
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async function openAnthropic(options: StreamOptions, config: ReturnType<typeof getAiConfig>): Promise<LiveGeneration> {
  const { system, messages, maxTokens = 1800, temperature = 0.4, signal } = options;
  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: config.model,
        system,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        max_tokens: maxTokens,
        temperature,
        stream: true
      }),
      signal: timeoutSignal(signal, config.timeoutMs)
    });
  } catch (error) {
    if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
      throw new AIProviderError('The AI provider took too long to respond. Check your connection or try again.', 504);
    }
    throw new AIProviderError('Could not reach the AI provider. Check AI_BASE_URL and network access on the server.');
  }

  if (!response.ok) {
    await readErrorSnippet(response);
    throw new AIProviderError(friendlyStatus(response.status), response.status === 429 ? 429 : 502);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const json = (await response.json()) as { content?: Array<{ type?: string; text?: string }> };
    const text = (json.content ?? []).filter((b) => b.type === 'text' && b.text).map((b) => b.text).join('');
    return {
      provider: 'anthropic',
      model: config.model,
      text: (async function* () {
        if (text) yield text;
      })()
    };
  }

  if (!response.body) throw new AIProviderError('The AI provider returned an empty response.');
  return { provider: 'anthropic', model: config.model, text: parseAnthropicStream(response.body) };
}

async function openOpenAICompatible(options: StreamOptions, config: ReturnType<typeof getAiConfig>): Promise<LiveGeneration> {
  const { system, messages, maxTokens = 1800, temperature = 0.4, signal } = options;
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (config.apiKey) headers.authorization = `Bearer ${config.apiKey}`;
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://cyber-mod.app';
    headers['X-Title'] = 'CYBER MOD';
  }

  let response: Response | null = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: config.model,
          messages: [{ role: 'system', content: system }, ...messages.map((m) => ({ role: m.role, content: m.content }))],
          temperature,
          max_tokens: maxTokens,
          // Gemini 3.x models spend hidden tokens on thinking. A low effort keeps
          // answers fast and stops the visible answer from being cut off.
          ...(config.provider === 'gemini' ? { reasoning_effort: process.env.AI_REASONING_EFFORT?.trim() || 'low' } : {}),
          stream: true
        }),
        signal: timeoutSignal(signal, config.timeoutMs)
      });
    } catch (error) {
      if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
        throw new AIProviderError('The AI provider took too long to respond. Check your connection or try again.', 504);
      }
      throw new AIProviderError('Could not reach the AI provider. Check AI_BASE_URL and network access on the server.');
    }

    if (response.ok) break;
    const status = response.status;
    const retryable = status === 429 || status >= 500;
    await readErrorSnippet(response);
    if (!retryable || attempt === 2) {
      throw new AIProviderError(friendlyStatus(status), status === 429 ? 429 : 502);
    }
    // Brief backoff for provider rate limits and temporary server errors.
    await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
  }
  if (!response || !response.ok) {
    throw new AIProviderError('The AI provider had a server error. Try again shortly.');
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const json = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = json.choices?.[0]?.message?.content ?? '';
    return {
      provider: config.provider,
      model: config.model,
      text: (async function* () {
        if (text) yield text;
      })()
    };
  }

  if (!response.body) throw new AIProviderError('The AI provider returned an empty response.');
  return {
    provider: config.provider,
    model: config.model,
    text: parseOpenAIStream(response.body, () => new AIProviderError('The AI stream was interrupted. Try again.'))
  };
}

/** Opens a streaming chat completion. Throws AIProviderError before any text is sent. */
export async function openLiveStream(options: StreamOptions): Promise<LiveGeneration> {
  const config = getAiConfig();
  if (!config.live) throw new AIProviderError('No live AI provider is configured.', 503);
  if (config.provider === 'anthropic') return openAnthropic(options, config);
  return openOpenAICompatible(options, config);
}

export async function collectStream(stream: AsyncIterable<string>, maxChars = 12000): Promise<string> {
  let text = '';
  for await (const chunk of stream) {
    text += chunk;
    if (text.length >= maxChars) break;
  }
  return text;
}
