const prisma = require("../../config/prisma");
const { parseIdentifier } = require("../../utils/identifier");
const { hashInput, compareInput } = require("../../utils/hashing");
const { sendOtpEmail } = require("../../utils/codeSend");
const tokenService = require("./token.service");
const {cooldown, slidingWindowLimit} = require("../../utils/rateLimiter.js")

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

  if (!user) {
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
  const rawCode = Math.floor(1000 + Math.random() * 9000).toString();
  const codeHash = await hashInput(rawCode);

  const expiresAt = new Date(
    Date.now() + process.env.VERIFICATION_CODE_EXPIRY_MINUTES * 60 * 1000
  );

  const otp = await prisma.otpVerification.create({
    data: { identifier, codeHash, expiresAt }
  });

  console.log("Verification code:", rawCode);
  if (parsed.email) {
    await sendOtpEmail( parsed.email,  rawCode);
  } else {
    console.log(`SMS OTP → ${parsed.phoneNumber}: ${rawCode}`);
  }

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

  const rawCode = Math.floor(1000 + Math.random() * 9000).toString();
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

  console.log("Verification code:", rawCode);

  if (parsed.email) {
    await sendOtpEmail( parsed.email, rawCode);
  } else {
    console.log(`Resent OTP for ${parsed.phoneNumber}: ${rawCode}`);
  }

  return true;
};



module.exports.verifyOtp = async (verificationId, submittedCode) => {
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

  if (otp.expiresAt < new Date()) {
    throw {
      status: 400,
      code: "OTP_EXPIRED",
      message: "کد تایید منقضی شده است"
    };
  }

  const match = await compareInput(submittedCode, otp.codeHash);

  if (!match) {
    throw {
      status: 400,
      code: "OTP_INVALID",
      message: "کد صحیح نیست"
    };
  }

  // find user
  const parsed = parseIdentifier(otp.identifier);

  const where = parsed.email
    ? { email: parsed.email }
    : { phoneNumber: parsed.phoneNumber };

  const user = await prisma.user.findUnique({ where });

  if (!user) {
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

  const { passwordHash, ...userSafe } = user;

  return {
    user: userSafe,
    accessToken,
    refreshToken
  };
};
