const prisma = require("../../config/prisma");
const { hashPassword, comparePassword } = require("../../utils/hashing.js");

module.exports.getUser = (userId) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      phoneNumber: true
    }
  });
};

module.exports.deleteUser = (userId) => {
  return prisma.user.update({
    where: { id: userId },
    data: {
      deletedAt: new Date()
    }
  });
};

module.exports.checkUserPassword = async (userId, password) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true }
  });

  if (!user || !user.passwordHash) return false;

  return comparePassword(password, user.passwordHash);
};

module.exports.updateUserPassword = async (userId, newPassword) => {
  const hashed = hashPassword(newPassword);

  return prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: hashed
    }
  });
};
