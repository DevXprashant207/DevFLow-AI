import { SignJWT, jwtVerify } from "jose";
import type { FastifyReply } from "fastify";
import { env } from "../env.js";

export const AUTH_COOKIE = "devflow_token";

const secret = new TextEncoder().encode(env.JWT_SECRET);

export interface SessionClaims {
  sub: string;
  email: string;
  name: string;
}

export async function createAccessToken(claims: SessionClaims): Promise<string> {
  return new SignJWT({ email: claims.email, name: claims.name })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${env.JWT_TTL_DAYS}d`)
    .sign(secret);
}

export async function verifyAccessToken(token: string): Promise<SessionClaims> {
  const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
  if (!payload.sub || typeof payload.email !== "string" || typeof payload.name !== "string") {
    throw new Error("Malformed session token");
  }
  return { sub: payload.sub, email: payload.email, name: payload.name };
}

export function setAuthCookie(reply: FastifyReply, token: string): void {
  reply.setCookie(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.COOKIE_SECURE,
    path: "/",
    maxAge: env.JWT_TTL_DAYS * 24 * 60 * 60,
  });
}

export function clearAuthCookie(reply: FastifyReply): void {
  reply.clearCookie(AUTH_COOKIE, { path: "/" });
}
