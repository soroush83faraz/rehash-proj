const prisma = require("../../config/prisma.js");
const crypto = require("crypto");
const { hashInput, compareInput } = require("../../utils/hashing");
const tokenService = require("./token.service");
const { sendOtpByIdentifier } = require("./../../utils/codeSend.js");
const { parseIdentifier } = require("../../utils/identifier");
const { assertStrongPassword } = require("../../utils/password.js");
const {cooldown, slidingWindowLimit, registerFailedAttempt, getAttemptCount, resetAttempts} = require("../../utils/rateLimiter.js")

// Brute-force protection for verification + login.
const MAX_VERIFY_ATTEMPTS = 5;
const VERIFY_ATTEMPT_WINDOW = 15 * 60; // seconds the failed-attempt counter lives
const VERIFY_IP_MAX = 30;              // max verify attempts per IP per window
const VERIFY_IP_WINDOW = 15 * 60;      // seconds
const LOGIN_IP_MAX = 30;               // max login attempts per IP per window
const LOGIN_ID_MAX = 10;               // max login attempts per identifier per window
const LOGIN_WINDOW = 15 * 60;          // seconds
// Constant dummy hash so login timing/response does not reveal whether a user exists.
const DUMMY_PASSWORD_HASH = hashInput("invalid-account-timing-guard");
// --------------------------
// Helpers
// --------------------------

async function createUser(email, phoneNumber, passwordHash) {
  const user = await prisma.user.create({
    data: {
      email,
      phoneNumber,
      passwordHash
    }
  });

  await prisma.profile.create({
    data: {
      userId: user.id,
      firstName: "placeHolder",
      avatarUrl: "https://i.ibb.co/pSJGX2H/person.png"
    }
  });

  return user;
}

async function checkExistingUser(email, phoneNumber) {
  return prisma.user.findFirst({
    where: {
      OR: [
        email ? { email } : undefined,
        phoneNumber ? { phoneNumber } : undefined
      ].filter(Boolean)
    }
  });
}

async function checkExistingPending(email, phoneNumber) {
  return prisma.pendingUser.findFirst({
    where: {
      OR: [
        email ? { email } : undefined,
        phoneNumber ? { phoneNumber } : undefined
      ].filter(Boolean)
    }
  });
}

// --------------------------
// Lookup Identifier
// --------------------------
module.exports.lookupIdentifier = async (identifier) => {
  const parsed = parseIdentifier(identifier);
  if (parsed.type === "invalid") {
    throw {
      status: 400,
      code: "INVALID_IDENTIFIER_FORMAT",
      message: "فرمت شماره یا ایمیل معتبر نیست"
    };
  }

  const { email, phoneNumber } = parsed;

  const user = await checkExistingUser(email, phoneNumber);
  if (user) {
    return { exists: true, status: "active", source: "User" };
  }

  const pending = await checkExistingPending(email, phoneNumber);
  if (pending) {
    return { exists: true, status: "pending", source: "PendingUser" };
  }

  return { exists: false, status: "available", source: null };
};

// --------------------------
// Pending Register
// --------------------------
module.exports.createPendingUser = async (identifier, password) => {
  const parsed = parseIdentifier(identifier);

  if (parsed.type === "invalid") {
    throw {
      status: 400,
      code: "INVALID_IDENTIFIER_FORMAT",
      message: "فرمت شماره یا ایمیل معتبر نیست"
    };
  }

  // Enforce the password strength policy at registration (same as change).
  assertStrongPassword(password);

  const { email, phoneNumber } = parsed;

  const existingUser = await checkExistingUser(email, phoneNumber);
  if (existingUser) {
    throw {
      status: 400,
      code: "ALREADY_REGISTERED",
      message: "کاربر با این مشخصات وجود دارد"
    };
  }

  // Overwrite an UNVERIFIED pending registration instead of blocking it.
  // Previously a failed/timed-out OTP send left the email/phone stuck on
  // ALREADY_PENDING with no recovery path; deleting the stale row lets the
  // user retry registration immediately.
  const existingPending = await checkExistingPending(email, phoneNumber);
  if (existingPending) {
    await prisma.pendingUser.delete({ where: { id: existingPending.id } });
  }

  const passwordHash = await hashInput(password);

  // generate initial code
  // const rawCode = Math.floor(100000 + Math.random() * 900000).toString();
  // const hashedCode = await hashInput(rawCode);

  const expiresAt = new Date(Date.now() + 2 * 60 * 1000); // 10 min

  const pendingUser = await prisma.pendingUser.create({
    data: {
      email,
      phoneNumber,
      passwordHash,
      verificationCode: null,
      expiresAt
    }
  });

  // if (email){
  //   await sendOtpEmail(email, rawCode)
  // }
    

  return { pendingUserId: pendingUser.id };
};

// --------------------------
// Send Verification Code
// --------------------------
module.exports.sendVerificationCode = async (pendingUserId) => {
  const pending = await prisma.pendingUser.findUnique({
    where: { id: pendingUserId }
  });

  if (!pending) {
    throw {
      status: 404,
      code: "PENDING_NOT_FOUND",
      message: "کاربر در انتظار یافت نشد"
    };
  }

  const cooldownKey = `register:cooldown:${pendingUserId}`;
  const hourlyKey   = `register:hourly:${pendingUserId}`;

  // 3. Apply cooldown (no consecutive resends)
  await cooldown(cooldownKey, 60); // 30 seconds

  // 4. Apply hourly rate limit (max 5 per hour)
  await slidingWindowLimit(hourlyKey, 5, 3600);

  const rawCode = crypto.randomInt(100000, 1000000).toString();

  const hashedCode = await hashInput(rawCode);
  const expiryMinutes = Number(process.env.VERIFICATION_CODE_EXPIRY_MINUTES || 5);
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

  await prisma.pendingUser.update({
    where: { id: pendingUserId },
    data: {
      verificationCode: hashedCode,
      expiresAt
    }
  });

  const identifier = pending.email || pending.phoneNumber;

  const parsed = parseIdentifier(identifier);
  await sendOtpByIdentifier(parsed, rawCode);

  return true;
};

