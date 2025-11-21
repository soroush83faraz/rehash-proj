const authService = require("./auth.service.js");
const tokenService = require("./token.service.js");
const prisma = require("../../config/prisma");

// helper to set cookie
function saveRefreshToken(res, refreshToken) {
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: false,   
    sameSite: "strict",
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  });
}

module.exports.register = async (req, res, next) => {
  try {
    const {user, refreshToken, accessToken} = await authService.register(req.body);

    saveRefreshToken(res, refreshToken);

    return res.status(200).json({
      message: "Login successful",
      user,
      accessToken
    });

  } catch (err) {
    next(err);
  }
};

module.exports.login = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await authService.login(req.body);

    // set cookie
    saveRefreshToken(res, refreshToken);

    return res.status(200).json({
      message: "Login successful",
      user,
      accessToken
    });

  } catch (err) {
    next(err);
  }
};

module.exports.refresh = async (req, res, next) => {
  try {
    const oldRefreshToken = req.cookies.refreshToken;

    if (!oldRefreshToken) {
      return res.status(401).json({ message: "No refresh token provided" });
    }

    const { accessToken, refreshToken: newRefreshToken } =
      await tokenService.rotateRefreshToken(oldRefreshToken);

    // overwrite cookie with new token
    saveRefreshToken(res, newRefreshToken);

    return res.json({ accessToken });

  } catch (err) {
    next(err);
  }
};

module.exports.logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: { token: refreshToken },
        data: { revokedAt: new Date() }
      });
    }

    // Clear cookie
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: false,
      sameSite: "strict"
    });

    return res.json({ message: "Logged out successfully" });

  } catch (err) {
    next(err);
  }
};

