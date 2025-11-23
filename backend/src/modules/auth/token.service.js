const prisma = require("../../config/prisma.js");
const { generateAccessToken } = require("../../utils/AccessToken.js");
const { generateRefreshToken } = require("../../utils/refreshToken.js");

// -----------------------------------------------------
// Issue new tokens
// -----------------------------------------------------
module.exports.issueTokens = async (userId) => {
  const accessToken = generateAccessToken({ userId });
  const refreshToken = generateRefreshToken();

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  await prisma.refreshToken.create({
    data: {
      userId,
      token: refreshToken,
      expiresAt
    }
  });

  return { accessToken, refreshToken };
};

// -----------------------------------------------------
// Rotate existing refresh token
// -----------------------------------------------------
module.exports.rotateRefreshToken = async (oldToken) => {
  const existing = await prisma.refreshToken.findUnique({
    where: { token: oldToken }
  });

  if (!existing) {
    throw {
      status: 401,
      code: "INVALID_REFRESH_TOKEN",
      message: "توکن رفرش نامعتبر است"
    };
  }

  if (existing.expiresAt < new Date()) {
    throw {
      status: 401,
      code: "REFRESH_TOKEN_EXPIRED",
      message: "توکن رفرش منقضی شده است"
    };
  }

  if (existing.revokedAt) {
    throw {
      status: 401,
      code: "REFRESH_TOKEN_REVOKED",
      message: "توکن رفرش از قبل استفاده یا باطل شده است"
    };
  }

  // revoke old token
  await prisma.refreshToken.update({
    where: { token: oldToken },
    data: { revokedAt: new Date() }
  });

  // issue new tokens
  const { accessToken, refreshToken } =
    await module.exports.issueTokens(existing.userId);

  return { accessToken, refreshToken };
};
