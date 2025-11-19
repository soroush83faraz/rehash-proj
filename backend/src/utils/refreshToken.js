const crypto = require("crypto")

module.exports.generateRefreshToken = () => {
    return crypto.randomBytes(48).toString("hex");
}