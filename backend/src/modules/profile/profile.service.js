const prisma = require("../../config/prisma");
const jalaali = require('jalaali-js')

function toDateOnly(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseBirthdate(value) {
  if (!value) return undefined;

  const parts = value.split(/[-/]/);

//   if (parts.length === 3 && Number(parts[0]) > 1500) {
//     const jy = Number(parts[0]);
//     const jm = Number(parts[1]);
//     const jd = Number(parts[2]);
//     const g = jalaali.toGregorian(jy, jm, jd);
//     return toDateOnly(new Date(g.gy, g.gm - 1, g.gd));
//   }

  const parsed = new Date(value);
  if (isNaN(parsed.getTime())) {
    throw { status: 400, message: "Invalid birthdate format" };
  }
  return toDateOnly(parsed);
}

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
  const allowed = ["MALE", "FEMALE", "OTHER"];
  if (data.gender && !allowed.includes(data.gender)) {
    throw { status: 400, message: "Invalid gender value" };
  }

  const birthdate = parseBirthdate(data.birthdate);

  return prisma.profile.update({
    where: { userId },
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      gender: data.gender,
      birthdate
    }
  });
};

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