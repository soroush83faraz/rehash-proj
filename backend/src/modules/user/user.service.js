const prisma = require("../../config/prisma");
const { hashInput, compareInput } = require("../../utils/hashing.js");
const { assertStrongPassword } = require("../../utils/password.js");
const tokenService = require("../auth/token.service.js");
const revocation = require("../../utils/revocation.js");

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
    // Kill all sessions so the account can't keep refreshing after deletion,
    // and immediately invalidate any outstanding access tokens (Redis).
    await tokenService.revokeAllForUser(userId);
    await revocation.revokeUser(userId);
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
module.exports.updateUserPasswordService = async (userId, currentPassword, newPassword) => {
  // Require the current password to authorize the change.
  if (!currentPassword || typeof currentPassword !== "string") {
    throw {
      status: 400,
      code: "MISSING_CURRENT_PASSWORD",
      message: "رمز عبور فعلی الزامی است"
    };
  }

  // Enforce the password strength policy on the new password.
  assertStrongPassword(newPassword);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true, deletedAt: true }
  });

  if (!user || user.deletedAt) {
    throw {
      status: 404,
      code: "USER_NOT_FOUND",
      message: "کاربر یافت نشد"
    };
  }

  // Verify the current password before allowing any change.
  const currentValid = await compareInput(currentPassword, user.passwordHash);
  if (!currentValid) {
    throw {
      status: 400,
      code: "INVALID_CURRENT_PASSWORD",
      message: "رمز عبور فعلی اشتباه است"
    };
  }

  // Block reusing the same password.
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

  // Invalidate all existing sessions after a successful password change:
  // revoke refresh tokens and mark outstanding access tokens revoked (Redis).
  await tokenService.revokeAllForUser(userId);
  await revocation.revokeUser(userId);

  return true;
};
