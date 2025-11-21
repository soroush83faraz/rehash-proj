const prisma = require("../../config/prisma");

module.exports.getUserProfile = async (userId) => {
    const profile = await prisma.profile.findUnique({
        where: {
            userId,
        },
        select: {
            firstName : true,
            lastName : true,
            birthdate : true,
            avatarUrl : true
        }
    })

    return profile
}

module.exports.updateUserProfile = async (userId, data) => {
    return prisma.profile.update({
        where: {
            userId,
        },
        data
    })
}

module.exports.updateAvatar = async(userId, avatarUrl) => {
    return prisma.profile.update({
        where: {
            userId,
        },
        data: {
            avatarUrl
        }
    })
}