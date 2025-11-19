const prisma = require("../../config/prisma.js");
const {generateAccessToken} = require("../../utils/AccessToken.js")
const {generateRefreshToken} = require("../../utils/refreshToken.js")


module.exports.issueTokens = async (userId) => {
    const accessToken = generateAccessToken({userId})
    const refreshToken = generateRefreshToken()

    //expires in 30 days
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

    await prisma.refreshToken.create({
        data: {
            userId,
            token: refreshToken,
            expiresAt
        }
    })
    
    return {accessToken, refreshToken}
}

module.exports.rotateRefreshToken = async (oldToken) => {
  // Find old token in DB
  const existing = await prisma.refreshToken.findUnique({
    where: { token: oldToken }
  });

  if (!existing) {
    throw { status: 401, message: "Invalid refresh token" };
  }

  // Check expiration
  if (existing.expiresAt < new Date()) {
    throw { status: 401, message: "Refresh token expired" };
  }

  // Check if revoked
  if (existing.revokedAt) {
    throw { status: 401, message: "Refresh token already used or revoked" };
  }

  // Revoke old refresh token
  await prisma.refreshToken.update({
    where: { token: oldToken },
    data: { revokedAt: new Date() }
  });

  // Issue new access + refresh
  const { accessToken, refreshToken } = await module.exports.issueTokens(
    existing.userId
  );

  return { accessToken, refreshToken };
};