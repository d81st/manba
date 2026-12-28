// Thresholds for the login form. Counting happens in the database
// (login-lockout.ts); this file only decides and reads the client address.

export const WINDOW_MS = 15 * 60 * 1000;

// Same login from one address, and the same login from anywhere.
export const MAX_PAIR = 10;
export const MAX_LOGIN = 10;
// One address, any login: high enough that a shared office address is not
// locked by a few mistakes on another account.
export const MAX_ADDRESS = 30;
// Failures on made-up logins, together. A real login is not locked by this:
// it is locked only by its own counters above.
export const MAX_TOTAL = 50;

export type FailureCounts = {
  pair: number;
  login: number;
  address: number;
  total: number;
};

// knownLogin: this login is the site owner or an account that exists. A burst of
// failures on made-up logins still stops (total), but it does not lock a real
// login that has not itself been guessed at.
export function isLocked(counts: FailureCounts, knownLogin = false) {
  if (counts.pair >= MAX_PAIR || counts.login >= MAX_LOGIN || counts.address >= MAX_ADDRESS) return true;
  if (knownLogin) return false;
  return counts.total >= MAX_TOTAL;
}

// On Render the client address is the one Cloudflare sets in CF-Connecting-IP; a
// value sent by the client never gets through. The last X-Forwarded-For hop there can
// be Render's own proxy, and then every visitor would share one address counter.
// Elsewhere: the last hop, which the platform appends. The first is client-written.
export function clientAddress(headers: { get(name: string): string | null }, onRender = process.env.RENDER === "true") {
  const cloudflare = onRender ? headers.get("cf-connecting-ip")?.trim() : "";
  if (cloudflare) return cloudflare;
  const hops = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return hops.at(-1) || headers.get("x-real-ip")?.trim() || "local";
}
