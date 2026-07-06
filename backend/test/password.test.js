const { test } = require("node:test");
const assert = require("node:assert");
const { assertStrongPassword } = require("../src/utils/password.js");

// Password policy is shared by registration and password change.
test("password policy: rejects too-short passwords", () => {
  assert.throws(() => assertStrongPassword("ab1"), (e) => e.code === "WEAK_PASSWORD");
});

test("password policy: rejects passwords with no digit", () => {
  assert.throws(() => assertStrongPassword("onlyletters"), (e) => e.code === "WEAK_PASSWORD");
});

test("password policy: rejects passwords with no letter", () => {
  assert.throws(() => assertStrongPassword("12345678"), (e) => e.code === "WEAK_PASSWORD");
});

test("password policy: rejects non-strings", () => {
  assert.throws(() => assertStrongPassword(undefined), (e) => e.code === "WEAK_PASSWORD");
  assert.throws(() => assertStrongPassword(12345678), (e) => e.code === "WEAK_PASSWORD");
});

test("password policy: accepts a valid password (>=8, letter + digit)", () => {
  assert.doesNotThrow(() => assertStrongPassword("abcdef12"));
  assert.doesNotThrow(() => assertStrongPassword("Str0ngPass!"));
});
