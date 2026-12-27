import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PING_EVERY, STAY, visited } from "./stay-awake";

const SITE = "https://example.test";

describe("the site stays awake after a person", () => {
  const ping = vi.fn(async () => new Response("{}"));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", ping);
    vi.stubGlobal("stayAwake", undefined);
    vi.stubEnv("RENDER_EXTERNAL_URL", SITE);
    vi.spyOn(console, "log").mockImplementation(() => {});
    ping.mockClear();
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("does nothing outside Render", () => {
    vi.stubEnv("RENDER_EXTERNAL_URL", "");
    visited();
    vi.advanceTimersByTime(STAY);
    expect(ping).not.toHaveBeenCalled();
  });

  it("opens its outside address, stops after two hours, and starts again", () => {
    visited();
    vi.advanceTimersByTime(PING_EVERY);
    expect(ping).toHaveBeenCalledExactlyOnceWith(`${SITE}/api/health`, expect.anything());
    vi.advanceTimersByTime(STAY);
    const calls = ping.mock.calls.length;
    expect(calls).toBe(Math.floor((STAY - 1) / PING_EVERY));
    vi.advanceTimersByTime(STAY);
    expect(ping).toHaveBeenCalledTimes(calls);
    visited();
    vi.advanceTimersByTime(PING_EVERY);
    expect(ping).toHaveBeenCalledTimes(calls + 1);
  });

  it("counts two hours from the last visit, with one timer", () => {
    visited();
    vi.advanceTimersByTime(STAY / 2);
    visited();
    vi.advanceTimersByTime(STAY - PING_EVERY);
    const calls = ping.mock.calls.length;
    expect(calls).toBe(Math.floor((STAY * 1.5 - PING_EVERY) / PING_EVERY));
  });

  it("goes on after a call that failed", async () => {
    ping.mockRejectedValueOnce(new Error("no answer"));
    visited();
    await vi.advanceTimersByTimeAsync(PING_EVERY * 2);
    expect(ping).toHaveBeenCalledTimes(2);
  });
});
