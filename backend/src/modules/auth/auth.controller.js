const authService = require("./auth.service.js");
const tokenService = require("./token.service.js");
const prisma = require("../../config/prisma");
const otpService = require("./otp.service.js");
const { sendOtpEmail } = require("../../utils/email.js");
const { parseIdentifier } = require("../../utils/identifier.js");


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
    const { identifier } = req.body;

    // Basic input validation
    if (!identifier) {
      return next({
        status: 400,
        message: "identifier is required"
      });
    }

    const parsed = parseIdentifier(identifier);

    if (!parsed || parsed.type === "invalid") {
      return next({
        status: 400,
        message: "Invalid email or phone number format"
      });
    }

    const { email, phoneNumber } = parsed;

    // Ensure user exists
    const where = email ? { email } : { phoneNumber };
    const user = await prisma.user.findUnique({ where });

    if (!user) {
      return next({
        status: 404,
        message: "User not found"
      });
    }

    // Create / replace OTP (no type anymore)
    const { otp, code } = await otpService.createOrReplaceOtp({
      identifier,
      userId: user.id
    });

    // Send OTP via email or SMS
    if (email) {
      await sendOtpEmail({ to: email, code });
    } else {
      // Replace this with real SMS provider later
      console.log(`OTP (SMS) to ${phoneNumber}: ${code}`);
    }

    return res.json({ message: "OTP sent successfully" });
  } catch (err) {
    next(err);
  }
};




module.exports.verifyOtp = async (req, res, next) => {
  try {
    const { identifier, code } = req.body;

    // Basic input validation
    if (!identifier || !code) {
      return next({
        status: 400,
        message: "identifier and code are required"
      });
    }

    const parsed = parseIdentifier(identifier);

    if (!parsed || parsed.type === "invalid") {
      return next({
        status: 400,
        message: "Invalid email or phone number format"
      });
    }

    const { email, phoneNumber } = parsed;

    // Verify OTP (no type anymore)
    const result = await otpService.verifyOtp({ identifier, code });

    if (!result.ok) {
      // Map OTP service reasons to normal errors (global handler shape)
      if (result.reason === "INVALID_IDENTIFIER") {
        return next({
          status: 400,
          message: "Invalid identifier"
        });
      }

      if (result.reason === "OTP_NOT_FOUND") {
        return next({
          status: 400,
          message: "OTP not found or expired"
        });
      }

      if (result.reason === "OTP_EXPIRED") {
        return next({
          status: 400,
          message: "OTP has expired"
        });
      }

      if (result.reason === "TOO_MANY_ATTEMPTS") {
        return next({
          status: 429,
          message: "Too many attempts. OTP locked."
        });
      }

      if (result.reason === "INVALID_CODE") {
        return next({
          status: 400,
          message: "Invalid OTP code"
        });
      }

      // Fallback
      return next({
        status: result.status || 400,
        message: result.message || "OTP verification failed"
      });
    }

    // At this point OTP is valid – log the user in
    const where = email ? { email } : { phoneNumber };
    const user = await prisma.user.findUnique({ where });

    if (!user) {
      return next({
        status: 404,
        message: "User not found"
      });
    }

    const { accessToken, refreshToken } = await tokenService.issueTokens(
      user.id
    );

    // Save refresh token to cookie
    saveRefreshToken(res, refreshToken);

    // Remove sensitive fields
    const { password, passwordHash, ...userSafe } = user;

    return res.json({
      message: "OTP verified successfully",
      user: userSafe,
      accessToken
    });
  } catch (err) {
    next(err);
  }
};