// --------------------------
// Verify Code → Register user
// --------------------------
module.exports.verifyCode = async (pendingUserId, submittedCode, ip) => {
  // Per-IP throttle on verification attempts.
  if (ip) {
    await slidingWindowLimit(`verifycode:ip:${ip}`, VERIFY_IP_MAX, VERIFY_IP_WINDOW);
  }

  const pending = await prisma.pendingUser.findUnique({
    where: { id: pendingUserId }
  });

  if (!pending) {
    throw {
      status: 404,
      code: "PENDING_NOT_FOUND",
      message: "کاربر در انتظار یافت نشد"
    };
  }

  if (!pending.verificationCode) {
    throw {
      status: 400,
      code: "NO_CODE",
      message: "کد تایید تولید نشده است"
    };
  }

  const attemptsKey = `pending:attempts:${pendingUserId}`;

  // Block (and invalidate the code) once too many wrong guesses have been made.
  if ((await getAttemptCount(attemptsKey)) >= MAX_VERIFY_ATTEMPTS) {
    await prisma.pendingUser.update({
      where: { id: pendingUserId },
      data: { verificationCode: null }
    }).catch(() => {});
    await resetAttempts(attemptsKey);
    throw {
      status: 429,
      code: "TOO_MANY_ATTEMPTS",
      message: "تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفا کد جدید درخواست کنید."
    };
  }

  if (pending.expiresAt < new Date()) {
    throw {
      status: 400,
      code: "CODE_EXPIRED",
      message: "کد تایید منقضی شده است"
    };
  }

  const match = await compareInput(submittedCode, pending.verificationCode);
  if (!match) {
    const attempts = await registerFailedAttempt(attemptsKey, VERIFY_ATTEMPT_WINDOW);
    if (attempts >= MAX_VERIFY_ATTEMPTS) {
      // Burn the code after the final failed attempt.
      await prisma.pendingUser.update({
        where: { id: pendingUserId },
        data: { verificationCode: null }
      }).catch(() => {});
    }
    throw {
      status: 400,
      code: "INVALID_CODE",
      message: "کد تایید اشتباه است"
    };
  }

  // Successful verification — clear the failed-attempt counter.
  await resetAttempts(attemptsKey);

  // create real user
  const user = await createUser(
    pending.email,
    pending.phoneNumber,
    pending.passwordHash
  );

  // issue tokens
  const { accessToken, refreshToken } = await tokenService.issueTokens(user.id);

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() }
  });

  await prisma.pendingUser.delete({ where: { id: pendingUserId } });

  return {accessToken, refreshToken };
};



// --------------------------
// Delete Pending User
// --------------------------
module.exports.pendingDelete = async (pendingUserId) => {
  const pending = await prisma.pendingUser.findUnique({
    where: { id: pendingUserId }
  });

  if (!pending) {
    throw {
      status: 404,
      code: "PENDING_NOT_FOUND",
      message: "کاربر در انتظار یافت نشد"
    };
  }

  await prisma.pendingUser.delete({
    where: { id: pendingUserId }
  });

  return { deleted: true };
};



// --------------------------
// Login
// --------------------------
module.exports.login = async ({ identifier, password, ip }) => {
  const parsed = parseIdentifier(identifier);

  if (parsed.type === "invalid") {
    throw {
      status: 400,
      code: "INVALID_IDENTIFIER_FORMAT",
      message: "فرمت شماره یا ایمیل معتبر نیست"
    };
  }

  const { email, phoneNumber } = parsed;

  // Rate limit brute force / credential stuffing (by IP and by identifier).
  // Applied to every attempt regardless of whether the account exists, so this
  // does not become an account-existence oracle.
  if (ip) {
    await slidingWindowLimit(`login:ip:${ip}`, LOGIN_IP_MAX, LOGIN_WINDOW);
  }
  await slidingWindowLimit(`login:id:${email || phoneNumber}`, LOGIN_ID_MAX, LOGIN_WINDOW);

  const user = await checkExistingUser(email, phoneNumber);

  // Soft-deleted accounts must not be able to log in — treat them as absent.
  const activeUser = user && !user.deletedAt ? user : null;

  // Always run a bcrypt comparison (against a dummy hash when the account is
  // missing/deleted) so response timing does not reveal whether it exists.
  const passwordHash = activeUser ? activeUser.passwordHash : DUMMY_PASSWORD_HASH;
  const valid = await compareInput(password, passwordHash);

  if (!activeUser || !valid) {
    throw {
      status: 400,
      code: "INVALID_CREDENTIALS",
      message: "نام کاربری یا رمز عبور اشتباه است"
    };
  }

  const { accessToken, refreshToken } = await tokenService.issueTokens(activeUser.id);

  await prisma.user.update({
    where: { id: activeUser.id },
    data: { lastLogin: new Date() }
  });

  return {
    message: "ورود موفق",
    accessToken,
    refreshToken
  };
};

