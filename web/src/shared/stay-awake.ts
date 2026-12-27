// The free Render plan puts the site to sleep after 15 minutes without a
// visitor, and the first opening then takes up to a minute. After a person has
// done something here, the server opens its own outside address every 7 minutes
// for 2 hours, so that Render sees a visitor; then it lets the site fall asleep.
// Only people count, not robots: 750 free hours a month are shared by all the
// author's sites, and when they run out, all of them stop (docs/PLAN.md, 27.12.2026).
// On a paid plan this file is not needed.
export const PING_EVERY = 7 * 60_000;
export const STAY = 2 * 60 * 60_000;

type State = { last: number; timer: ReturnType<typeof setInterval> | null };
// On globalThis: Next.js may load the module more than once, the timer must be one.
const store = globalThis as unknown as { stayAwake?: State };

/** Call when a signed-in person has done something on the site. */
export function visited() {
  // Set by Render itself; anywhere else nothing happens. A request to
  // localhost would not do: Render does not see it.
  const url = process.env.RENDER_EXTERNAL_URL;
  if (!url) return;
  const state = (store.stayAwake ??= { last: 0, timer: null });
  state.last = Date.now();
  if (state.timer) return;
  console.log("[сон] зашёл человек, не спим 2 часа после последнего захода");
  state.timer = setInterval(() => {
    if (Date.now() - state.last >= STAY) {
      if (state.timer) clearInterval(state.timer);
      state.timer = null;
      console.log("[сон] 2 часа никого не было, сайт может уснуть");
      return;
    }
    // Answers without the database, so Neon is not woken.
    fetch(`${url}/api/health`, { cache: "no-store", signal: AbortSignal.timeout(30_000) })
      .then((response) => response.arrayBuffer())
      .catch((error: unknown) =>
        console.log("[сон] не дозвонились до себя:", error instanceof Error ? error.message : error),
      );
  }, PING_EVERY);
  state.timer.unref?.(); // does not hold up the server when it stops
}
