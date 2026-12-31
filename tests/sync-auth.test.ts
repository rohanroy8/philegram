import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { CustomFetch } from "openid-client";
import { handleSyncRequest, onRequest } from "../functions/api/sync/[[route]]";
import type { SyncEnv } from "../server/sync-auth";
import { localD1 } from "./fixtures/local-d1";

const appOrigin = "https://preview.philegram.example";
const telegramIssuer = "https://oauth.telegram.org";
const clientId = "1234567";
const account = "123456789";
const secret = "test-only-telegram-secret";
const jwkParameters = {
  name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]),
  hash: "SHA-256",
};

function makeRequest(path: string, method: string, options: { account?: string; cookie?: string; origin?: string } = {}) {
  const headers = new Headers();
  if (options.account) headers.set("X-Philegram-Account", options.account);
  if (options.cookie) headers.set("Cookie", options.cookie);
  if (options.origin || method === "POST") headers.set("Origin", options.origin ?? appOrigin);
  return new Request(appOrigin + "/api/sync/" + path, { method, headers });
}

function jsonSegment(value: object) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

async function telegramFixture() {
  const key = await crypto.subtle.generateKey(jwkParameters, true, ["sign", "verify"]);
  const publicJwk = await crypto.subtle.exportKey("jwk", key.publicKey);
  const alternate = await crypto.subtle.generateKey(jwkParameters, false, ["sign", "verify"]);
  const claimsByCode = new Map<string, object>();
  const verifierByCode = new Map<string, string>();
  const fetcher: CustomFetch = async (input, init) => {
    const url = new URL(input);
    assert.equal(url.origin, telegramIssuer);
    switch (url.pathname) {
      case "/.well-known/openid-configuration":
        return Response.json({
          issuer: telegramIssuer, authorization_endpoint: telegramIssuer + "/auth",
          token_endpoint: telegramIssuer + "/token", jwks_uri: telegramIssuer + "/.well-known/jwks.json",
          id_token_signing_alg_values_supported: ["RS256"], token_endpoint_auth_methods_supported: ["client_secret_basic"],
          code_challenge_methods_supported: ["S256"], response_types_supported: ["code"], subject_types_supported: ["public"],
        });
      case "/.well-known/jwks.json":
        return Response.json({ keys: [{ ...publicJwk, kid: "fixture", alg: "RS256", use: "sig" }] });
      case "/token": {
        assert.equal(init?.method, "POST");
        const authorization = new Headers(init.headers).get("authorization");
        assert.ok(authorization?.startsWith("Basic "));
        assert.equal(decodeURIComponent(atob(authorization.slice(6))), clientId + ":" + secret);
        const body = new URLSearchParams(init?.body as URLSearchParams);
        const code = body.get("code") ?? "";
        assert.equal(body.get("redirect_uri"), appOrigin + "/api/sync/callback");
        const verifier = body.get("code_verifier") ?? "";
        const challenge = Buffer.from(await crypto.subtle.digest("SHA-256", Buffer.from(verifier))).toString("base64url");
        assert.equal(challenge, verifierByCode.get(code));
        const now = Math.floor(Date.now() / 1000);
        const payload = { iss: telegramIssuer, aud: clientId, sub: "provider-subject-not-account-id",
          id: Number(account), iat: now, exp: now + 300, ...claimsByCode.get(code) };
        const data = jsonSegment({ alg: "RS256", kid: "fixture" }) + "." + jsonSegment(payload);
        const signature = await crypto.subtle.sign(jwkParameters.name,
          code === "invalid-signature" ? alternate.privateKey : key.privateKey, Buffer.from(data));
        return Response.json({ access_token: "fixture", token_type: "Bearer",
          id_token: data + "." + Buffer.from(signature).toString("base64url") });
      }
      default:
        throw new Error("Unexpected provider route");
    }
  };
  return { fetcher, claimsByCode, verifierByCode };
}

