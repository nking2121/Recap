import { createHash, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import type { NextFunction, Request, Response } from "express";
import { and, eq, gt, notLike, sql } from "drizzle-orm";
import { loginSessions, users, type User } from "@shared/schema";
import { db } from "./db";

/** The signed-in user. The password never leaves this file. */
export type SessionUser = Omit<User, "password">;

declare global {
  namespace Express {
    interface User extends SessionUser {}
    interface Request {
      user?: User;
    }
  }
}

// Passwords: stored as "scrypt$salt$hash", which can be checked but not read back
const HASH_PREFIX = "scrypt$";
const KEY_LENGTH = 64;
const scryptAsync = promisify<string, string, number, Buffer>(scrypt);

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `${HASH_PREFIX}${salt}$${(await scryptAsync(password, salt, KEY_LENGTH)).toString("hex")}`;
}

// Checked when there is no such user, so a wrong username takes as long as a wrong password
const unknownUserHash = hashPassword(randomBytes(16).toString("hex"));

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt, hash] = stored.split("$");
  if (!stored.startsWith(HASH_PREFIX) || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  return expected.length === KEY_LENGTH && timingSafeEqual(await scryptAsync(password, salt, KEY_LENGTH), expected);
}

/** Scrambles any password still saved as plain text. Runs each time the server starts. */
export async function hashPlainTextPasswords(): Promise<void> {
  const rows = await db.select({ id: users.id, password: users.password }).from(users)
    .where(notLike(users.password, `${HASH_PREFIX}%`));
  for (const { id, password } of rows) {
    await db.update(users).set({ password: await hashPassword(password) })
      .where(and(eq(users.id, id), eq(users.password, password)));
  }
  if (rows.length > 0) console.log(`Scrambled ${rows.length} plain-text password(s)`);
}

// Sessions: the browser holds a random token in a cookie that page scripts can't read
const COOKIE = "recap_session";
const DAY = 24 * 60 * 60 * 1000;
const SESSION_LENGTH = 7 * DAY; // since they last used the app
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const readToken = (req: Request) =>
  req.headers.cookie?.split(";").map(part => part.trim().split("=")).find(([name]) => name === COOKIE)?.[1];

function setCookie(req: Request, res: Response, token: string) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // On AWS the load balancer handles https and passes this header along
    secure: req.secure || req.headers["x-forwarded-proto"] === "https",
    maxAge: SESSION_LENGTH,
    path: "/",
  });
}

async function startSession(req: Request, res: Response, userId: string) {
  const token = randomBytes(32).toString("hex");
  await endSession(req);
  await db.insert(loginSessions).values({
    tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + SESSION_LENGTH),
  });
  setCookie(req, res, token);
}

async function endSession(req: Request) {
  const token = readToken(req);
  if (token) await db.delete(loginSessions).where(eq(loginSessions.tokenHash, hashToken(token)));
}

export async function signOut(req: Request, res: Response) {
  await endSession(req);
  res.clearCookie(COOKIE, { path: "/" });
}

/** Fills in req.user from the cookie. The user is read fresh, so a change to their access applies right away. */
export async function loadUser(req: Request, res: Response, next: NextFunction) {
  try {
    const token = readToken(req);
    if (token) {
      const [row] = await db.select({ user: users, expiresAt: loginSessions.expiresAt })
        .from(loginSessions).innerJoin(users, eq(users.id, loginSessions.userId))
        .where(and(
          eq(loginSessions.tokenHash, hashToken(token)),
          gt(loginSessions.expiresAt, new Date()),
          eq(users.loginEnabled, true),
        ));
      if (row) {
        const { password, ...user } = row.user;
        req.user = user;
        if (row.expiresAt.getTime() - Date.now() < SESSION_LENGTH - DAY) {
          await db.update(loginSessions).set({ expiresAt: new Date(Date.now() + SESSION_LENGTH) })
            .where(eq(loginSessions.tokenHash, hashToken(token)));
          setCookie(req, res, token);
        }
      }
    }
    next();
  } catch (error) {
    console.error("Session check failed:", error);
    res.status(500).json({ message: "Your login could not be checked. Please try again." });
  }
}

/** What the browser is told about the signed-in user */
export const describeUser = ({ id, username, name, email, role, firstName, lastName, institution, studentLevel }: SessionUser) =>
  ({ id, username, name, email, role, firstName, lastName, institution, studentLevel });

// Slows down password guessing. Kept in memory, so a restart clears it.
const MAX_FAILURES = 10;
const FAILURE_WINDOW = 15 * 60 * 1000;
const failures = new Map<string, { count: number; resetsAt: number }>();

/** Signs in and starts a session, or says why not */
export async function signIn(
  req: Request, res: Response, username: string, password: string,
): Promise<{ user: SessionUser } | { status: number; problem: string }> {
  const now = Date.now();
  failures.forEach((entry, key) => { if (entry.resetsAt <= now) failures.delete(key); });
  const key = `${req.ip} ${username.toLowerCase()}`;
  const entry = failures.get(key) ?? { count: 0, resetsAt: now + FAILURE_WINDOW };
  if (entry.count >= MAX_FAILURES) {
    return { status: 429, problem: "Too many wrong passwords. Wait 15 minutes and try again." };
  }
  // Counted before checking, so many guesses sent at once can't slip past the limit
  entry.count += 1;
  failures.set(key, entry);

  // Exactly as typed first; otherwise ignoring capitals, since people type their email both ways
  const [exact] = await db.select().from(users).where(eq(users.username, username));
  const loose = exact ? [] : await db.select().from(users).where(sql`lower(${users.username}) = ${username.toLowerCase()}`).limit(2);
  const found = exact ?? (loose.length === 1 ? loose[0] : undefined);
  const correct = await verifyPassword(password, found?.password ?? await unknownUserHash);
  if (!found || !correct) {
    return { status: 401, problem: "The username or password is incorrect" };
  }
  if (!found.loginEnabled) {
    return { status: 403, problem: "This login has been turned off. Contact your program administrator." };
  }
  failures.delete(key);
  await startSession(req, res, found.id);
  const { password: _, ...user } = found;
  return { user };
}
