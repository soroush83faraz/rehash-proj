const prisma = require("../../config/prisma");
const { hashInput, compareInput } = require("../../utils/hashing.js");

// -------------------------------
// Get User
// -------------------------------
module.exports.getUser = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      phoneNumber: true
    }
  });

  if (!user) {
    throw {
      status: 404,
      code: "USER_NOT_FOUND",
      message: "کاربر یافت نشد"
    };
  }

  return user;
};

// -------------------------------
// Soft Delete User
// -------------------------------
module.exports.softDeleteUserService = async (userId) => {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() }
    });
  } catch (err) {
    if (err.code === "P2025") {
      throw {
        status: 404,
        code: "USER_NOT_FOUND",
        message: "کاربر یافت نشد"
      };
    }
    throw err; // fallback
  }
};

// -------------------------------
// Update Password
// -------------------------------
module.exports.updateUserPasswordService = async (userId, newPassword) => {
  if (!newPassword || typeof newPassword !== "string") {
    throw {
      status: 400,
      code: "INVALID_PASSWORD",
      message: "رمز عبور معتبر نیست"
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true }
  });

  if (!user) {
    throw {
      status: 404,
      code: "USER_NOT_FOUND",
      message: "کاربر یافت نشد"
    };
  }

  // Optional: block same password
  const sameAsOld = await compareInput(newPassword, user.passwordHash);
  if (sameAsOld) {
    throw {
      status: 400,
      code: "PASSWORD_REUSED",
      message: "رمز جدید نباید مشابه رمز قبلی باشد"
    };
  }

  const hashed = await hashInput(newPassword);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: hashed }
  });

  return true;
};
