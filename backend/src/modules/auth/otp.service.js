const prisma = require("../../config/prisma");
const crypto = require("crypto");
const { parseIdentifier } = require("../../utils/identifier");

// Generate a numeric OTP code with the given length
function generateOtpCode(length = 4) {
  const digits = "0123456789";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += digits[Math.floor(Math.random() * digits.length)];
  }
  return code;
}

// Hash an OTP code using SHA-256
function hashOtpCode(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

/**
 * Create (or replace) an OTP for the given identifier (email or phone) and type.
 * This function:
 *  - parses identifier into email / phoneNumber
 *  - expires any previous active OTPs for that identifier + type
 *  - creates a new OTP row
 *  - returns the plain code (to send) plus the row (for debugging, if needed)
 */
async function createOrReplaceOtp({ identifier, userId = null, type }) {
  const parsed = parseIdentifier(identifier);

  if (parsed.type === "invalid") {
    throw {
      status: 400,
      message: "Invalid email or phone number format",
      isOtpError: true,
      code: "INVALID_IDENTIFIER"
    };
  }

  const { email, phoneNumber } = parsed;

  if (!email && !phoneNumber) {
    throw {
      status: 400,
      message: "Email or phone number is required",
      isOtpError: true,
      code: "IDENTIFIER_REQUIRED"
    };
  }

  const channel = email ? "EMAIL" : "SMS";

  // Generate OTP
  const code = generateOtpCode(6);
  const codeHash = hashOtpCode(code);
  const expiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes

  // Expire any previous active OTPs for this identifier + type
  const whereBase = {
    type,
    usedAt: null,
    expiresAt: { gt: new Date() }
  };

  const where = email
    ? { ...whereBase, email }
    : { ...whereBase, phoneNumber };

  await prisma.otpCode.updateMany({
    where,
    data: { expiresAt: new Date() }
  });

  // Build data object according to your Prisma model (no userId scalar)
  const data = {
    email,
    phoneNumber,
    codeHash,
    type,
    channel,
    attempts: 0,
    expiresAt
  };

  // If we have a userId, connect via the relation field `user`
  if (userId) {
    data.user = { connect: { id: userId } };
  }

  // Create a new OTP row
  const otp = await prisma.otpCode.create({ data });

  // Return both the record and the plain code (for email/SMS sending)
  return { otp, code };
}


/**
 * Verify an OTP for the given identifier (email or phone), code, and type.
 *
 * Return shape stays the same as before so the controller logic can map it:
 *  - { ok: true, otp: <record> }
 *  - { ok: false, reason: "NOT_FOUND_OR_EXPIRED" | "TOO_MANY_ATTEMPTS" | "INVALID_CODE" | "INVALID_IDENTIFIER" | "IDENTIFIER_REQUIRED" }
 */
async function verifyOtp({ identifier, code, type }) {
  const parsed = parseIdentifier(identifier);

  if (parsed.type === "invalid") {
    return { ok: false, reason: "INVALID_IDENTIFIER" };
  }

  const { email, phoneNumber } = parsed;

  if (!email && !phoneNumber) {
    return { ok: false, reason: "IDENTIFIER_REQUIRED" };
  }

  const whereBase = {
    type,
    usedAt: null,
    expiresAt: { gt: new Date() }
  };

  const where = email
    ? { ...whereBase, email }
    : { ...whereBase, phoneNumber };

  const otp = await prisma.otpCode.findFirst({
    where,
    orderBy: { createdAt: "desc" }
  });

  if (!otp) {
    return { ok: false, reason: "NOT_FOUND_OR_EXPIRED" };
  }

  if (otp.attempts >= 5) {
    return { ok: false, reason: "TOO_MANY_ATTEMPTS" };
  }

  const codeHash = hashOtpCode(code);
  if (codeHash !== otp.codeHash) {
    await prisma.otpCode.update({
      where: { id: otp.id },
      data: { attempts: otp.attempts + 1 }
    });
    return { ok: false, reason: "INVALID_CODE" };
  }

  const updated = await prisma.otpCode.update({
    where: { id: otp.id },
    data: {
      usedAt: new Date(),
      attempts: otp.attempts + 1
    }
  });

  return { ok: true, otp: updated };
}

module.exports = {
  createOrReplaceOtp,
  verifyOtp
};
