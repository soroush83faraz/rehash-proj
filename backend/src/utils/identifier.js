const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^09\d{9}$/;

function parseIdentifier(input) {
  if (typeof input !== "string") return { type: "invalid" };

  const trimmed = input.trim();

  if (emailRegex.test(trimmed)) {
    return { type: "email", email: trimmed, phoneNumber: null };
  }

  if (phoneRegex.test(trimmed)) {
    return { type: "phoneNumber", email: null, phoneNumber: trimmed };
  }

  return { type: "invalid" };
}

module.exports = { parseIdentifier };
