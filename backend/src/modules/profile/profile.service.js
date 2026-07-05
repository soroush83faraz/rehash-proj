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

// Coarse age (whole years) derived from a birthdate — used for PUBLIC profiles
// so other users never see an exact date of birth.
function computeAge(birthdate) {
  if (!birthdate) return null;
  const b = birthdate instanceof Date ? birthdate : new Date(birthdate);
  if (isNaN(b.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age >= 0 && age <= 120 ? age : null;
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

  const full = await getUserProfile(member.userId);
  // Public projection: strip exact PII (birthdate, gender). Expose only a coarse
  // age so viewers can't see someone's exact date of birth or gender.
  const { birthdate, gender, ...pub } = full;
  return { ...pub, age: computeAge(birthdate) };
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
  const MAX_FAVORITE_ACTIVITIES = Number(process.env.MAX_FAVORITE_ACTIVITIES || 100);
  if (uniqueIds.length > MAX_FAVORITE_ACTIVITIES) {
    throw { status: 400, code: "TOO_MANY_FAVORITES", message: `حداکثر ${MAX_FAVORITE_ACTIVITIES} فعالیت مجاز است` };
  }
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


// ==========================================================================
// Host trust / credibility read cluster
// Additive: aggregates over existing data only (no schema changes).
// ==========================================================================

async function resolveMemberUserId(memberId) {
  const member = await prisma.eventMember.findUnique({
    where: { id: memberId },
    select: { userId: true },
  });
  if (!member) {
    throw { status: 404, code: "MEMBER_NOT_FOUND", message: "عضو یافت نشد" };
  }
  return member.userId;
}

async function requireUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { createdAt: true, deletedAt: true },
  });
  if (!user || user.deletedAt) {
    throw { status: 404, code: "USER_NOT_FOUND", message: "کاربر یافت نشد" };
  }
  return user;
}

// Aggregate host-credibility summary for a user.
const getUserSummary = async (userId) => {
  const user = await requireUser(userId);

  const hostedEvents = await prisma.event.findMany({
    where: { hostId: userId, deletedAt: null },
    select: { id: true },
  });
  const hostedIds = hostedEvents.map((e) => e.id);

  const [eventsCompleted, ratingAgg, lastHosted] = await Promise.all([
    prisma.event.count({
      where: { hostId: userId, deletedAt: null, hasEnded: true },
    }),
    // Received rating: reviews on this host's events, written by *others* (drop self-reviews).
    prisma.eventReview.aggregate({
      _avg: { rating: true },
      _count: { rating: true },
      where: { userId: { not: userId }, event: { hostId: userId, deletedAt: null } },
    }),
    prisma.event.findFirst({
      where: { hostId: userId, deletedAt: null, hasEnded: true },
      orderBy: { startTime: "desc" },
      select: { startTime: true },
    }),
  ]);

  // Reach: distinct people who joined this host's events, and how many came back.
  let people = 0;
  let repeat = 0;
  if (hostedIds.length) {
    const grouped = await prisma.eventMember.groupBy({
      by: ["userId"],
      where: { eventId: { in: hostedIds }, userId: { not: userId } },
      _count: { eventId: true },
    });
    people = grouped.length;
    repeat = grouped.filter((g) => g._count.eventId > 1).length;
  }

  const count = ratingAgg._count.rating;
  const average =
    count > 0 && ratingAgg._avg.rating != null
      ? Math.round(Number(ratingAgg._avg.rating) * 10) / 10
      : null;

  return {
    rating: average == null ? null : { average, count },
    eventsHosted: hostedIds.length,
    eventsCompleted,
    memberSince: user.createdAt ? user.createdAt.toISOString() : null,
    lastHostedAt: lastHosted?.startTime ? lastHosted.startTime.toISOString() : null,
    reach: { people, repeat },
  };
};

// Paginated list of reviews a host has RECEIVED (written by others about their events).
const getUserReviews = async (userId, { cursor, limit } = {}) => {
  await requireUser(userId);

  const take = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 30);

  const rows = await prisma.eventReview.findMany({
    where: { userId: { not: userId }, event: { hostId: userId, deletedAt: null } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: take + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      rating: true,
      description: true,
      createdAt: true,
      event: { select: { name: true } },
      user: {
        select: {
          profile: {
            select: { firstName: true, lastName: true, nickname: true, avatarUrl: true },
          },
        },
      },
    },
  });

  const hasMore = rows.length > take;
  const page = hasMore ? rows.slice(0, take) : rows;
  const nextCursor = hasMore ? page[page.length - 1].id : null;

  return {
    reviews: page.map((r) => {
      const p = r.user?.profile || {};
      const fullName = `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim();
      return {
        id: r.id,
        rating: r.rating,
        description: r.description,
        createdAt: r.createdAt ? r.createdAt.toISOString() : null,
        eventName: r.event?.name ?? null,
        reviewer: {
          name: fullName || p.nickname || "کاربر",
          nickname: p.nickname ?? null,
          avatarUrl: p.avatarUrl ?? null,
        },
      };
    }),
    nextCursor,
  };
};

// Events a user hosts, split into upcoming (joinable) and past.
const getUserEvents = async (userId) => {
  await requireUser(userId);
  const now = new Date();

  const events = await prisma.event.findMany({
    where: { hostId: userId, deletedAt: null },
    orderBy: { startTime: "desc" },
    select: {
      id: true,
      name: true,
      startTime: true,
      hasEnded: true,
      maxParticipants: true,
      activity: { select: { id: true, name: true, type: true, showcaseImageUrl: true } },
    },
  });

  const ids = events.map((e) => e.id);
  const counts = ids.length
    ? await prisma.eventMember.groupBy({
        by: ["eventId"],
        where: { eventId: { in: ids }, state: "ACTIVE" },
        _count: { _all: true },
      })
    : [];
  const countMap = new Map(counts.map((c) => [c.eventId, c._count._all]));

  const shape = (e) => ({
    id: e.id,
    name: e.name,
    startTime: e.startTime ? e.startTime.toISOString() : null,
    hasEnded: e.hasEnded,
    maxParticipants: e.maxParticipants,
    participantCount: countMap.get(e.id) ?? 0,
    activity: e.activity
      ? {
          id: e.activity.id,
          name: e.activity.name,
          type: e.activity.type,
          showcaseImageUrl: e.activity.showcaseImageUrl,
        }
      : null,
  });

  const upcoming = [];
  const past = [];
  for (const e of events) {
    const isUpcoming = !e.hasEnded && e.startTime && new Date(e.startTime) >= now;
    if (isUpcoming) upcoming.push(shape(e));
    else past.push(shape(e));
  }
  upcoming.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  return { upcoming, past };
};

module.exports.getMySummary = (userId) => getUserSummary(userId);
module.exports.getMemberSummary = async (memberId) =>
  getUserSummary(await resolveMemberUserId(memberId));

module.exports.getMyReviews = (userId, query) => getUserReviews(userId, query);
module.exports.getMemberReviews = async (memberId, query) =>
  getUserReviews(await resolveMemberUserId(memberId), query);

module.exports.getMyEvents = (userId) => getUserEvents(userId);
module.exports.getMemberEvents = async (memberId) =>
  getUserEvents(await resolveMemberUserId(memberId));