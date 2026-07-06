const { test } = require("node:test");
const assert = require("node:assert");
const errorHandler = require("../src/middleware/error.middleware.js");

// Minimal res/req doubles that capture what the handler would send.
function makeRes() {
  const out = {};
  const res = {
    status(c) { out.status = c; return this; },
    json(b) { out.body = b; return out; },
  };
  return { res, out };
}
const req = { log: { error() {} } };

test("error middleware: unhandled/unexpected error -> generic 500 (no leak)", () => {
  const { res, out } = makeRes();
  errorHandler(new Error("connection to postgres://user:pw@host failed"), req, res, () => {});
  assert.strictEqual(out.status, 500);
  assert.strictEqual(out.body.code, "INTERNAL_ERROR");
  assert.strictEqual(out.body.message, "Internal Server Error");
  assert.ok(!JSON.stringify(out.body).includes("postgres://"), "no internal detail leaked");
});

test("error middleware: Prisma-like error (no status) -> generic 500", () => {
  const { res, out } = makeRes();
  const prismaErr = Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
  errorHandler(prismaErr, req, res, () => {});
  assert.strictEqual(out.status, 500);
  assert.strictEqual(out.body.code, "INTERNAL_ERROR");
});

test("error middleware: intentional 4xx is preserved", () => {
  const { res, out } = makeRes();
  errorHandler({ status: 400, code: "BAD_INPUT", message: "bad" }, req, res, () => {});
  assert.strictEqual(out.status, 400);
  assert.strictEqual(out.body.code, "BAD_INPUT");
  assert.strictEqual(out.body.message, "bad");
});

test("error middleware: 429 rate-limit is preserved", () => {
  const { res, out } = makeRes();
  errorHandler({ status: 429, code: "LIMIT_EXCEEDED", message: "slow down" }, req, res, () => {});
  assert.strictEqual(out.status, 429);
  assert.strictEqual(out.body.code, "LIMIT_EXCEEDED");
});

test("error middleware: multer file-size error -> 400 FILE_TOO_LARGE", () => {
  const { res, out } = makeRes();
  errorHandler({ name: "MulterError", code: "LIMIT_FILE_SIZE" }, req, res, () => {});
  assert.strictEqual(out.status, 400);
  assert.strictEqual(out.body.code, "FILE_TOO_LARGE");
});
