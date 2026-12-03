import { getDefaultResultOrder, setDefaultResultOrder } from "node:dns";

/**
 * Some networks answer AAAA records for the model provider but carry no IPv6 route, so every
 * connection first waits for the IPv6 attempt to time out. Ordering lookups IPv4 first keeps that
 * dead path out of the connect sequence; a host with only AAAA records still resolves.
 */
export function preferIpv4(): void {
  if (getDefaultResultOrder() !== "ipv4first") setDefaultResultOrder("ipv4first");
}
