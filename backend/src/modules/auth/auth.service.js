const { PrismaClient } = require("@prisma/client");
const prisma = require("../../config/prisma");
const { hashPassword, comparePassword } = require("../../utils/hashing");
const { generateToken } = require("../../utils/jwt");
const { parseIdentifier } = require("../../utils/identifier.js");

module.exports.register = async (data) => {
  const { name, lastName, identifier, password } = data;

  const parsed = parseIdentifier(identifier)

  if (parsed.type == "invalid") {
    throw {
      status: 400,
      message: "Invalid number or email format",
    };
  };
   

  const {email, phoneNumber} = parsed;

  if (!email && !phoneNumber) {
    throw { status: 400, message: "Email or phone number is required" };
  }
 
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        email ? { email } : undefined,
        phoneNumber ? { phoneNumber } : undefined,
      ].filter(Boolean),
    },
  });

  if (existingUser) {
    throw { status: 400, message: "Email or phone number already in use" };
  }

  const user = await prisma.user.create({
    data: {
      email,
      phoneNumber,
      passwordHash: hashPassword(password)
    },
  });

  return user;
};

module.exports.login = async (data) => {
  const { identifier, password } = data;

  const parsed = parseIdentifier(identifier);

  if (parsed.type === "invalid") {
    throw { status: 400, message: "Invalid email or phone number format" };
  }

  const { email, phoneNumber } = parsed;

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        email ? { email } : undefined,
        phoneNumber ? { phoneNumber } : undefined,
      ].filter(Boolean),
    }
  });

  if (!user) {
    throw { status: 400, message: "Invalid credentials" };
  }

  const valid = comparePassword(password, user.passwordHash);
  if (!valid) {
    throw { status: 400, message: "Invalid credentials" };
  }

  const token = generateToken({ id: user.id });

  return {
    message: "Login successful",
    user,
    token
  };
};

