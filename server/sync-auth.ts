import {
  authorizationCodeGrant, buildAuthorizationUrl, calculatePKCECodeChallenge,
  ClientSecretBasic, customFetch, discovery, enableNonRepudiationChecks,
  randomPKCECodeVerifier, randomState,
} from "openid-client";
import type { CustomFetch } from "openid-client";

interface D1Result {
  success: boolean;
  meta: { changes: number };
}

export interface SyncStatement {
  bind(...values: unknown[]): SyncStatement;
  first<T>(): Promise<T | null>;
  run(): Promise<D1Result>;
}

export interface SyncDatabase {
  prepare(query: string): SyncStatement;
  batch(statements: SyncStatement[]): Promise<D1Result[]>;
}

export interface SyncEnv {
  SYNC_DB?: SyncDatabase;
  SYNC_ORIGIN?: string;
  TELEGRAM_LOGIN_CLIENT_ID?: string;
  TELEGRAM_LOGIN_CLIENT_SECRET?: string;
}

const issuer = "https://oauth.telegram.org";
const callbackPath = "/api/sync/callback";
const expectedAccountHeader = "x-philegram-account";
const flowCookie = "__Host-philegram-sync-flow";
const sessionCookie = "__Host-philegram-sync";
const flowSeconds = 10 * 60;
const sessionSeconds = 30 * 24 * 60 * 60;

export class SyncAuthError extends Error {
  constructor(readonly code: string, readonly status: number) {
    super(code);
  }
}

export interface SyncConfig {
  db: SyncDatabase;
  origin: string;
  clientId: string;
  clientSecret: string;
}

export function syncConfig(request: Request, env: SyncEnv): SyncConfig {
  const { SYNC_DB: db, SYNC_ORIGIN: origin, TELEGRAM_LOGIN_CLIENT_ID: clientId,
    TELEGRAM_LOGIN_CLIENT_SECRET: clientSecret } = env;
  if (!db || !origin || !origin.startsWith("https://") || !clientId || !clientSecret ||
    new URL(request.url).origin !== origin) {
    throw new SyncAuthError("unavailable", 503);
  }
  return { db, origin, clientId, clientSecret };
}

function accountId(value: unknown): string | undefined {
  if (typeof value === "number" && !Number.isSafeInteger(value)) return;
  if (typeof value !== "string" && typeof value !== "number") return;
  const id = String(value);
  if (/^[1-9]\d{0,15}$/.test(id) && Number.isSafeInteger(Number(id))) return id;
}

function expectedAccount(request: Request) {
  const expected = accountId(request.headers.get(expectedAccountHeader));
  if (!expected) throw new SyncAuthError("expected-account-required", 400);
  return expected;
}

export function requireSyncOrigin(request: Request, config: SyncConfig) {
  if (request.headers.get("origin") !== config.origin) {
    throw new SyncAuthError("wrong-origin", 403);
  }
}

function isOpaque(value: string | undefined | null): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

function readCookie(request: Request, name: string) {
  const values = (request.headers.get("cookie") ?? "").split(";").flatMap((part) => {
    const entry = part.trim();
    return entry.startsWith(name + "=") ? [entry.slice(name.length + 1)] : [];
  });
  if (values.length === 1 && isOpaque(values[0])) return values[0];
}

function cookie(name: string, value: string, maxAge: number) {
  return `${name}=${value}; Max-Age=${maxAge}; Path=/; Secure; HttpOnly; SameSite=Lax`;
}

async function tokenHash(token: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, "0")).join("");
}

async function telegramClient(config: SyncConfig, fetcher?: CustomFetch) {
  const client = await discovery(new URL(issuer), config.clientId, {},
    ClientSecretBasic(config.clientSecret), {
      [customFetch]: fetcher,
      execute: [enableNonRepudiationChecks],
    });
  const metadata = client.serverMetadata();
  if (metadata.issuer !== issuer || metadata.authorization_endpoint !== issuer + "/auth" ||
    metadata.token_endpoint !== issuer + "/token" || metadata.jwks_uri !== issuer + "/.well-known/jwks.json") {
    throw new SyncAuthError("unavailable", 503);
  }
  return client;
}

