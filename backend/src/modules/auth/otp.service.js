const prisma = require("../../config/prisma");
const crypto = require("crypto");

function generateOtpCode(length = 6) {
  const digits = "0123456789";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += digits[Math.floor(Math.random() * digits.length)];
  }
  return code;
}

function hashOtpCode(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

async function createOrReplaceOtp({ email, userId = null, type }) {
  const code = generateOtpCode(6);
  const codeHash = hashOtpCode(code);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await prisma.otpCode.updateMany({
    where: {
      email,
      type,
      usedAt: null,
      expiresAt: { gt: new Date() }
    },
    data: { expiresAt: new Date() }
  });

  const otp = await prisma.otpCode.create({
    data: {
      email,
      userId,
      type,
      codeHash,
      expiresAt
    }
  });

  return { otp, code };
}

async function verifyOtp({ email, code, type }) {
  const otp = await prisma.otpCode.findFirst({
    where: {
      email,
      type,
      usedAt: null,
      expiresAt: { gt: new Date() }
    },
    orderBy: { createdAt: "desc" }
  });

  if (!otp) return { ok: false, reason: "NOT_FOUND_OR_EXPIRED" };
  if (otp.attempts >= 5) return { ok: false, reason: "TOO_MANY_ATTEMPTS" };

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
