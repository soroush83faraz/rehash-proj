// Basic password strength policy, shared by registration and password change.
// Requirements are intentionally simple and disclosable (they are policy, not
// attacker-useful account information): length + at least one letter and digit.
const MIN_LEN = 8;
const MAX_LEN = 128;

const POLICY_MESSAGE = `رمز عبور باید بین ${MIN_LEN} تا ${MAX_LEN} کاراکتر و شامل حداقل یک حرف و یک عدد باشد.`;

function assertStrongPassword(password) {
  if (
    typeof password !== "string" ||
    password.length < MIN_LEN ||
    password.length > MAX_LEN ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    throw { status: 400, code: "WEAK_PASSWORD", message: POLICY_MESSAGE };
  }
}

module.exports = { assertStrongPassword, MIN_LEN, MAX_LEN };