export async function beginSyncConfirmation(request: Request, config: SyncConfig, fetcher?: CustomFetch) {
  requireSyncOrigin(request, config);
  const expected = expectedAccount(request);
  const client = await telegramClient(config, fetcher);
  const state = randomState();
  const browser = randomState();
  const verifier = randomPKCECodeVerifier();
  const now = Date.now();
  const authorizationUrl = buildAuthorizationUrl(client, {
    redirect_uri: config.origin + callbackPath,
    scope: "openid profile",
    state,
    code_challenge: await calculatePKCECodeChallenge(verifier),
    code_challenge_method: "S256",
  });
  await config.db.batch([
    config.db.prepare("DELETE FROM sync_auth_flows WHERE expires_at <= ?").bind(now),
    config.db.prepare(`INSERT INTO sync_auth_flows
      (state, browser_hash, verifier, expected_account, expires_at) VALUES (?, ?, ?, ?, ?)`)
      .bind(state, await tokenHash(browser), verifier, expected, now + flowSeconds * 1000),
  ]);
  return { authorizationUrl: authorizationUrl.href, cookie: cookie(flowCookie, browser, flowSeconds) };
}

function confirmationResult(config: SyncConfig, status: string, session?: string) {
  const url = new URL("/", config.origin);
  url.searchParams.set("sync", status);
  const headers = new Headers({ Location: url.href, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  headers.append("Set-Cookie", cookie(flowCookie, "", 0));
  if (session) headers.append("Set-Cookie", cookie(sessionCookie, session, sessionSeconds));
  return new Response(null, { status: 303, headers });
}

export async function completeSyncConfirmation(request: Request, config: SyncConfig, fetcher?: CustomFetch) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  const browser = readCookie(request, flowCookie);
  if (!browser || !isOpaque(state) || url.searchParams.getAll("state").length !== 1) {
    throw new SyncAuthError("invalid-confirmation", 400);
  }
  const flow = await config.db.prepare(`DELETE FROM sync_auth_flows
    WHERE state = ? AND browser_hash = ? AND expires_at > ?
    RETURNING verifier, expected_account`)
    .bind(state, await tokenHash(browser), Date.now())
    .first<{ verifier: string; expected_account: string }>();
  if (!flow) throw new SyncAuthError("invalid-confirmation", 400);
  if (url.searchParams.get("error") === "access_denied") return confirmationResult(config, "cancelled");

  let verified: string | undefined;
  try {
    const client = await telegramClient(config, fetcher);
    const tokens = await authorizationCodeGrant(client, url, {
      pkceCodeVerifier: flow.verifier, expectedState: state, idTokenExpected: true,
    });
    verified = accountId(tokens.claims()?.id);
  } catch {
    return confirmationResult(config, "confirmation-failed");
  }
  if (!verified) return confirmationResult(config, "confirmation-failed");
  if (verified !== flow.expected_account) return confirmationResult(config, "account-mismatch");

  const session = randomState();
  const previous = readCookie(request, sessionCookie);
  const now = Date.now();
  const mutations = [
    config.db.prepare("DELETE FROM sync_auth_sessions WHERE expires_at <= ?").bind(now),
    config.db.prepare("INSERT INTO sync_auth_sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)")
      .bind(await tokenHash(session), verified, now + sessionSeconds * 1000),
  ];
  if (previous) {
    mutations.push(config.db.prepare("DELETE FROM sync_auth_sessions WHERE token_hash = ?")
      .bind(await tokenHash(previous)));
  }
  await config.db.batch(mutations);
  return confirmationResult(config, "confirmed", session);
}

export async function requireSyncSession(request: Request, config: SyncConfig) {
  const expected = expectedAccount(request);
  const token = readCookie(request, sessionCookie);
  if (!token) throw new SyncAuthError("confirmation-required", 401);
  const hash = await tokenHash(token);
  const session = await config.db.prepare(`SELECT account_id FROM sync_auth_sessions
    WHERE token_hash = ? AND expires_at > ?`).bind(hash, Date.now()).first<{ account_id: string }>();
  if (!session) throw new SyncAuthError("confirmation-required", 401);
  if (session.account_id !== expected) throw new SyncAuthError("account-mismatch", 409);
  return { accountId: session.account_id, tokenHash: hash };
}

export async function revokeSyncSession(request: Request, config: SyncConfig) {
  requireSyncOrigin(request, config);
  const { accountId, tokenHash: hash } = await requireSyncSession(request, config);
  await config.db.prepare("DELETE FROM sync_auth_sessions WHERE token_hash = ? AND account_id = ?")
    .bind(hash, accountId).run();
  return cookie(sessionCookie, "", 0);
}
