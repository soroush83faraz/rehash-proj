const { computeEventState } = require("./event.utils");
const prisma = require('../../config/prisma.js');

function cleanRating(x) {
  const n = Number(x);
  if (!Number.isInteger(n) || n < 1 || n > 5) {
    throw { status: 400, code: "BAD_RATING", message: "امتیاز باید عددی بین ۱ تا ۵ باشد" };
  }
  return n;
}

function cleanDescription(x) {
  if (x == null) return null;
  if (typeof x !== "string") {
    throw { status: 400, code: "BAD_DESCRIPTION", message: "description باید متن باشد" };
  }
  const t = x.trim();
  if (t.length > 1000) {
    throw { status: 400, code: "DESCRIPTION_TOO_LONG", message: "حداکثر طول توضیحات ۱۰۰۰ کاراکتر است" };
  }
  return t || null;
}

async function requireActiveMember(eventId, userId) {
  const m = await prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { state: true },
  });

  if (!m) throw { status: 403, code: "NOT_MEMBER", message: "شما عضو این رویداد نیستید" };
  if (m.state !== "ACTIVE") throw { status: 403, code: "REMOVED_FROM_EVENT", message: "شما از این رویداد حذف شده‌اید" };
  return m;
}

module.exports.createReview = async (eventId, userId, body) => {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw { status: 404, code: "EVENT_NOT_FOUND", message: "رویداد یافت نشد" };

  await requireActiveMember(eventId, userId);

  const state = computeEventState({ startTime: event.startTime, endTime: event.endTime, hasEnded: event.hasEnded });
  if (state !== "ENDED") {
    throw { status: 400, code: "EVENT_NOT_ENDED", message: "ثبت نظر فقط پس از پایان رویداد امکان‌پذیر است" };
  }

  const rating = cleanRating(body?.rating);
  const description = cleanDescription(body?.description);

  try {
    const review = await prisma.eventReview.create({
      data: { eventId, userId, rating, description },
      select: { id: true, rating: true, description: true, createdAt: true },
    });

    return { review };
  } catch (e) {
    // Prisma unique violation (eventId,userId)
    if (e && typeof e === "object" && e.code === "P2002") {
      throw { status: 409, code: "ALREADY_REVIEWED", message: "شما قبلاً برای این رویداد نظر ثبت کرده‌اید" };
    }
    throw e;
  }
};

module.exports.getReview = async (eventId, userId) => {
  // 1) Ensure event exists
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });

  if (!event) {
    throw { status: 404, code: "EVENT_NOT_FOUND", message: "رویداد یافت نشد" };
  }

  // 2) Only ACTIVE members can access reviews
  await requireActiveMember(eventId, userId);

  // 3) Fetch the requesting user's review (if exists)
  //    Return ONLY rating + description
  const review = await prisma.eventReview.findUnique({
    where: {
      eventId_userId: {
        eventId,
        userId,
      },
    },
    select: {
      rating: true,
      description: true,
    },
  });

  // 4) If no review exists yet, return null explicitly
  return { review: review || null };
};


module.exports.updateReview = async (eventId, userId, body) => {
  // 1) Ensure event exists
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, startTime: true, endTime: true, hasEnded: true },
  });

  if (!event) throw { status: 404, code: "EVENT_NOT_FOUND", message: "Event not found." };

  // 2) Must be ACTIVE member
  await requireActiveMember(eventId, userId);

  // 3) Must be ENDED
  const state = computeEventState({ startTime: event.startTime, endTime: event.endTime, hasEnded: event.hasEnded });
  if (state !== "ENDED") {
    throw { status: 400, code: "EVENT_NOT_ENDED", message: "You can update your review only after the event ends." };
  }

  // 4) Validate patch payload (at least one field must be provided)
  const rating = body?.rating ? cleanRating(body?.rating) : undefined;
  const description = body?.description ? cleanDescription(body?.description) : undefined;

  if (rating === undefined && description === undefined) {
    throw { status: 400, code: "EMPTY_PATCH", message: "Provide rating and/or description to update." };
  }

  // 5) Review must exist (because PATCH updates)
  const existing = await prisma.eventReview.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true },
  });

  if (!existing) {
    throw { status: 404, code: "REVIEW_NOT_FOUND", message: "You have not created a review for this event." };
  }

  // 6) Update only provided fields
  const data = {};
  if (rating !== undefined) data.rating = rating;
  if (description !== undefined) data.description = description;

  const updated = await prisma.eventReview.update({
    where: { eventId_userId: { eventId, userId } },
    data,
    select: { id: true, rating: true, description: true, createdAt: true },
  });

  return { review: updated };
};

/**
 * List ALL reviews for an event — public social proof.
 * NOT membership-gated: anyone who can see the event can read its reviews.
 * `isMine` flags the caller's own review so the UI can offer edit.
 */
module.exports.listReviews = async (eventId, userId) => {
  const event = await prisma.event.findFirst({
    where: { id: eventId, deletedAt: null },
    select: { id: true },
  });
  if (!event) throw { status: 404, code: "EVENT_NOT_FOUND", message: "رویداد یافت نشد" };

  const rows = await prisma.eventReview.findMany({
    where: { eventId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      rating: true,
      description: true,
      createdAt: true,
      userId: true,
      user: {
        select: {
          profile: { select: { firstName: true, lastName: true, avatarUrl: true } },
        },
      },
    },
  });

  const reviews = rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    description: r.description,
    createdAt: r.createdAt,
    profile: r.user?.profile ?? null,
    isMine: userId ? r.userId === userId : false,
  }));

  const count = reviews.length;
  const average = count > 0 ? reviews.reduce((s, r) => s + (r.rating || 0), 0) / count : 0;

  return { reviews, count, average };
};

/**
 * Delete the caller's OWN review for an event.
 * A review only exists after an event has ended (and an ended event can't be
 * un-ended), so no lifecycle gate is needed — the author can always remove it.
 */
module.exports.deleteReview = async (eventId, userId) => {
  const event = await prisma.event.findFirst({
    where: { id: eventId, deletedAt: null },
    select: { id: true },
  });
  if (!event) throw { status: 404, code: "EVENT_NOT_FOUND", message: "رویداد یافت نشد" };

  const existing = await prisma.eventReview.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true },
  });
  if (!existing) {
    throw { status: 404, code: "REVIEW_NOT_FOUND", message: "نظری برای حذف یافت نشد" };
  }

  await prisma.eventReview.delete({
    where: { eventId_userId: { eventId, userId } },
  });

  return { message: "نظر شما حذف شد" };
};
