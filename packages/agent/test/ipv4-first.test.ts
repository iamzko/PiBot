import { getDefaultResultOrder, setDefaultResultOrder } from "node:dns";
import { afterEach, describe, expect, it } from "vitest";
import { preferIpv4 } from "../src/network/ipv4-first.ts";

describe("preferIpv4", () => {
  afterEach(() => setDefaultResultOrder("verbatim"));

  it("orders lookups IPv4 first", () => {
    setDefaultResultOrder("verbatim");
    preferIpv4();
    expect(getDefaultResultOrder()).toBe("ipv4first");
  });

  it("is idempotent", () => {
    preferIpv4();
    preferIpv4();
    expect(getDefaultResultOrder()).toBe("ipv4first");
  });
});
