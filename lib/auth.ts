import { cookies } from "next/headers";
import { createSession, verifySession, type SessionPayload } from "./crypto";
import { ensureSchema, sqlMain } from "./db";

export const SESSION_COOKIE = "coolaf_session";

export function adminUsername(): string {
  return process.env.ADMIN_USERNAME || "admin";
}
export function adminPassword(): string {
  // Documented fallback for local dev only — set ADMIN_PASSWORD in production.
  return process.env.ADMIN_PASSWORD || "coolaf-admin-dev";
}
export function isAdminCredentials(username: string, password: string): boolean {
  return username.trim().toLowerCase() === adminUsername().toLowerCase() && password === adminPassword();
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

export async function setSessionCookie(payload: Omit<SessionPayload, "exp">) {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSession(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function requireCreator(): Promise<SessionPayload | null> {
  const s = await getSession();
  if (!s || s.role !== "creator" || !s.uid) return null;
  return s;
}

export async function requireAdmin(): Promise<SessionPayload | null> {
  const s = await getSession();
  if (!s || s.role !== "admin") return null;
  return s;
}

export async function getUserById(id: number) {
  await ensureSchema();
  const sql = sqlMain();
  const rows = await sql`SELECT id, username, display_name, role, is_active, created_at FROM users WHERE id = ${id}`;
  return rows[0] ?? null;
}
