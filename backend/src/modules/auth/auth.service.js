const prisma = require("../../config/prisma.js");
const { hashInput, compareInput } = require("../../utils/hashing");
const { parseIdentifier } = require("../../utils/identifier");
const tokenService = require("./token.service");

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
      avatarUrl: "https://ibb.co/4HP9NWb"
    }
  });

  return user;
}

async function checkExist(email, phoneNumber) {
  console.log(prisma)
  return prisma.user.findFirst({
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
    throw { status: 400, message: "Invalid email or phone format" };
  }

  const { email, phoneNumber } = parsed;

  const user = await checkExist(email, phoneNumber);
  if (user) return { exists: true, status: "active", source: "User" };

  const pending = await prisma.pendingUser.findFirst({
    where: {
      OR: [
        email ? { email } : undefined,
        phoneNumber ? { phoneNumber } : undefined
      ].filter(Boolean)
    }
  });

  if (pending) return { exists: true, status: "pending", source: "PendingUser" };

  return { exists: false, status: "available", source: null };
};

// --------------------------
// Pending Register
// --------------------------
module.exports.createPendingUser = async (identifier, password) => {
  const parsed = parseIdentifier(identifier);

  if (parsed.type === "invalid") {
    throw { status: 400, message: "Invalid email or phone number format" };
  }

  const { email, phoneNumber } = parsed;

  const passwordHash = await hashInput(password);

  // generate first code
  const code = Math.floor(1000 + Math.random() * 9000).toString();
  const hashedCode = hashInput(code);

  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  const pendingUser = await prisma.pendingUser.create({
    data: {
      email,
      phoneNumber,
      passwordHash,
      verificationCode: hashedCode,
      expiresAt
    }
  });

  return { pendingUserId: pendingUser.id };
};

// --------------------------
// Send Verification Code
// --------------------------
module.exports.sendVerificationCode = async (pendingUserId) => {
  const pending = await prisma.pendingUser.findUnique({ where: { id: pendingUserId } });

  if (!pending) throw { status: 404, message: "Pending user not found" };

  const code = Math.floor(1000 + Math.random() * 9000).toString();
  console.log(code)
  const hashed = hashInput(code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.pendingUser.update({
    where: { id: pendingUserId },
    data: {
      verificationCode: hashed,
      expiresAt
    }
  });

  // TODO: send raw code via SMS/email
};

// --------------------------
// Verify Code → Register user
// --------------------------
module.exports.verifyCode = async (pendingUserId, code) => {
  const pending = await prisma.pendingUser.findUnique({ where: { id: pendingUserId } });
  if (!pending) throw { status: 404, message: "Pending user not found" };

  if (!pending.verificationCode) {
    throw { status: 400, message: "No verification code generated" };
  }

  if (pending.expiresAt < new Date()) {
    throw { status: 400, message: "Verification code expired" };
  }

  if (!compareInput(code,pending.verificationCode)) {
    throw { status: 400, message: "Invalid verification code" };
  }

  const user = await createUser(pending.email, pending.phoneNumber, pending.passwordHash);

  const { accessToken, refreshToken } = await tokenService.issueTokens(user.id);

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() }
  });

  await prisma.pendingUser.delete({ where: { id: pendingUserId } });

  const { passwordHash, ...userWithoutPassword } = user;

  return { user: userWithoutPassword, accessToken, refreshToken };
};

// --------------------------
// Login
// --------------------------
module.exports.login = async ({ identifier, password }) => {
  const parsed = parseIdentifier(identifier);
  if (parsed.type === "invalid") throw { status: 400, message: "Invalid email or phone format" };

  const { email, phoneNumber } = parsed;

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        email ? { email } : undefined,
        phoneNumber ? { phoneNumber } : undefined
      ].filter(Boolean)
    }
  });

  if (!user) throw { status: 400, message: "Invalid credentials" };

  const valid = await compareInput(password, user.passwordHash);
  if (!valid) throw { status: 400, message: "Invalid credentials" };

  const { accessToken, refreshToken } = await tokenService.issueTokens(user.id);

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() }
  });

  const { passwordHash, ...userWithoutPassword } = user;

  return {
    message: "Login successful",
    user: userWithoutPassword,
    accessToken,
    refreshToken
  };
};
