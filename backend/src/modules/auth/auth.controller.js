const authService = require("./auth.service.js");
const tokenService = require("./token.service.js");
const prisma = require("../../config/prisma");
const otpService = require("./otp.service.js");
const { sendOtpEmail } = require("../../utils/email.js");


// helper to set cookie
function saveRefreshToken(res, refreshToken) {
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: false,     // change to true in production
    sameSite: "strict",
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  });
}

module.exports.register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    res.status(201).json({ message: "User registered successfully", user });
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

module.exports.sendOtp = async (req, res, next) => {
  try {
    let { email, type } = req.body;
    if (!email) return res.status(400).json({ message: "email is required" });
    if (!type) type = "LOGIN";
    type = String(type).toUpperCase();
    const allowedTypes = ["LOGIN", "EMAIL_VERIFY"];
    if (!allowedTypes.includes(type)) return res.status(400).json({ message: "Invalid OTP type" });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ message: "User not found" });

    const { otp, code } = await otpService.createOrReplaceOtp({
      email,
      userId: user.id,
      type
    });

    await sendOtpEmail({ to: email, code });

    return res.json({ message: "OTP sent successfully" });
  } catch (err) {
    next(err);
  }
};

module.exports.verifyOtp = async (req, res, next) => {
  try {
    let { email, code, type } = req.body;
    if (!email || !code) return res.status(400).json({ message: "email and code are required" });
    if (!type) type = "LOGIN";
    type = String(type).toUpperCase();
    const allowedTypes = ["LOGIN", "EMAIL_VERIFY"];
    if (!allowedTypes.includes(type)) return res.status(400).json({ message: "Invalid OTP type" });

    const result = await otpService.verifyOtp({ email, code, type });
    if (!result.ok) {
      if (result.reason === "TOO_MANY_ATTEMPTS") return res.status(429).json({ message: "Too many attempts. OTP locked." });
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (type === "EMAIL_VERIFY") {
      await prisma.user.update({
        where: { id: user.id },
        data: { isEmailVerified: true }
      });
    }

    const { accessToken, refreshToken } = await tokenService.issueTokens(user.id);
    saveRefreshToken(res, refreshToken);

    const { passwordHash, ...userSafe } = user;

    return res.json({
      message: "OTP verified successfully",
      user: userSafe,
      accessToken
    });
  } catch (err) {
    next(err);
  }
};

