const authService = require("./auth.service");
const tokenService = require("./token.service");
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

module.exports.checkExist = async (req, res, next) => {
  try {
    const { identifier } = req.body;
    const result = await authService.lookupIdentifier(identifier);
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

module.exports.pendingRegister = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;

    const { status } = await authService.lookupIdentifier(identifier);

    if (status === "active") {
      return res.status(400).json({ message: "Identifier already belongs to a registered user" });
    }

    if (status === "pending") {
      return res.status(400).json({ message: "Identifier is already in pending registration" });
    }

    const { pendingUserId } = await authService.createPendingUser(identifier, password);

    return res.status(200).json({
      message: "User is created in pending mode",
      pendingUserId
    });

  } catch (err) {
    next(err);
  }
};

module.exports.sendCode = async (req, res, next) => {
  try {
    const { pendingUserId } = req.body;
    await authService.sendVerificationCode(pendingUserId);
    return res.status(200).json({ message: "Verification code sent" });
  } catch (err) {
    next(err);
  }
};

module.exports.verifyCode = async (req, res, next) => {
  try {
    const { pendingUserId, code } = req.body;

    const { user, accessToken, refreshToken } =
      await authService.verifyCode(pendingUserId, code);

    saveRefreshToken(res, refreshToken);

    return res.status(200).json({
      message: "Registration successful",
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
