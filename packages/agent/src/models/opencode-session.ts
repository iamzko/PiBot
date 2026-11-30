import { getOpenCodeSessionHeaders } from "@earendil-works/pi-ai";

type SessionOptions = { sessionId?: string; headers?: Record<string, string> };

/**
 * OpenCode's Go plan answers 400 MissingSessionID unless every request carries
 * `x-opencode-session`, and pi-ai only adds that header when the call supplies a session id.
 * Only OpenCode targets get one: other providers key their prompt cache on `sessionId`, so an
 * invented id would quietly change their caching.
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