describe("Telegram sync confirmation with local D1", () => {
  let fixture: Awaited<ReturnType<typeof localD1>>;
  let provider: Awaited<ReturnType<typeof telegramFixture>>;
  let env: SyncEnv;

  before(async () => {
    fixture = await localD1();
    provider = await telegramFixture();
    env = { SYNC_DB: fixture.db, SYNC_ORIGIN: appOrigin,
      TELEGRAM_LOGIN_CLIENT_ID: clientId, TELEGRAM_LOGIN_CLIENT_SECRET: secret };
  });

  after(async () => {
    await fixture?.dispose();
  });

  async function start(code: string, expected = account) {
    const response = await handleSyncRequest(makeRequest("start", "POST", { account: expected }), env, provider.fetcher);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    const browserCookie = response.headers.getSetCookie()[0];
    assert.match(browserCookie, /^__Host-philegram-sync-flow=/);
    assert.match(browserCookie, /; Secure; HttpOnly; SameSite=Lax$/);
    const authorization = new URL((await response.json() as { authorizationUrl: string }).authorizationUrl);
    assert.equal(authorization.origin + authorization.pathname, telegramIssuer + "/auth");
    assert.equal(authorization.searchParams.get("scope"), "openid profile");
    assert.equal(authorization.searchParams.get("code_challenge_method"), "S256");
    provider.verifierByCode.set(code, authorization.searchParams.get("code_challenge")!);
    return {
      state: authorization.searchParams.get("state")!,
      browser: browserCookie.split(";")[0],
      callback: "callback?" + new URLSearchParams({ state: authorization.searchParams.get("state")!, code }),
    };
  }

  function callback(path: string, cookie: string) {
    return handleSyncRequest(makeRequest(path, "GET", { cookie }), env, provider.fetcher);
  }

  async function confirm(code: string, expected = account, previousCookie?: string) {
    const flow = await start(code, expected);
    const cookies = previousCookie ? `${flow.browser}; ${previousCookie}` : flow.browser;
    const response = await callback(flow.callback, cookies);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    const url = new URL(response.headers.get("location")!);
    assert.equal(url.origin + url.pathname, appOrigin + "/");
    return { result: url.searchParams.get("sync"), session: response.headers.getSetCookie()
      .find((header) => header.startsWith("__Host-philegram-sync=")) };
  }

  it("establishes a revocable, verified account session through the Pages route", async () => {
    const { result, session } = await confirm("valid");
    assert.equal(result, "confirmed");
    assert.ok(session);
    assert.match(session, /; Secure; HttpOnly; SameSite=Lax$/);
    const cookie = session.split(";")[0];
    const row = await fixture.db.prepare("SELECT token_hash, account_id FROM sync_auth_sessions WHERE account_id = ?")
      .bind(account).first<{ token_hash: string; account_id: string }>();
    assert.match(row?.token_hash ?? "", /^[a-f0-9]{64}$/);
    assert.equal(row?.account_id, account);
    assert.notEqual(row?.token_hash, cookie.split("=")[1]);
    const status = await onRequest({ request: makeRequest("session", "GET", { account, cookie }), env });
    assert.equal(status.status, 200);
    assert.deepEqual(await status.json(), { accountId: account });
    const wrong = await onRequest({ request: makeRequest("session", "GET", { account: "987654321", cookie }), env });
    assert.equal(wrong.status, 409);
    assert.deepEqual(await wrong.json(), { error: "account-mismatch" });
    const signOut = await onRequest({ request: makeRequest("sign-out", "POST", { account, cookie }), env });
    assert.equal(signOut.status, 200);
    assert.match(signOut.headers.getSetCookie()[0], /Max-Age=0/);
    assert.equal((await onRequest({ request: makeRequest("session", "GET", { account, cookie }), env })).status, 401);
  });

  it("leaves the browser local when configuration is absent", async () => {
    const response = await onRequest({ request: makeRequest("start", "POST", { account }), env: {} });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "unavailable" });
    assert.deepEqual(response.headers.getSetCookie(), []);
  });

  it("rotates the previous first-party session after a new valid confirmation", async () => {
    const initial = await confirm("rotation-first");
    assert.ok(initial.session);
    const oldCookie = initial.session.split(";")[0];
    const next = await confirm("rotation-next", account, oldCookie);
    assert.equal(next.result, "confirmed");
    assert.ok(next.session);
    const newCookie = next.session.split(";")[0];
    assert.notEqual(newCookie, oldCookie);
    assert.equal((await onRequest({ request: makeRequest("session", "GET", { account, cookie: oldCookie }), env })).status, 401);
    assert.equal((await onRequest({ request: makeRequest("session", "GET", { account, cookie: newCookie }), env })).status, 200);
  });

  it("rejects wrong origin, unverified browser identity, and cross-account sign-out", async () => {
    const cross = await handleSyncRequest(makeRequest("start", "POST", { account, origin: "https://unrelated.example" }),
      env, provider.fetcher);
    assert.equal(cross.status, 403);
    assert.equal((await onRequest({ request: makeRequest("session", "GET", { account }), env })).status, 401);
    const { session } = await confirm("origin");
    const cookie = session!.split(";")[0];
    assert.equal((await onRequest({ request: makeRequest("sign-out", "POST", { account, cookie,
      origin: "https://unrelated.example" }), env })).status, 403);
    assert.equal((await onRequest({ request: makeRequest("sign-out", "POST", { account: "987654321", cookie }), env })).status, 409);
    assert.equal((await onRequest({ request: makeRequest("session", "GET", { account, cookie }), env })).status, 200);
  });

  it("confirms only once in the correct browser, then handles expiry and user cancellation", async () => {
    const flow = await start("browser");
    assert.equal((await callback(flow.callback, "")).status, 400);
    const second = await start("second");
    assert.equal((await callback(flow.callback, second.browser)).status, 400);
    const responses = await Promise.all([callback(flow.callback, flow.browser), callback(flow.callback, flow.browser)]);
    assert.deepEqual(responses.map((response) => response.status).sort(), [303, 400]);
    assert.equal(responses.filter((response) => response.headers.getSetCookie()
      .some((header) => header.startsWith("__Host-philegram-sync="))).length, 1);
    await fixture.db.prepare("UPDATE sync_auth_flows SET expires_at = 0 WHERE state = ?").bind(second.state).run();
    assert.equal((await callback(second.callback, second.browser)).status, 400);

    const cancellation = await start("cancelled");
    const cancelled = await callback("callback?" + new URLSearchParams({ state: cancellation.state, error: "access_denied" }),
      cancellation.browser);
    assert.equal(new URL(cancelled.headers.get("Location")!).searchParams.get("sync"), "cancelled");
    assert.equal(cancelled.headers.getSetCookie().length, 1);
    assert.equal((await callback(cancellation.callback, cancellation.browser)).status, 400);
  });

  it("rejects invalid identity claims and never grants a mismatched, unsigned, or expired session", async () => {
    for (const [code, claims, result] of [
      ["mismatch", { id: 11223344 }, "account-mismatch"],
      ["expired", { exp: 1 }, "confirmation-failed"],
      ["audience", { aud: "different" }, "confirmation-failed"],
      ["issuer", { iss: "https://other.example" }, "confirmation-failed"],
      ["invalid-signature", {}, "confirmation-failed"],
      ["missing-id", { id: null }, "confirmation-failed"],
      ["unsafe-id", { id: 9007199254740992 }, "confirmation-failed"],
    ] as const) {
      provider.claimsByCode.set(code, claims);
      assert.deepEqual(await confirm(code), { result, session: undefined }, code);
    }
    const { session } = await confirm("expire-session");
    const cookie = session!.split(";")[0];
    await fixture.db.prepare("UPDATE sync_auth_sessions SET expires_at = 0 WHERE account_id = ?").bind(account).run();
    assert.equal((await onRequest({ request: makeRequest("session", "GET", { account, cookie }), env })).status, 401);
  });
});
