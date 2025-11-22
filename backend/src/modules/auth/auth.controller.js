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
    let { identifier, type } = req.body;

    // Basic input validation
    if (!identifier) {
      return next({
        status: 400,
        message: "identifier is required",
        isOtpError: true,
        code: "IDENTIFIER_REQUIRED"
      });
    }

    const parsed = parseIdentifier(identifier);

    if (parsed.type === "invalid") {
      return next({
        status: 400,
        message: "Invalid email or phone number format",
        isOtpError: true,
        code: "INVALID_IDENTIFIER"
      });
    }

    const { email, phoneNumber } = parsed;

    // Normalize OTP type
    if (!type) type = "LOGIN";
    type = String(type).toUpperCase();

    const allowedTypes = ["LOGIN", "EMAIL_VERIFY"];
    if (!allowedTypes.includes(type)) {
      return next({
        status: 400,
        message: "Invalid OTP type",
        isOtpError: true,
        code: "INVALID_OTP_TYPE"
      });
    }

    // Ensure user exists for the provided identifier
    const where = email ? { email } : { phoneNumber };

    const user = await prisma.user.findUnique({ where });

    if (!user) {
      return next({
        status: 404,
        message: "User not found",
        isOtpError: true,
        code: "USER_NOT_FOUND"
      });
    }

    const { otp, code } = await otpService.createOrReplaceOtp({
      identifier,
      userId: user.id,
      type
    });

    // Send OTP via the appropriate channel
    if (email) {
      await sendOtpEmail({ to: email, code });
    } else {
      // TODO: integrate real SMS provider
      console.log(`OTP (SMS) to ${phoneNumber}: ${code}`);
    }

    return res.json({ message: "OTP sent successfully" });
  } catch (err) {
    next(err);
  }
};


module.exports.verifyOtp = async (req, res, next) => {
  try {
    let { identifier, code, type } = req.body;

    // Basic input validation -> handled consistently with other modules
    if (!identifier || !code) {
      return next({
        status: 400,
        message: "identifier and code are required",
        isOtpError: true,
        code: "IDENTIFIER_AND_CODE_REQUIRED"
      });
    }

    const parsed = parseIdentifier(identifier);

    if (parsed.type === "invalid") {
      return next({
        status: 400,
        message: "Invalid email or phone number format",
        isOtpError: true,
        code: "INVALID_IDENTIFIER"
      });
    }

    const { email, phoneNumber } = parsed;

    // Normalize OTP type
    if (!type) type = "LOGIN";
    type = String(type).toUpperCase();

    const allowedTypes = ["LOGIN", "EMAIL_VERIFY"];
    if (!allowedTypes.includes(type)) {
      return next({
        status: 400,
        message: "Invalid OTP type",
        isOtpError: true,
        code: "INVALID_OTP_TYPE"
      });
    }

    const result = await otpService.verifyOtp({ identifier, code, type });

    // Map service-level result to standardized OTP errors
    if (!result.ok) {
      if (result.reason === "TOO_MANY_ATTEMPTS") {
        return next({
          status: 429,
          message: "Too many attempts. OTP locked.",
          isOtpError: true,
          code: "TOO_MANY_ATTEMPTS"
        });
      }

      if (result.reason === "INVALID_IDENTIFIER") {
        return next({
          status: 400,
          message: "Invalid email or phone number format",
          isOtpError: true,
          code: "INVALID_IDENTIFIER"
        });
      }

      if (result.reason === "IDENTIFIER_REQUIRED") {
        return next({
          status: 400,
          message: "identifier is required",
          isOtpError: true,
          code: "IDENTIFIER_REQUIRED"
        });
      }

      return next({
        status: 400,
        message: "Invalid or expired OTP",
        isOtpError: true,
        code: "INVALID_OR_EXPIRED"
      });
    }

    // Find the user by identifier
    const where = email ? { email } : { phoneNumber };

    const user = await prisma.user.findUnique({ where });

    if (!user) {
      return next({
        status: 404,
        message: "User not found",
        isOtpError: true,
        code: "USER_NOT_FOUND"
      });
    }

    // For EMAIL_VERIFY flow, mark email as verified
    if (type === "EMAIL_VERIFY" && email) {
      await prisma.user.update({
        where: { id: user.id },
        data: { isEmailVerified: true }
      });
    }

    // Issue access and refresh tokens for this user
    const { accessToken, refreshToken } = await tokenService.issueTokens(
      user.id
    );

    saveRefreshToken(res, refreshToken);

    const { passwordHash, ...userSafe } = user;

    // Successful response
    return res.json({
      message: "OTP verified successfully",
      user: userSafe,
      accessToken
    });
  } catch (err) {
    // Any unexpected error goes to the global error middleware
    next(err);
  }
};


