// Removable.
const { PrismaClient } = require("@prisma/client");

const prisma = require("../../config/prisma");
const { hashPassword, comparePassword } = require("../../utils/hashing");
const { generateAccessToken: generateToken } = require("../../utils/AccessToken.js");
const { parseIdentifier } = require("../../utils/identifier.js");
const tokenService = require("./token.service.js")

async function createUser(email, phoneNumber, password) {
  const user = await prisma.user.create({
    data: {
      email,
      phoneNumber,
      passwordHash: hashPassword(password)
    },
  });

  return user;
}

async function createProfile(firstName, lastName, userId) {
  const profile = await prisma.profile.create({
    data: {
      userId,
      firstName,
      lastName
    }
  });

  return profile;
}

async function checkExist(email, phoneNumber) {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        email ? { email } : undefined,
        phoneNumber ? { phoneNumber } : undefined,
      ].filter(Boolean),
    },
  });

  return existingUser;
}

module.exports.register = async (data) => {
  const { firstName, lastName, identifier, password } = data;

  const parsed = parseIdentifier(identifier);

  if (parsed.type === "invalid") {
    throw {
      status: 400,
      message: "Invalid number or email format",
    };
  }

  const { email, phoneNumber } = parsed;

  if (!email && !phoneNumber) {
    throw { status: 400, message: "Email or phone number is required" };
  }

  const existingUser = await checkExist(email, phoneNumber);
  if (existingUser) {
    throw { status: 400, message: "Email or phone number already in use" };
  }

  const result = await prisma.$transaction(async (tx) => {
    const user = await createUser(email, phoneNumber, password);
    const profile = await createProfile(firstName, lastName, user.id);
    return { user, profile };
  });

  return result;
};

async function getUser(email, phoneNumber) {
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        email ? { email } : undefined,
        phoneNumber ? { phoneNumber } : undefined,
      ].filter(Boolean),
    },
    include: {
      profile: false
    }
  });

  return user;
}

module.exports.login = async (data) => {
  const { identifier, password } = data;

  const parsed = parseIdentifier(identifier);

  if (parsed.type === "invalid") {
    throw { status: 400, message: "Invalid email or phone number format" };
  }

  const { email, phoneNumber } = parsed;

  const user = await getUser(email, phoneNumber);

  if (!user) {
    throw { status: 400, message: "Invalid credentials" };
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    throw { status: 400, message: "Invalid credentials" };
  }

  const {accessToken, refreshToken} = await tokenService.issueTokens((await user).id)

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

