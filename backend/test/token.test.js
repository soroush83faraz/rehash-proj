const { test } = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");

// AccessToken needs a secret at require time only for signing/verifying.
process.env.ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || "unit-test-secret";
const { generateAccessToken, verifyAccessToken } = require("../src/utils/AccessToken.js");
const { hashToken } = require("../src/modules/auth/token.service.js");
const jwt = require("jsonwebtoken");

test("hashToken: SHA-256 hex, deterministic, differs per input", () => {
  const h = hashToken("refresh-abc");
  assert.strictEqual(h, crypto.createHash("sha256").update("refresh-abc").digest("hex"));
  assert.strictEqual(h.length, 64);
  assert.strictEqual(hashToken("refresh-abc"), h, "stable for same input");
  assert.notStrictEqual(hashToken("refresh-xyz"), h, "differs for different input");
});

test("access token: carries a unique jti", () => {
  const t1 = generateAccessToken({ userId: "u1" });
  const t2 = generateAccessToken({ userId: "u1" });
  const d1 = jwt.decode(t1);
  const d2 = jwt.decode(t2);
  assert.ok(d1.jti && d1.jti.length >= 10, "jti present");
  assert.notStrictEqual(d1.jti, d2.jti, "jti is unique per token");
});

test("access token: short TTL (default 15m) and iat present", () => {
  const d = jwt.decode(generateAccessToken({ userId: "u1" }));
  assert.strictEqual(typeof d.iat, "number");
  assert.strictEqual(d.exp - d.iat, 900, "TTL is 15 minutes (900s)");
});

test("access token: verifies and rejects tampered/foreign tokens", () => {
  const t = generateAccessToken({ userId: "u1" });
  const v = verifyAccessToken(t);
  assert.ok(v.ok && v.payload.userId === "u1" && v.payload.jti);

  const bad = jwt.sign({ userId: "u1" }, "different-secret");
  assert.strictEqual(verifyAccessToken(bad).ok, false, "foreign-signed token rejected");
});
