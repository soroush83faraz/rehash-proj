const prisma = require("../../config/prisma");
const { hashPassword, comparePassword } = require("../../utils/hashing");
const { generateToken } = require("../../utils/jwt");

module.exports.register = async (data) => {
  const {email, phoneNumber, password } = data;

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
      password: hashPassword(password),
    },
  });

  return user;
};


module.exports.login = async (data) => {
  const { identifier, password } = data;

  // identifier = email OR phoneNumber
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

  // Compare password
  const valid = comparePassword(password, user.password);
  if (!valid) {
    throw { status: 400, message: "Invalid credentials" };
  }

  // Generate token
  const token = generateToken({ id: user.id });

  return {
    message: "Login successful",
    user,
    token
  };
};
