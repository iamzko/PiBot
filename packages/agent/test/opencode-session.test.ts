import type { Provider } from "@earendil-works/pi-ai";
import { describe, expect, it } from "vitest";
import { identifyProvider } from "../src/models/client-identity.ts";
import { openCodeSessionOptions } from "../src/models/opencode-session.ts";

const openCodeGoModel = {
  id: "glm-5.3",
  name: "GLM 5.3",
  api: "openai-completions",
  provider: "opencode-go",
  baseUrl: "https://opencode.ai/inference/go/openai/v1",
} as const;

const anthropicModel = {
  id: "claude-sonnet-5",
  name: "Claude Sonnet 5",
  api: "anthropic-messages",
  provider: "anthropic",
  baseUrl: "https://api.anthropic.com",
} as const;

describe("openCodeSessionOptions", () => {
  it("adds the routing header for an OpenCode target", () => {
    expect(openCodeSessionOptions(openCodeGoModel, undefined, "conversation-1")).toEqual({
      sessionId: "conversation-1",
      headers: { "x-opencode-session": "conversation-1" },
    });
  });

  it("keeps a session id the caller already chose", () => {
    expect(
      openCodeSessionOptions(openCodeGoModel, { sessionId: "caller" }, "fallback"),
    ).toMatchObject({ sessionId: "caller", headers: { "x-opencode-session": "caller" } });
  });

  it("leaves other providers alone", () => {
    expect(openCodeSessionOptions(anthropicModel, undefined, "conversation-1")).toBeUndefined();
  });
});

describe("identifyProvider", () => {
  function recording(seen: { stream?: unknown; streamSimple?: unknown }): Provider {
    return {
      id: "opencode-go",
      stream: (_model, _context, streamOptions) => {
        seen.stream = streamOptions;
        return Promise.resolve({} as never);
      },
      streamSimple: (_model, _context, streamOptions) => {
        seen.streamSimple = streamOptions;
        return Promise.resolve({} as never);
      },
    } as unknown as Provider;
  }

  it("gives OpenCode a session even when the call has no conversation", async () => {
    const seen: { stream?: unknown; streamSimple?: unknown } = {};
    const provider = identifyProvider(recording(seen));
    await provider.stream(openCodeGoModel as never, {} as never, undefined);
    const headers = (seen.stream as { headers: Record<string, string> }).headers;
    expect(headers["x-opencode-session"]).toBeTruthy();
  });

  it("invents no session id for other providers", async () => {
    const seen: { stream?: unknown; streamSimple?: unknown } = {};
    const provider = identifyProvider(recording(seen));
    await provider.stream(anthropicModel as never, {} as never, undefined);
    const passed = seen.stream as { sessionId?: string; headers?: Record<string, string> };
    expect(passed.sessionId).toBeUndefined();
    expect(passed.headers?.["x-opencode-session"]).toBeUndefined();
  });
});
