const jwt = require("jsonwebtoken");
const tokenExpireTime = "7d"

module.exports.generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: tokenExpireTime, 
  });
};

module.exports.verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null;
  }
};
