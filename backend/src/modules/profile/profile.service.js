const prisma = require("../../config/prisma");
const jalaali = require("jalaali-js");
const {groupActivitiesLikeActivitiesEndpoint} = require('../../utils/groupActivities.js');
const { getRuntime } = require("@prisma/client/runtime/library");
// ----------------------------
// Helpers
// ----------------------------

function toDateOnly(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseBirthdate(value) {
  if (!value) return undefined;

  const parsed = new Date(value);
  if (isNaN(parsed.getTime())) {
    throw {
      status: 400,
      code: "INVALID_BIRTHDATE",
      message: "فرمت تاریخ تولد معتبر نیست",
    };
  }

  const birthdate = toDateOnly(parsed);
  const today = toDateOnly(new Date());

  // 1) Prevent future birthdates
  if (birthdate > today) {
    throw {
      status: 400,
      code: "BIRTHDATE_IN_FUTURE",
      message: "تاریخ تولد نمی‌تواند بعد از امروز باشد",
    };
  }

  // 2) Prevent very old birthdates (example: older than 120 years)
  const min = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
  if (birthdate < min) {
    throw {
      status: 400,
      code: "BIRTHDATE_TOO_OLD",
      message: "تاریخ تولد وارد شده خیلی قدیمی است",
    };
  }

  return birthdate;
}


// ----------------------------
// Services
// ----------------------------

const getUserProfile = async (userId) => {
   const profile = await prisma.profile.findUnique({
    where: { userId },
    select: {
      firstName: true,
      lastName: true,
      nickname: true,
      birthdate: true,
      gender: true,
      avatarUrl: true,
      id: true // needed for favorites query
    }
  });

  if (!profile) {
    throw {
      status: 404,
      code: "PROFILE_NOT_FOUND",
      message: "پروفایل یافت نشد."
    };
  }
  const favorites = await prisma.favoriteActivity.findMany({
    where: { profileId: profile.id },
    select: {
      activity: {
        select: {
          id: true,
          name: true,
          type: true,
          showcaseImageUrl: true
        }
      }
    }
  });
  const favoriteActivities = groupActivitiesLikeActivitiesEndpoint(
    favorites.map((f) => f.activity)
  );

  const { id, ...rest } = profile;

    return {
    ...rest,
    favoriteActivities
  };
};

module.exports.getUserProfile = getUserProfile;
module.exports.getOtherUserProfile = async (memberId)=>{

  const member = await prisma.eventMember.findUnique({
    where:{id: memberId},
    select:{
      userId:true
    },
  });

  if(!member){
    throw{status:404, code:"MEMBER_NOT_FOUND", message:"عضو یافت نشد"};
  }

  return await getUserProfile(member.userId)
};

module.exports.updateUserProfile = async (userId, data) => {
  if (!data || typeof data !== 'object') {
    throw { status: 400, code: 'INVALID_BODY', message: 'بدنه درخواست معتبر نیست' };
  }

  const allowedGenders = ["MALE", "FEMALE", "OTHER"];

  if (data.gender && !allowedGenders.includes(data.gender)) {
    throw {
      status: 400,
      code: "INVALID_GENDER",
      message: "جنسیت وارد شده معتبر نیست"
    };
  }

  // Prisma ignores `undefined` fields, so partial updates are naturally supported.
  // We still parse/validate birthdate if provided.
  const birthdate = Object.prototype.hasOwnProperty.call(data, 'birthdate')
    ? parseBirthdate(data.birthdate)
    : undefined;

  // Prevent accidental null/empty writes for required fields
  if (Object.prototype.hasOwnProperty.call(data, 'firstName') && (data.firstName === null || data.firstName === '')) {
    throw { status: 400, code: 'INVALID_FIRSTNAME', message: 'نام معتبر نیست' };
  }

  return prisma.profile.update({
    where: { userId },
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      nickname: data.nickname,
      gender: data.gender,
      birthdate
    },
    select: {
      firstName: true,
      lastName: true,
      nickname: true,
      birthdate: true,
      avatarUrl: true,
      gender: true
    }
  });
};


module.exports.updateAvatar = async (userId, avatarUrl) => {
  return prisma.profile.update({
    where: { userId },
    data: { avatarUrl },
    select: {
      firstName: true,
      lastName: true,
      avatarUrl: true,
      birthdate: true,
      gender: true
    }
  });
};



module.exports.getFavoriteActivities = async (userId) => {
  const profile = await prisma.profile.findUnique({
    where : { userId },
    select: { id : true }
  }
  )
  if(!profile){
    throw{
      status: 404,
      code: "PROFILE_NOT_FOUND",
      message:"پروفایل یافت نشد."
    }
  }

  const favorites = await prisma.favoriteActivity.findMany({
    where: {profileId : profile.id},
    include:{
      activity:{
        select:{
          id: true,
          name: true,
          type: true,
          showcaseImageUrl: true
        }
      }
    }
  });

  return favorites.map((fav) => fav.activity);
};


module.exports.setFavoriteActivities = async (userId, activityIds) => {

  const profile = await prisma.profile.findUnique({
    where:{ userId },
    select:{
      id : true
    }
  });

  if(!profile){
    throw{status:404, code: "PROFILE_NOT_FOUND", message : "پروفایل کاربر یافت نشد"}
  }

  const uniqueIds = Array.from(new Set(activityIds || []));
  if (uniqueIds.length === 0) {
    // Just clear all favorites
    await prisma.favoriteActivity.deleteMany({
      where: { profileId: profile.id }
    });

    return [];
  }


  const activities = await prisma.activity.findMany({
    where:{id: {in: uniqueIds}},
    select:{
      id:true,
      name:true,
      type:true,
      showcaseImageUrl:true
    }
  });

  if (activities.length !== uniqueIds.length){
    throw{status:400, code:"INVALID-ACTIVITY-IDS", messsage:"برخی فعالیت ها یافت نشد"};
  }


  await prisma.$transaction(async (tx) => {
    await tx.favoriteActivity.deleteMany({
      where: { profileId: profile.id }
    });

    await tx.favoriteActivity.createMany({
      data: uniqueIds.map((activityId) => ({
        profileId: profile.id,
        activityId
      }))
    });
  });

  // Return the activities we just set
  return activities;

};