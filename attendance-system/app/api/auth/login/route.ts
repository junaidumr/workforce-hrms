import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  defaultRedirectForRole,
  loginWithCredentials,
  sessionCookieOptions,
  type LoginPortal,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "");
    const password = String(body.password ?? "");
    const loginPortal = (body.loginPortal ?? "employee") as LoginPortal;

    if (!["super_admin", "manager", "employee"].includes(loginPortal)) {
      return NextResponse.json({ error: "Invalid login type" }, { status: 400 });
    }

    const result = await loginWithCredentials(email, password, loginPortal);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    const response = NextResponse.json({
      success: true,
      redirect: defaultRedirectForRole(result.role),
    });

    response.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions());

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Login failed. Check server logs and AUTH_SECRET." },
      { status: 500 }
    );
  }
}
