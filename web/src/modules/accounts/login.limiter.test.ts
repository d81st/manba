import { describe, expect, it } from "vitest";
import { clientAddress, isLocked, MAX_ADDRESS, MAX_LOGIN, MAX_PAIR, MAX_TOTAL } from "./login.limiter";

const open = { pair: 0, login: 0, address: 0, total: 0 };

describe("isLocked", () => {
  it("locks one login from one address after 10 failures", () => {
    expect(isLocked({ ...open, pair: MAX_PAIR - 1 })).toBe(false);
    expect(isLocked({ ...open, pair: MAX_PAIR })).toBe(true);
  });

  it("locks one login from rotating addresses after 10 failures", () => {
    expect(isLocked({ ...open, login: MAX_LOGIN })).toBe(true);
  });

  it("locks one address only after 30 failures, so a shared address survives a few mistakes", () => {
    expect(isLocked({ ...open, address: MAX_ADDRESS - 1 })).toBe(false);
    expect(isLocked({ ...open, address: MAX_ADDRESS })).toBe(true);
  });

  it("locks an unknown login after 50 failures, and leaves a real login to its own counters", () => {
    expect(isLocked({ ...open, total: MAX_TOTAL })).toBe(true);
    expect(isLocked({ ...open, total: MAX_TOTAL }, true)).toBe(false);
    expect(isLocked({ ...open, total: MAX_TOTAL, login: MAX_LOGIN }, true)).toBe(true);
  });
});

describe("clientAddress", () => {
  const from = (headers: Record<string, string>, onRender = false) => clientAddress(new Headers(headers), onRender);

  it("on Render trusts Cloudflare only: a made-up hop does not matter", () => {
    const headers = { "x-forwarded-for": "1.1.1.1, 203.0.113.5, 10.0.0.9", "cf-connecting-ip": "203.0.113.5" };
    expect(from(headers, true)).toBe("203.0.113.5");
    expect(from(headers)).toBe("10.0.0.9");
  });

  it("uses the last forwarded hop, which the platform appends", () => {
    expect(from({ "x-forwarded-for": "203.0.113.5, 198.51.100.10" })).toBe("198.51.100.10");
    expect(from({ "x-forwarded-for": "  spoofed , 198.51.100.10  " }, true)).toBe("198.51.100.10");
  });

  it("falls back when the header is empty", () => {
    expect(from({ "x-real-ip": "198.51.100.10" })).toBe("198.51.100.10");
    expect(from({ "x-real-ip": "  " })).toBe("local");
    expect(from({})).toBe("local");
  });
});
