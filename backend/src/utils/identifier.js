const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^09\d{9}$/;

function parseIdentifier(input) {
  if (emailRegex.test(input)) {
    return { type: "email", email: input, phoneNumber: null };
  }

  if (phoneRegex.test(input)) {
    return { type: "phoneNumber", email: null, phoneNumber: input };
  }

  return { type: "invalid" };
}

module.exports = { parseIdentifier };
