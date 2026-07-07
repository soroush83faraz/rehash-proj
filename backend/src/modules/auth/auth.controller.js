const authService = require("./auth.service");
const tokenService = require("./token.service");
const prisma = require("../../config/prisma");
const otpService = require("./otp.service.js");

// helper to set cookie
function saveRefreshToken(res, refreshToken) {
  // Clear any legacy HOST-ONLY refreshToken (set before COOKIE_DOMAIN existed).
  // Otherwise the browser sends both it and the domain-scoped cookie below, and
  // the server may read the stale one — breaking refresh. Different scope from
  // the domain cookie, so this only removes the leftover; no-op if absent.
  if (process.env.COOKIE_DOMAIN) {
    res.clearCookie("refreshToken", { path: "/" });
  }
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    // Scope the cookie to a shared parent domain (e.g. .example.nip.io) when the
    // frontend and API live on sibling subdomains, so the frontend's SSR
    // middleware can read it. Unset => host-only (default, local dev).
    domain: process.env.COOKIE_DOMAIN || undefined,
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

    const { pendingUserId } = await authService.createPendingUser(identifier, password);

    return res.status(200).json({
      message: "کاربر در انتظار تایید",
      pendingUserId
    });
  } catch (err) {
    next(err);
  }

};

module.exports.pendingDelete = async (req, res, next) => {
  try {
    const { pendingUserId } = req.body;

    const deleted = (await authService.pendingDelete(pendingUserId)).deleted;

    return res.status(200).json({
      message: "کاربری از حالت انتظار خارج شد",
      deleted
    });

  } catch (err) {
    next(err);
  }
};

module.exports.sendCode = async (req, res, next) => {
  try {
    const { pendingUserId } = req.body;
    await authService.sendVerificationCode(pendingUserId);
    return res.status(200).json({ message: "کد تایید ارسال شد" });
  } catch (err) {
    next(err);
  }
};

module.exports.verifyCode = async (req, res, next) => {
  try {
    const { pendingUserId, code } = req.body;

    const {accessToken, refreshToken } =
      await authService.verifyCode(pendingUserId, code, req.ip);

    saveRefreshToken(res, refreshToken);

    return res.status(200).json({
      message: "ثبت نام با موفقیت انجام شد",
      accessToken
    });

  } catch (err) {
    next(err);
  }
};

module.exports.login = async (req, res, next) => {
  try {
    const {accessToken, refreshToken } = await authService.login({ ...req.body, ip: req.ip });
    saveRefreshToken(res, refreshToken);

    return res.status(200).json({
      message: "Login successful",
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
      throw { status: 401, code: "NO_REFRESH_TOKEN", message: "No refresh token provided" }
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
      // Tokens are stored hashed; revoke by hashing the presented value.
      await tokenService.revokeRefreshToken(refreshToken);
    }

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      // Must match the domain used when setting it, or logout won't clear it.
      domain: process.env.COOKIE_DOMAIN || undefined
    });

    return res.json({ message: "خروج موفق از حساب کاربری" });

  } catch (err) {
    next(err);
  }
};

module.exports.sendOtp = async (req, res, next) => {
  try {
    const { identifier } = req.body;

    const { verificationId } = await otpService.sendOtp(identifier);

    return res.status(200).json({
      message: "کد تایید ارسال شد",
      verificationId
    });

  } catch (err) {
    next(err);
  }
};

module.exports.resendOtp = async (req, res, next) => {
  try {
    const { verificationId } = req.body;

    await otpService.resendOtp(verificationId);

    return res.status(200).json({
      message: "کد تایید مجددا ارسال شد"
    });

  } catch (err) {
    next(err);
  }
};



module.exports.verifyOtp = async (req, res, next) => {
  try {
    const { verificationId, code } = req.body;

    const {accessToken, refreshToken } =
      await otpService.verifyOtp(verificationId, code, req.ip);

    saveRefreshToken(res, refreshToken);

    return res.json({
      message: "ورود با کد تایید موفقیت‌آمیز بود",
      accessToken
    });

  } catch (err) {
    next(err);
  }
};
