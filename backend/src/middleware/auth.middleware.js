const { verifyAccessToken } = require("../utils/AccessToken");

module.exports.requireAuth = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ code: "MISSING_AUTH_HEADER", message: "Missing or malformed Authorization header" });
  }

  const token = header.split(" ")[1];
  const result = verifyAccessToken(token);
  
  console.log(token)
  if (!result.ok) {
    if (result.reason === "expired") {
      return res
        .status(401)
        .json({ code: "TOKEN_EXPIRED", message: "Access token expired" });
    }

    return res
      .status(401)
      .json({ code: "TOKEN_INVALID", message: "Access token invalid" });
  }

  req.user = { id: result.payload.userId };
  next();
};