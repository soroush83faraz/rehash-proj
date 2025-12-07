const jwt = require("jsonwebtoken");

module.exports.generateAccessToken = (payload) => {
  const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: "120m", 
  });

  return accessToken
};

module.exports.verifyAccessToken= (token) => {
  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    return { ok: true, payload: decoded };
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return { ok: false, reason: "expired" };
    }
    return { ok: false, reason: "invalid" };
  }
}
