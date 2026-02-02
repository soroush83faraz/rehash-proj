const prisma = require("../../config/prisma.js");
const { hashInput, compareInput } = require("../../utils/hashing");
const tokenService = require("./token.service");
const { sendOtpByIdentifier } = require("./../../utils/codeSend.js");
const { parseIdentifier } = require("../../utils/identifier");
const {cooldown, slidingWindowLimit} = require("../../utils/rateLimiter.js")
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

  const { email, phoneNumber } = parsed;

  const existingUser = await checkExistingUser(email, phoneNumber);
  if (existingUser) {
    throw {
      status: 400,
      code: "ALREADY_REGISTERED",
      message: "کاربر با این مشخصات وجود دارد"
    };
  }

  const existingPending = await checkExistingPending(email, phoneNumber);
  if (existingPending) {
    throw {
      status: 400,
      code: "ALREADY_PENDING",
      message: "کاربر با این مشخصات در انتظار تایید است"
    };
  }

  const passwordHash = await hashInput(password);

  // generate initial code
  // const rawCode = Math.floor(1000 + Math.random() * 9000).toString();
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

  // console.log("Verification code:", rawCode);

  // if (email){
  //   console.log("123")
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

  const rawCode = Math.floor(1000 + Math.random() * 9000).toString();
  console.log("Verification code:", rawCode);

  const hashedCode = await hashInput(rawCode);
  const expiresAt = new Date(Date.now() + process.env.VERIFICATION_CODE_EXPIRY_MINUTES * 60 * 1000);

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
module.exports.verifyCode = async (pendingUserId, submittedCode) => {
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

  if (pending.expiresAt < new Date()) {
    throw {
      status: 400,
      code: "CODE_EXPIRED",
      message: "کد تایید منقضی شده است"
    };
  }

  const match = await compareInput(submittedCode, pending.verificationCode);
  if (!match) {
    throw {
      status: 400,
      code: "INVALID_CODE",
      message: "کد تایید اشتباه است"
    };
  }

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

  const { passwordHash, ...userSafe } = user;

  return { user: userSafe, accessToken, refreshToken };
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
module.exports.login = async ({ identifier, password }) => {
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
  if (!user) {
    throw {
      status: 400,
      code: "INVALID_CREDENTIALS",
      message: "نام کاربری یا رمز عبور اشتباه است"
    };
  }

  const valid = await compareInput(password, user.passwordHash);
  if (!valid) {
    throw {
      status: 400,
      code: "INVALID_CREDENTIALS",
      message: "نام کاربری یا رمز عبور اشتباه است"
    };
  }

  const { accessToken, refreshToken } = await tokenService.issueTokens(user.id);

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() }
  });

  const { passwordHash, ...userSafe } = user;

  return {
    message: "ورود موفق",
    user: userSafe,
    accessToken,
    refreshToken
  };
};

