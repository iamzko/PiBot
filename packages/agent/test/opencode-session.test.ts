import { describe, expect, it } from "vitest";
import type { Provider } from "@earendil-works/pi-ai";
import {
  openCodeSessionOptions,
  withZenOpenCodeBaseUrl,
} from "../src/models/opencode-session.ts";

const opencodeGo = {
  provider: "opencode-go",
  baseUrl: "https://opencode.ai/inference/go/openai/v1",
};

describe("openCodeSessionOptions", () => {
  it("adds the session header the Go subscription requires", () => {
    const options = openCodeSessionOptions(opencodeGo, undefined, "session-1");
    expect(options).toEqual({
      sessionId: "session-1",
      headers: { "x-opencode-session": "session-1" },
    });
  });

  it("keeps the caller's session id", () => {
    const options = openCodeSessionOptions(opencodeGo, { sessionId: "caller" }, "fallback");
    expect(options?.headers).toEqual({ "x-opencode-session": "caller" });
  });

  it("leaves other providers alone", () => {
    const options = openCodeSessionOptions(
      { provider: "anthropic", baseUrl: "https://api.anthropic.com" },
      undefined,
      "session-1",
    );
    expect(options).toBeUndefined();
  });
});

describe("withZenOpenCodeBaseUrl", () => {
  const model = {
    id: "deepseek-v4.1-flash",
    api: "openai-completions" as const,
    baseUrl: "https://opencode.ai/inference/go/openai/v1",
  };
  const gemini = {
    id: "gemini-4-argon",
    api: "google-generative-ai" as const,
    baseUrl: "https://opencode.ai/inference/go/google/v1beta",
  };
  const provider = {
    id: "opencode-go",
    getModels: () => [model, gemini],
  } as unknown as Provider;

  it("routes OpenCode Go models through the zen gateway", () => {
    const routed = withZenOpenCodeBaseUrl(provider);
    const models = routed.getModels();
    expect(models[0]?.baseUrl).toBe("https://opencode.ai/zen/go/v1");
  });

  it("keeps Gemini on its original address", () => {
    const routed = withZenOpenCodeBaseUrl(provider);
    expect(routed.getModels()[1]?.baseUrl).toBe("https://opencode.ai/inference/go/google/v1beta");
  });

  it("returns other providers unchanged", () => {
    const other = { id: "anthropic" } as unknown as Provider;
    expect(withZenOpenCodeBaseUrl(other)).toBe(other);
  });
});
