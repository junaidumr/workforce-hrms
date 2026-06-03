import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "auth-token";
const PUBLIC_PATHS = ["/login", "/api/auth/login"];

type TokenPayload = {
  systemRole?: "ADMIN" | "MANAGER" | "EMPLOYEE";
};

async function getTokenPayload(request: NextRequest): Promise<TokenPayload | null> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload as TokenPayload;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const isPublic = PUBLIC_PATHS.some((path) => pathname.startsWith(path));
  const payload = await getTokenPayload(request);

  if (!payload && !isPublic) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (payload && pathname === "/login") {
    const dest =
      payload.systemRole === "EMPLOYEE"
        ? "/portal"
        : "/dashboard";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  if (payload?.systemRole === "EMPLOYEE") {
    const allowed =
      pathname.startsWith("/portal") ||
      pathname.startsWith("/api/notifications") ||
      pathname.startsWith("/api/auth/logout");
    if (!allowed) {
      return NextResponse.redirect(new URL("/portal", request.url));
    }
  }

  if (payload?.systemRole === "MANAGER" && pathname.startsWith("/settings")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (pathname === "/") {
    const dest =
      payload?.systemRole === "EMPLOYEE" ? "/portal" : "/dashboard";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
