const prisma = require("../../config/prisma");
const { parseIdentifier } = require("../../utils/identifier");
const { hashInput, compareInput } = require("../../utils/hashing");
const { sendOtpByIdentifier } = require("../../utils/codeSend");
const crypto = require("crypto");
const tokenService = require("./token.service");
const {cooldown, slidingWindowLimit, registerFailedAttempt, getAttemptCount, resetAttempts} = require("../../utils/rateLimiter.js")

// Brute-force protection for the verify step.
const MAX_VERIFY_ATTEMPTS = 5;
const VERIFY_ATTEMPT_WINDOW = 15 * 60; // seconds the failed-attempt counter lives
const VERIFY_IP_MAX = 30;              // max verify attempts per IP per window
const VERIFY_IP_WINDOW = 15 * 60;      // seconds

module.exports.sendOtp = async (identifier) => {
  const parsed = parseIdentifier(identifier);

  if (parsed.type === "invalid") {
    throw {
      status: 400,
      code: "INVALID_IDENTIFIER_FORMAT",
      message: "فرمت ایمیل یا شماره معتبر نیست"
    };
  }

  const where = parsed.email
    ? { email: parsed.email }
    : { phoneNumber: parsed.phoneNumber };

  const user = await prisma.user.findUnique({ where });

  if (!user || user.deletedAt) {
    throw {
      status: 404,
      code: "USER_NOT_FOUND",
      message: "کاربر یافت نشد"
    };
  }

  // delete any previous OTPs
  await prisma.otpVerification.deleteMany({
    where: { identifier }
  });
  
  const cooldownKey = `OTP:cooldown:${identifier}`;
  const hourlyKey   = `OTP:hourly:${identifier}`;

  // 3. Apply cooldown (no consecutive resends)
  await cooldown(cooldownKey, 60); // 60 seconds

  // 4. Apply hourly rate limit (max 5 per hour)
  await slidingWindowLimit(hourlyKey, 5, 3600);

  // generate new OTP
  const rawCode = crypto.randomInt(100000, 1000000).toString();
  const codeHash = await hashInput(rawCode);

  const expiryMinutes = Number(process.env.VERIFICATION_CODE_EXPIRY_MINUTES || 5);
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

  const otp = await prisma.otpVerification.create({
    data: { identifier, codeHash, expiresAt }
  });

  await sendOtpByIdentifier(parsed, rawCode);

  return { verificationId: otp.id };
};


// ----------------------------
// resendOtp(verificationId)
// ----------------------------
module.exports.resendOtp = async (verificationId) => {
  const otp = await prisma.otpVerification.findUnique({
    where: { id: verificationId }
  });

  if (!otp) {
    throw {
      status: 404,
      code: "OTP_NOT_FOUND",
      message: "درخواست کد تایید یافت نشد"
    };
  }

  const parsed = parseIdentifier(otp.identifier);

  if (parsed.type === "invalid") {
    throw {
      status: 400,
      code: "INVALID_IDENTIFIER_FORMAT",
      message: "فرمت شماره یا ایمیل معتبر نیست"
    };
  }

  const cooldownKey = `OTP:cooldown:${otp.identifier}`;
  const hourlyKey   = `OTP:hourly:${otp.identifier}`;

  // 3. Apply cooldown (no consecutive resends)
  await cooldown(cooldownKey, 60); // 60 seconds

  // 4. Apply hourly rate limit (max 5 per hour)
  await slidingWindowLimit(hourlyKey, 5, 3600);

  const rawCode = crypto.randomInt(100000, 1000000).toString();
  const codeHash = await hashInput(rawCode);

  const expiryMinutes = Number(process.env.VERIFICATION_CODE_EXPIRY_MINUTES || 5);
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

  await prisma.otpVerification.update({
    where: { id: verificationId },
    data: {
      codeHash,
      expiresAt
    }
  });

  await sendOtpByIdentifier(parsed, rawCode);

  return true;
};



module.exports.verifyOtp = async (verificationId, submittedCode, ip) => {
  // Per-IP throttle on verification attempts.
  if (ip) {
    await slidingWindowLimit(`verifyotp:ip:${ip}`, VERIFY_IP_MAX, VERIFY_IP_WINDOW);
  }

  const otp = await prisma.otpVerification.findUnique({
    where: { id: verificationId }
  });

  if (!otp) {
    throw {
      status: 400,
      code: "OTP_NOT_FOUND",
      message: "کد یافت نشد یا منقضی شده است"
    };
  }

  const attemptsKey = `otp:attempts:${verificationId}`;

  // Block (and invalidate the code) once too many wrong guesses have been made.
  if ((await getAttemptCount(attemptsKey)) >= MAX_VERIFY_ATTEMPTS) {
    await prisma.otpVerification.delete({ where: { id: verificationId } }).catch(() => {});
    await resetAttempts(attemptsKey);
    throw {
      status: 429,
      code: "TOO_MANY_ATTEMPTS",
      message: "تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفا کد جدید درخواست کنید."
    };
  }

  if (otp.expiresAt < new Date()) {
    throw {
      status: 400,
      code: "OTP_EXPIRED",
      message: "کد تایید منقضی شده است"
    };
  }

  const match = await compareInput(submittedCode, otp.codeHash);

  if (!match) {
    const attempts = await registerFailedAttempt(attemptsKey, VERIFY_ATTEMPT_WINDOW);
    if (attempts >= MAX_VERIFY_ATTEMPTS) {
      // Burn the code after the final failed attempt.
      await prisma.otpVerification.delete({ where: { id: verificationId } }).catch(() => {});
    }
    throw {
      status: 400,
      code: "OTP_INVALID",
      message: "کد صحیح نیست"
    };
  }

  // Successful verification — clear the failed-attempt counter.
  await resetAttempts(attemptsKey);

  // find user
  const parsed = parseIdentifier(otp.identifier);

  const where = parsed.email
    ? { email: parsed.email }
    : { phoneNumber: parsed.phoneNumber };

  const user = await prisma.user.findUnique({ where });

  if (!user || user.deletedAt) {
    throw {
      status: 404,
      code: "USER_NOT_FOUND",
      message: "کاربر یافت نشد"
    };
  }

  // delete otp after success
  await prisma.otpVerification.delete({
    where: { id: verificationId }
  });

  // issue tokens
  const { accessToken, refreshToken } = await tokenService.issueTokens(user.id);

  return {
    accessToken,
    refreshToken
  };
};
