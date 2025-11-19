const prisma = require("../../config/prisma.js");
const {generateAccessToken} = require("../../utils/AccessToken.js")
const {generateRefreshToken} = require("../../utils/refreshToken.js")


module.exports.issueTokens = async (userId) => {
    const accessToken = generateAccessToken({userId})
    const refreshToken = generateRefreshToken()

    //expires in 30 days
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

    await prisma.refreshToken.create({
        data: {
            userId,
            token: refreshToken,
            expiresAt
        }
    })
    
    return {accessToken, refreshToken}
}

