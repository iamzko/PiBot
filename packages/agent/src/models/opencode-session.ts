import { getOpenCodeSessionHeaders } from "@earendil-works/pi-ai";
import type { Provider } from "@earendil-works/pi-ai";

type SessionOptions = { sessionId?: string; headers?: Record<string, string | null> };

/**
 * OpenCode routes its Go subscription per conversation and answers every request without an
 * `x-opencode-session` header with a 400 MissingSessionID. Pi never sets `sessionId` itself, so a
 * Pi Bot OpenCode Go request would always fail; fill it from the caller's id, or a one-off id for
 * the calls that have no conversation (connection test, compaction helpers, image routing).
 *
 * Only OpenCode targets get a session id: the field ends up in Anthropic prompt-cache keys,
 * OpenAI `prompt_cache_key`, and Mistral affinity headers, so handing one to every provider would
 * turn each request into its own cache entry.
 */
export function openCodeSessionOptions(
  model: { provider: string; baseUrl: string },
  options: SessionOptions | undefined,
  fallbackSessionId: string,
): SessionOptions | undefined {
  const sessionId = options?.sessionId ?? fallbackSessionId;
  const headers = getOpenCodeSessionHeaders(model, sessionId);
  return headers ? { sessionId, headers: { ...options?.headers, ...headers } } : undefined;
}

/**
 * The catalog pins OpenCode Go at the `inference` gateway, where a request without extra routing
 * state often ends as a connection timeout from this network. The `zen` gateway serves the same
 * subscription under one prefix and answers reliably, so send every OpenCode Go model there.
 * Gemini keeps its original address: zen exposes no Gemini endpoint.
 */
const ZEN_OPENCODE_GO = "https://opencode.ai/zen/go/v1";

function zenModel<T extends { api: string; baseUrl: string }>(model: T): T {
  return model.api === "google-generative-ai"
    ? model
    : ({ ...model, baseUrl: ZEN_OPENCODE_GO } as T);
}

export function withZenOpenCodeBaseUrl(provider: Provider): Provider {
  if (provider.id !== "opencode-go") return provider;
  const getAllModels = provider.getAllModels?.bind(provider);
  // Models resolve a stream through the provider that owns the model, but the caller may hand us a
  // model object captured from the catalog before this wrapper existed (the settings snapshot, a
  // cached session). Rewriting the model here makes the gateway choice independent of that.
  const stream = provider.stream?.bind(provider) as Provider["stream"] | undefined;
  const streamSimple = provider.streamSimple?.bind(provider) as Provider["streamSimple"] | undefined;
  return {
    ...provider,
    getModels: () => provider.getModels().map(zenModel),
    ...(getAllModels ? { getAllModels: () => getAllModels().map(zenModel) } : {}),
    ...(stream ? { stream: (model, context, options) => stream(zenModel(model), context, options) } : {}),
    ...(streamSimple
      ? { streamSimple: (model, context, options) => streamSimple(zenModel(model), context, options) }
      : {}),
  };
}
