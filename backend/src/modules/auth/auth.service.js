const prisma = require("../../config/prisma");
const { hashPassword, comparePassword } = require("../../utils/hashing");
const { generateToken } = require("../../utils/jwt");

module.exports.register = async (data) => {
  const { name, lastName, email, phoneNumber, password } = data;

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email },
        { phoneNumber }
      ]
    }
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

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: identifier },
        { phoneNumber: identifier }
      ]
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
