import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { SystemRole } from "@prisma/client";
import { prisma } from "@/lib/db";

export const SESSION_COOKIE = "auth-token";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  systemRole: SystemRole;
  departmentId: string | null;
  photo: string;
  jobTitle: string;
  isSuperAdmin: boolean;
};

export type LoginResult =
  | { success: true; role: SystemRole; token: string }
  | { error: string };

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not set");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    id: user.id,
    email: user.email,
    name: user.name,
    systemRole: user.systemRole,
    departmentId: user.departmentId,
    photo: user.photo,
    jobTitle: user.jobTitle,
    isSuperAdmin: user.isSuperAdmin,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecret());
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: SESSION_MAX_AGE,
    path: "/",
  };
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      id: payload.id as string,
      email: payload.email as string,
      name: payload.name as string,
      systemRole: payload.systemRole as SystemRole,
      departmentId: (payload.departmentId as string | null) ?? null,
      photo: (payload.photo as string) ?? "",
      jobTitle: payload.jobTitle as string,
      isSuperAdmin: Boolean(payload.isSuperAdmin),
    };
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireRole(roles: SystemRole[]): Promise<SessionUser> {
  const session = await requireSession();
  if (!roles.includes(session.systemRole)) {
    redirect(session.systemRole === "EMPLOYEE" ? "/portal" : "/dashboard");
  }
  return session;
}

export type LoginPortal = "super_admin" | "manager" | "employee";

export async function loginWithCredentials(
  email: string,
  password: string,
  loginPortal: LoginPortal
): Promise<LoginResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (loginPortal === "super_admin") {
    const superAdmin = await prisma.superAdmin.findUnique({
      where: { email: normalizedEmail },
    });

    if (!superAdmin) {
      return { error: "No super admin account found for this email" };
    }
    if (!superAdmin.isActive) {
      return { error: "Account is inactive" };
    }
    if (!(await verifyPassword(password, superAdmin.passwordHash))) {
      return { error: "Invalid email or password" };
    }

    const sessionUser: SessionUser = {
      id: `sa_${superAdmin.id}`,
      email: superAdmin.email,
      name: superAdmin.name,
      systemRole: "ADMIN",
      departmentId: null,
      photo: "",
      jobTitle: "Super Admin",
      isSuperAdmin: true,
    };

    const token = await createSessionToken(sessionUser);

    await prisma.auditLog.create({
      data: {
        name: superAdmin.name,
        action: "logged in (super admin)",
        type: "AUTH",
      },
    });

    return { success: true, role: "ADMIN", token };
  }

  const employee = await prisma.employee.findUnique({
    where: { email: normalizedEmail },
    include: { department: true },
  });

  if (!employee || !(await verifyPassword(password, employee.passwordHash))) {
    return { error: "Invalid email or password" };
  }

  if (employee.status !== "ACTIVE") {
    return { error: "Account is inactive" };
  }

  if (loginPortal === "manager" && employee.systemRole !== "MANAGER") {
    return { error: "This account is not a manager. Use the correct login option." };
  }

  if (loginPortal === "employee" && employee.systemRole !== "EMPLOYEE") {
    return { error: "This account is not an employee. Use the correct login option." };
  }

  const sessionUser: SessionUser = {
    id: employee.id,
    email: employee.email,
    name: employee.name,
    systemRole: employee.systemRole,
    departmentId: employee.departmentId,
    photo: employee.photo ?? "",
    jobTitle: employee.role,
    isSuperAdmin: false,
  };

  const token = await createSessionToken(sessionUser);

  await prisma.auditLog.create({
    data: {
      employeeId: employee.id,
      name: employee.name,
      action: "logged in",
      dept: employee.department.name,
      type: "AUTH",
    },
  });

  return { success: true, role: employee.systemRole, token };
}

export function defaultRedirectForRole(role: SystemRole) {
  return role === "EMPLOYEE" ? "/portal" : "/dashboard";
}

/** Employee table FK — super admins are not in Employee, so omit the id. */
export function employeeRecordId(session: SessionUser): string | undefined {
  return session.isSuperAdmin ? undefined : session.id;
}
