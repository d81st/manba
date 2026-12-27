import { NextResponse, type NextRequest } from "next/server";
import { readSessionToken, SESSION_COOKIE, type Session } from "@/shared/auth/session";
import { accountState, ownerSessionValid } from "@/shared/auth/accounts";
import { visited } from "@/shared/stay-awake";

// Paths reachable without a session. Everything else requires login.
const PUBLIC_PATHS = ["/login", "/api/health", "/robots.txt"];
// Only administrators: the panel. Pages and actions check again (requireAdmin).
const ADMIN_PATHS = ["/admin"];
// Where an account with a temporary password is sent until it sets its own.
const PASSWORD_PATH = "/account/password";

function under(pathname: string, paths: string[]) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

// An account's session is valid only while the account is enabled and its
// session_version is the one in the cookie (a new password, role or
// disabling raises it). The main administrator's cookie carries the
// owner_session_version, raised by "sign out".
async function current(session: Session | null): Promise<Session | null> {
  if (!session) return null;
  if (!session.uid) return (await ownerSessionValid(session)) ? session : null;
  try {
    const state = await accountState(session.uid);
    if (!state || state.disabled || state.session_version !== session.ver) return null;
    return { ...session, role: state.role, pc: state.must_change_password };
  } catch {
    // Without the database the site cannot show anything anyway; refuse.
    return null;
  }
}

function redirectTo(request: NextRequest, pathname: string, next?: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  if (next) url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const read = readSessionToken(token);
  const session = await current(read);
  const { pathname, search } = request.nextUrl;

  if (!session) {
    // A cookie that no longer opens anything is removed when a page is opened,
    // but not by the requests a page makes in the background: one sent just
    // before a password change is answered after it, and would remove the new
    // cookie.
    const stale = Boolean(token) && (request.headers.get("sec-fetch-dest") ?? "document") === "document";
    if (under(pathname, PUBLIC_PATHS)) {
      const response = NextResponse.next();
      if (stale) response.cookies.delete(SESSION_COOKIE);
      return response;
    }
    const response = redirectTo(request, "/login", pathname !== "/" ? pathname + search : undefined);
    if (stale) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  // Signed in means a person, not a robot: the free server stays up for them.
  visited();

  if (pathname === "/login") return redirectTo(request, "/");

  if (session.pc && pathname !== PASSWORD_PATH && request.method === "GET") {
    return redirectTo(request, PASSWORD_PATH);
  }

  if (under(pathname, ADMIN_PATHS) && session.role !== "admin") {
    return redirectTo(request, "/");
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except Next.js internals and the site icon. No exception by
    // file ending: "/quran/2.png" is a page address too, and an exception
    // would run that page for a person who has not signed in.
    "/((?!_next/static/|_next/image$|favicon\\.ico$).*)",
  ],
};
