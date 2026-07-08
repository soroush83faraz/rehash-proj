const prisma = require('../../config/prisma.js');
const { computeEventState, MAX_DURATION_MIN, DEFAULT_DURATION_MS } = require("./event.utils.js");
const { Prisma } = require("@prisma/client");
const { evictUserFromChat, evictAllFromChat } = require("../../realtime/chat.publisher");

// Validate a mandatory event duration (minutes): positive integer, at most 24h.
function cleanDurationMinutes(value) {
  const minutes = Number(value);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_DURATION_MIN) {
    throw {
      status: 400,
      code: "BAD_DURATION",
      message: `مدت رویداد باید عددی بین ۱ دقیقه تا ۲۴ ساعت باشد`,
    };
  }
  return minutes;
}

async function setEventLocation(tx, eventId, lat, lng) {
  await tx.$executeRaw`
    UPDATE "Event"
    SET location = ST_SetSRID(
      ST_MakePoint(${lng}::float, ${lat}::float),
      4326
    )
    WHERE id = ${eventId}
  `;
}


module.exports.addEvent = async (data) => {
  const {
    hostId,
    activityId,
    name,
    description,
    latitude,
    longitude,
    startTime,
    maxParticipants,
    durationMinutes,
  } = data;

  // ---- Basic validations ----
  if (!hostId) throw { status: 400, code: "NO_HOST", message: "Host required." };
  if (!activityId) throw { status: 400, code: "NO_ACTIVITY", message: "Activity required." };

  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw { status: 400, code: "NO_COORDS", message: "Latitude and longitude required." };
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw { status: 400, code: "BAD_COORDS", message: "Invalid latitude/longitude range." };
  }

  const capacity = Number(maxParticipants);
  if (!Number.isInteger(capacity) || capacity <= 0) {
    throw { status: 400, code: "BAD_CAPACITY", message: "maxParticipants must be a positive integer." };
  }

  const now = new Date();
  const start = new Date(startTime);
  if (Number.isNaN(start.getTime()) || start <= now) {
    throw { status: 400, code: "INVALID_START", message: "Start time must be in the future." };
  }

  // ---- Mandatory duration (1 min .. 24h) -> derive endTime ----
  const durMin = cleanDurationMinutes(durationMinutes);
  const endTime = new Date(start.getTime() + durMin * 60000);

  return prisma.$transaction(async (tx) => {
    // ---- Verify host exists ----
    const host = await tx.user.findUnique({ where: { id: hostId }, select: { id: true } });
    if (!host) throw { status: 404, code: "HOST_NOT_FOUND", message: "Host user does not exist." };

    // ---- Verify activity exists ----
    const activity = await tx.activity.findUnique({ where: { id: activityId }, select: { id: true } });
    if (!activity) throw { status: 404, code: "ACTIVITY_NOT_FOUND", message: "Activity does not exist." };

    // ---- Create event (without location) ----
    const event = await tx.event.create({
      data: {
        hostId,
        activityId,
        name,
        description,
        startTime: start,
        endTime,
        maxParticipants: capacity, // <- use validated value
      },
    });

    // ---- Set PostGIS location (safe) ----
    // setEventLocation expects (lat, lng) — do NOT swap. (Passing (lng, lat)
    // stored the point transposed, so created events showed up in the wrong
    // spot on the map; the update path already calls it correctly.)
    await setEventLocation(tx, event.id, lat, lng);

    // ---- Create Chat ----
    const chat = await tx.chat.create({
      data: { eventId: event.id },
      select: { id: true },
    });

    // ---- Add Host to EventMember ----
    await tx.eventMember.create({
      data: {
        eventId: event.id,
        userId: hostId,
        role: "HOST",
        state: "ACTIVE",
        joinedAt: now,
      },
    });

    return { ...event, chatId: chat.id };
  });
};

module.exports.getEvent = async (eventId, userId) => {
  // 1) Fetch event + relations (ignore deleted)
  const event = await prisma.event.findFirst({
    where: { id: eventId, deletedAt: null },
    select: {
      id: true,
      name: true,
      createdAt: true,
      description: true,
      startTime: true,
      endTime: true,
      maxParticipants: true,
      hasEnded: true,

      activity: { select: { id: true, name: true, type: true } },
      host: { select: { id: true } },
      chat: { select: { id: true } },

      members: {
        where: { state: "ACTIVE" },
        select: {
          id: true,
          role: true,
          state: true,
          user: {
            select: {
              id: true, // include userId to avoid extra membership query if you want later
              profile: { select: { firstName: true, lastName: true, avatarUrl: true } },
            },
          },
        },
      },
    },
  });

  if (!event) {
    throw { status: 404, code: "EVENT_NOT_FOUND", message: "رویداد مورد نظر یافت نشد" };
  }

  // 2) Compute state (single source of truth)
  const state = computeEventState({
    startTime: event.startTime,
    endTime: event.endTime,
    hasEnded: event.hasEnded,
  });

  // 3) Extract lat/lng from PostGIS (safe queryRaw)
  const coords = await prisma.$queryRaw`
    SELECT
      ST_Y(location::geometry) AS latitude,
      ST_X(location::geometry) AS longitude
    FROM "Event"
    WHERE id = ${eventId}
  `;

  const latitude = coords?.[0]?.latitude ?? null;
  const longitude = coords?.[0]?.longitude ?? null;

  // 4) Participant count (ACTIVE)
  const participantCount = await prisma.eventMember.count({
    where: { eventId, state: "ACTIVE" },
  });

  // 5) Membership row (ACTIVE only)
  const membership = userId
    ? await prisma.eventMember.findUnique({
        where: { eventId_userId: { eventId, userId } },
        select: { state: true },
      })
    : null;

  const isHost = userId ? event.host.id === userId : false;
  const isMember = Boolean(membership && membership.state === "ACTIVE");

  // 6) Flatten members (keep current output)
  const members = event.members.map((m) => ({
    id: m.id,
    role: m.role,
    state: m.state,
    profile: m.user.profile,
  }));

  // 7) Removed members only for host
  let removedMembers;
  if (isHost) {
    const removed = await prisma.eventMember.findMany({
      where: { eventId, state: "REMOVED" },
      select: {
        id: true,
        role: true,
        state: true,
        user: {
          select: {
            profile: { select: { firstName: true, lastName: true, avatarUrl: true } },
          },
        },
      },
    });

    removedMembers = removed.map((m) => ({
      id: m.id,
      role: m.role,
      state: m.state,
      profile: m.user.profile,
    }));
  }

  return {
    id: event.id,
    name: event.name,
    createdAt: event.createdAt,
    description: event.description,
    startTime: event.startTime,
    endTime: event.endTime,
    maxParticipants: event.maxParticipants,
    participantCount,

    activity: event.activity,

    location: { latitude, longitude },

    state, // <-- required field
    hasEnded: event.hasEnded,

    members,
    ...(isHost ? { removedMembers } : {}),

    chatId: event.chat?.id || null,
    isHost,
    isMember,
  };
};


function clampInt(n, { min, max, fallback }) {
  if (n === undefined || n === null) return fallback;
  const x = Number(n);
  if (!Number.isFinite(x)) return fallback;
  const xi = Math.trunc(x);
  return Math.max(min, Math.min(max, xi));
}

function normalizeActivityIds(list) {
  if (!Array.isArray(list) || list.length === 0) return [];
  return list.map((x) => String(x)).filter(Boolean);
}

// Optional: if you still support states filtering, keep this.
// If you don't pass filter.states, it does nothing.
function normalizeStates(list) {
  const ALLOWED = new Set(["NOT_STARTED", "TAKING_PLACE", "ENDED"]);
  if (list == null) return null;
  if (!Array.isArray(list)) {
    throw { status: 400, code: "BAD_STATES", message: "filter.states must be an array." };
  }
  if (list.length === 0) return null;

  const norm = list.map((s) => String(s).toUpperCase().trim());
  for (const s of norm) {
    if (!ALLOWED.has(s)) throw { status: 400, code: "BAD_STATE", message: `Invalid state: ${s}` };
  }
  return [...new Set(norm)];
}


module.exports.searchEvents = async ({ userId, location, filter, pagination, fields }) => {
  // --------------------------------------------
  // Validate geo parameters
  // --------------------------------------------
  const { lat, long, dist } = location || {};

  const hasLocation =
  typeof lat === "number" &&
  typeof long === "number" &&
  typeof dist === "number";

  if (location && !hasLocation) {
    throw {
      status: 400,
      code: "BAD_LOCATION",
      message: "location.lat, location.long و location.dist باید عدد باشند."
    };
  }

  // Clamp the search radius so a huge value can't force an expensive scan.
  const MAX_SEARCH_DIST_M = Number(process.env.MAX_SEARCH_DIST_METERS || 200000);
  const distClamped = hasLocation
    ? Math.min(Math.max(Number(dist), 0), MAX_SEARCH_DIST_M)
    : null;

  // --------------------------------------------
  // Extract filters
  // --------------------------------------------
  const {
    activity = [],
    type = null,
    dateFrom = null,
    dateTo = null,
    excludePast = true,
    is_host = undefined,
    is_member = undefined,
    lifecycle = null, // "UPCOMING" | "ENDED" — server-side split for the My Events tabs
  } = filter || {};

  // Cap array inputs so a caller can't submit an unbounded IN list / projection.
  const MAX_ARRAY_INPUT = Number(process.env.MAX_ARRAY_INPUT || 50);
  if (Array.isArray(activity) && activity.length > MAX_ARRAY_INPUT) {
    throw { status: 400, code: "TOO_MANY_ACTIVITIES", message: `filter.activity is limited to ${MAX_ARRAY_INPUT} items.` };
  }
  if (Array.isArray(fields) && fields.length > MAX_ARRAY_INPUT) {
    throw { status: 400, code: "TOO_MANY_FIELDS", message: `fields is limited to ${MAX_ARRAY_INPUT} items.` };
  }

  // An event is ENDED when the host ended it or its (possibly-defaulted) end
  // boundary has passed. Mirrors computeEventState in SQL for independent,
  // correctly-ordered pagination per tab.
  // Static SQL fragment (no user input) reused in WHERE and lifecycle checks.
  const ENDED_EXPR = Prisma.sql`(e."hasEnded" = true OR COALESCE(e."endTime", e."startTime" + INTERVAL '3 hours') <= NOW())`;
  const lifecycleNorm =
    lifecycle == null ? null : String(lifecycle).toUpperCase().trim();
  if (lifecycleNorm && !["UPCOMING", "ENDED"].includes(lifecycleNorm)) {
    throw { status: 400, code: "BAD_LIFECYCLE", message: "filter.lifecycle must be UPCOMING or ENDED." };
  }

  // ---- Validate & normalize user-controlled filters (never interpolated raw) ----
  // dateFrom / dateTo must be valid dates.
  let fromDate = null;
  if (dateFrom != null) {
    fromDate = new Date(dateFrom);
    if (Number.isNaN(fromDate.getTime())) {
      throw { status: 400, code: "BAD_DATE_FROM", message: "filter.dateFrom must be a valid date." };
    }
  }
  let toDate = null;
  if (dateTo != null) {
    toDate = new Date(dateTo);
    if (Number.isNaN(toDate.getTime())) {
      throw { status: 400, code: "BAD_DATE_TO", message: "filter.dateTo must be a valid date." };
    }
  }

  // type must be a valid ActivityType enum value.
  let typeNorm = null;
  if (type != null && type !== "") {
    typeNorm = String(type).toUpperCase().trim();
    if (!["SPORTS", "FUN", "INTELLECTUAL"].includes(typeNorm)) {
      throw { status: 400, code: "BAD_TYPE", message: "filter.type must be one of SPORTS, FUN, INTELLECTUAL." };
    }
  }

  // activity[] must reference existing activity IDs.
  const activityIds = normalizeActivityIds(activity);
  if (activityIds.length > 0) {
    const known = await prisma.activity.findMany({
      where: { id: { in: activityIds } },
      select: { id: true },
    });
    if (known.length !== activityIds.length) {
      throw { status: 400, code: "BAD_ACTIVITY_IDS", message: "برخی فعالیت‌ها یافت نشد" };
    }
  }

  // Clamp pagination (limit 1..50; cursor is a non-negative offset).
  const limit = clampInt(pagination?.limit, { min: 1, max: 50, fallback: 20 });
  const cursor = clampInt(pagination?.cursor, { min: 0, max: Number.MAX_SAFE_INTEGER, fallback: 0 });

  // --------------------------------------------
  // Build WHERE clauses (parameterized Prisma.sql fragments — no raw interpolation)
  // --------------------------------------------
  const conditions = [];

  // GEO FILTER (lat/long/dist validated as numbers above)
  if (hasLocation) {
    conditions.push(Prisma.sql`
      ST_DWithin(
        e.location,
        ST_SetSRID(ST_MakePoint(${long}::float, ${lat}::float), 4326),
        ${distClamped}::float
      )
    `);
  }

  // Exclude events the user was removed from.
  conditions.push(Prisma.sql`
    NOT EXISTS (
      SELECT 1
      FROM "EventMember" m_removed
      WHERE m_removed."eventId" = e.id
        AND m_removed."userId" = ${userId}
        AND m_removed."state" = 'REMOVED'
    )
  `);

  // Lifecycle split (My Events tabs). Takes precedence over excludePast.
  if (lifecycleNorm === "UPCOMING") {
    conditions.push(Prisma.sql`NOT ${ENDED_EXPR}`);
  } else if (lifecycleNorm === "ENDED") {
    conditions.push(ENDED_EXPR);
  } else if (excludePast) {
    // Date filtering (only when not doing an explicit lifecycle split)
    conditions.push(Prisma.sql`e."startTime" >= NOW()`);
  }

  if (fromDate) {
    conditions.push(Prisma.sql`e."startTime" >= ${fromDate}`);
  }

  if (toDate) {
    conditions.push(Prisma.sql`e."startTime" <= ${toDate}`);
  }

  // no deleted event
  conditions.push(Prisma.sql`e."deletedAt" IS NULL`);

  // Activity + Type OR logic
  const activityOrType = [];

  if (activityIds.length > 0) {
    activityOrType.push(Prisma.sql`e."activityId" IN (${Prisma.join(activityIds)})`);
  }

  if (typeNorm) {
    activityOrType.push(Prisma.sql`a."type"::text = ${typeNorm}`);
  }

  if (activityOrType.length > 0) {
    conditions.push(Prisma.sql`(${Prisma.join(activityOrType, " OR ")})`);
  }

  // --------------------------------------------
  // Membership filter (true / false / undefined)
  // --------------------------------------------
  if (is_host === true) {
    // Only events where user is host (do NOT add is_member filters).
    conditions.push(Prisma.sql`e."hostId" = ${userId}`);
  } else if (is_member === true) {
    conditions.push(Prisma.sql`
      EXISTS (
        SELECT 1
        FROM "EventMember" m
        WHERE m."eventId" = e.id
          AND m."userId" = ${userId}
          AND m."state" = 'ACTIVE'
      )
    `);
  } else if (is_member === false) {
    conditions.push(Prisma.sql`
      NOT EXISTS (
        SELECT 1
        FROM "EventMember" m
        WHERE m."eventId" = e.id
          AND m."userId" = ${userId}
          AND m."state" = 'ACTIVE'
      )
    `);
  }

  const whereSql =
    conditions.length > 0
      ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
      : Prisma.empty;

  // Location SELECT columns (only when a geo anchor is provided).
  const locationSelect = hasLocation
    ? Prisma.sql`
        ST_Y(e.location) AS latitude,
        ST_X(e.location) AS longitude,
        ST_Distance(
          e.location,
          ST_SetSRID(ST_MakePoint(${long}::float, ${lat}::float), 4326)
        ) AS distance`
    : Prisma.sql`
        NULL AS latitude,
        NULL AS longitude,
        NULL AS distance`;

  // ORDER BY is chosen from a fixed set of static strings (no user input).
  const orderBySql = hasLocation
    ? Prisma.raw(`ORDER BY distance ASC`)
    : lifecycleNorm === "ENDED"
      ? Prisma.raw(`ORDER BY e."startTime" DESC`) // most-recently-ended first
      : Prisma.raw(`ORDER BY e."startTime" ASC`); // soonest-upcoming first

  // --------------------------------------------
  // SQL QUERY (fully parameterized)
  // --------------------------------------------
  let rows = await prisma.$queryRaw(Prisma.sql`
    SELECT
      e.id,
      e.name,
      e.description,
      e."startTime",
      e."endTime",
      e."hasEnded",
      e."maxParticipants",

      ${locationSelect},

      a.id AS "activityId",
      a.name AS "activityName",
      a.type AS "activityType",

      (e."hostId" = ${userId}) AS "isHost",

      (
        SELECT COUNT(*)::int
        FROM "EventMember" em
        WHERE em."eventId" = e.id
          AND em."state" = 'ACTIVE'
      ) AS "participantCount",

      EXISTS(
        SELECT 1
        FROM "EventMember" em2
        WHERE em2."eventId" = e.id
          AND em2."userId" = ${userId}
          AND em2."state" = 'ACTIVE'
      ) AS "isMember"

    FROM "Event" e
    LEFT JOIN "Activity" a ON a.id = e."activityId"

    ${whereSql}

    ${orderBySql}

    LIMIT ${limit} OFFSET ${cursor}
  `);


  // --------------------------------------------
  // Shape output (remove host ID)
  // --------------------------------------------
  rows = rows.map(r => {
   const date = r.startTime instanceof Date
     ? r.startTime
     : new Date(r.startTime);

   // Format as "YYYY-MM-DD HH:mm:ss"
   const iso = date.toISOString(); // 2027-01-01T12:00:00.000Z
   const formatted = iso.slice(0, 19).replace("T", " "); // 2027-01-01 12:00:00

   const endDate = r.endTime
     ? (r.endTime instanceof Date ? r.endTime : new Date(r.endTime))
     : null;
   const endFormatted = endDate
     ? endDate.toISOString().slice(0, 19).replace("T", " ")
     : null;

   // Computed lifecycle — same source of truth as getEvent.
   const state = computeEventState({
     startTime: date,
     endTime: endDate,
     hasEnded: r.hasEnded,
   });

   return {
     id: r.id,
     name: r.name,
     description: r.description,
     startTime: formatted,                // <-- use formatted string
     endTime: endFormatted,
     state,
     hasEnded: Boolean(r.hasEnded),
     participantCount: r.participantCount,
     maxParticipants: r.maxParticipants,

     location: {
       lat: r.latitude,
       long: r.longitude,
       distance: r.distance
     },

     activity: {
      id: r.activityId,
      name: r.activityName,
      type: r.activityType
    },

     isHost: r.isHost,
     isMember: r.isMember
   };
  });


  // --------------------------------------------
  // Field Projection
  // --------------------------------------------
  if (fields && Array.isArray(fields) && fields.length > 0) {
    return rows.map(row => {
      const filtered = {};
      for (const f of fields) {
        if (row[f] !== undefined) {
          filtered[f] = row[f];
        }
      }
      return filtered;
    });
  }

  return rows;
};


module.exports.joinEvent = async (eventId, userId) => {
  try {
    return await prisma.$transaction(async (tx) => {
      // 1. Lock the event row so concurrent joins serialize — this is what
      //    prevents two callers from both passing the capacity check and
      //    exceeding maxParticipants (the previous count-then-insert race).
      const locked = await tx.$queryRaw`
        SELECT id, "hostId", "startTime", "maxParticipants"
        FROM "Event"
        WHERE id = ${eventId} AND "deletedAt" IS NULL
        FOR UPDATE
      `;
      const event = locked?.[0];

      if (!event) {
        throw { status: 404, code: "EVENT_NOT_FOUND", message: "رویداد موردنظر پیدا نشد" };
      }

      // 2. Prevent joining after start
      if (new Date(event.startTime) <= new Date()) {
        throw { status: 400, code: "EVENT_STARTED", message: "زمان شروع رویداد گذشته" };
      }

      // 3. Existing membership? (decide before counting so we don't reject a re-join)
      const existing = await tx.eventMember.findUnique({
        where: { eventId_userId: { eventId, userId } },
      });

      if (existing) {
        if (existing.state === "REMOVED") {
          throw {
            status: 403,
            code: "REMOVED_FROM_EVENT",
            message: "شما از این رویداد حذف شده‌اید و نمی‌توانید دوباره عضو شوید",
          };
        }
        if (existing.state === "ACTIVE") {
          throw { status: 400, code: "ALREADY_JOINED", message: "شما در این رویداد حضور دارید" };
        }
      }

      // 4. Capacity check under the row lock (counts ACTIVE members).
      const participantCount = await tx.eventMember.count({
        where: { eventId, state: "ACTIVE" },
      });

      if (participantCount >= Number(event.maxParticipants)) {
        throw { status: 400, code: "EVENT_FULL", message: "ظرفیت رویداد تکمیل شده" };
      }

      // 5. Reactivate a LEFT membership, or create a new one.
      const member = existing
        ? await tx.eventMember.update({
            where: { eventId_userId: { eventId, userId } },
            data: {
              state: "ACTIVE",
              role: "PARTICIPANT",
              joinedAt: new Date(),
              leftAt: null,
              removedAt: null,
            },
          })
        : await tx.eventMember.create({
            data: {
              eventId,
              userId,
              state: "ACTIVE",
              role: "PARTICIPANT",
              joinedAt: new Date(),
            },
          });

      return { joined: true, id: member.id, participantCount: participantCount + 1 };
    });
  } catch (e) {
    // Concurrent duplicate join → unique (eventId,userId) violation → 409 (not 500).
    if (e && e.code === "P2002") {
      throw { status: 409, code: "ALREADY_JOINED", message: "شما در این رویداد حضور دارید" };
    }
    throw e;
  }
};

module.exports.updateEvent = async (eventId, userId, data) => {
  const {
    activityId,
    name,
    description,
    latitude,
    longitude,
    startTime,
    maxParticipants,
    durationMinutes
  } = data;

  // 1. Fetch event
  const event = await prisma.event.findUnique({
    where: { id: eventId }
  });

  if (!event) {
    throw { status: 404, code: "EVENT_NOT_FOUND", message: "رویداد یافت نشد" };
  }

  // 2. Authorization — only host can edit
  if (event.hostId !== userId) {
    throw { status: 403, code: "NOT_HOST", message: "فقط میزبان قادر به ویرایش رویداد است" };
  }

  // 2b. Cannot edit an ended event (would "un-end" it and hide its reviews)
  if (computeEventState(event) === "ENDED") {
    throw { status: 400, code: "EVENT_ENDED", message: "رویداد پایان یافته و قابل ویرایش نیست" };
  }

  // 3. Validate fields ONLY if provided
  if (maxParticipants !== undefined && maxParticipants <= 0) {
    throw { status: 400, code: "BAD_CAPACITY", message: "maxParticipants must be > 0." };
  }

  let start = null;
  if (startTime !== undefined) {
    start = new Date(startTime);
    if (isNaN(start.getTime()) || start < new Date()) {
      throw { status: 400, code: "INVALID_START", message: "Start time must be in the future." };
    }
  }

  let durMin;
  if (durationMinutes !== undefined) {
    durMin = cleanDurationMinutes(durationMinutes);
  }

  // 4. Validate activity if changed
  if (activityId) {
    const activity = await prisma.activity.findUnique({ where: { id: activityId } });
    if (!activity) {
      throw { status: 404, code: "ACTIVITY_NOT_FOUND", message: "Activity does not exist." };
    }
  }

  // 5. Build update data object
  const updateData = {};

  if (activityId !== undefined) updateData.activityId = activityId;
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (start !== null) updateData.startTime = start;
  if (maxParticipants !== undefined) updateData.maxParticipants = maxParticipants;

  // Recompute endTime when start or duration changes (parameterized — never via raw SQL).
  if (start !== null || durMin !== undefined) {
    const effStart = start ?? event.startTime;
    const priorDurationMs =
      (event.endTime ? event.endTime.getTime() : event.startTime.getTime() + DEFAULT_DURATION_MS) -
      event.startTime.getTime();
    const effDurationMs = durMin !== undefined ? durMin * 60000 : priorDurationMs;
    updateData.endTime = new Date(effStart.getTime() + effDurationMs);
  }

  // 6. Update event (excluding location)
  await prisma.event.update({
    where: { id: eventId },
    data: updateData
  });

  // 7. Update location if provided (parameterized via setEventLocation — never raw SQL)
  if (latitude !== undefined && longitude !== undefined) {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (
      !Number.isFinite(lat) || !Number.isFinite(lng) ||
      lat < -90 || lat > 90 || lng < -180 || lng > 180
    ) {
      throw { status: 400, code: "BAD_COORDS", message: "Invalid latitude/longitude range." };
    }
    await setEventLocation(prisma, eventId, lat, lng);
  }

  return { message: "رویداد با موفقیت ویرایش شد" };
};

module.exports.leaveEvent = async (eventId, userId) => {
  // 1) Ensure event exists
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, hostId: true, startTime: true, endTime: true, hasEnded: true },
  });

  if (!event) {
    throw { status: 404, code: 'EVENT_NOT_FOUND', message: 'رویداد یافت نشد' };
  }

  // 2) Host cannot leave their own event (you can change this rule later if you implement host transfer)
  if (event.hostId === userId) {
    throw { status: 403, code: 'HOST_CANNOT_LEAVE', message: 'میزبان نمی‌تواند از رویداد خودش خارج شود' };
  }

  // 2b) Once ended, the roster is locked — no leaving.
  if (computeEventState(event) === 'ENDED') {
    throw { status: 400, code: 'EVENT_ENDED', message: 'رویداد پایان یافته و امکان خروج وجود ندارد' };
  }

  // 3) Find membership row (it should exist even if LEFT/REMOVED from earlier)
  const member = await prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true, state: true },
  });

  if (!member) {
    throw { status: 404, code: 'MEMBERSHIP_NOT_FOUND', message: 'شما عضو این رویداد نیستید' };
  }

  // 4) REMOVED members cannot "leave"
  if (member.state === 'REMOVED') {
    throw { status: 403, code: 'REMOVED_FROM_EVENT', message: 'شما از این رویداد حذف شده‌اید' };
  }

  // 5) Idempotent: already LEFT
  if (member.state === 'LEFT') {
    return { message: 'شما قبلاً از رویداد خارج شده‌اید' };
  }

  // 6) ACTIVE -> LEFT
  await prisma.eventMember.update({
    where: { id: member.id },
    data: {
      state: 'LEFT',
      leftAt: new Date(),
      // keep removedAt untouched (should already be null in normal flow)
      removedAt: null,
    },
  });

  // Stop delivering realtime chat to a user who left this event.
  try {
    const chat = await prisma.chat.findUnique({ where: { eventId }, select: { id: true } });
    if (chat) await evictUserFromChat(chat.id, userId);
  } catch (_) { /* best-effort */ }

  return { message: 'با موفقیت از رویداد خارج شدید' };
};

module.exports.endEvent = async (eventId, userId) => {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw { status: 404, code: "EVENT_NOT_FOUND", message: "رویداد یافت نشد" };

  if (event.hostId !== userId) {
    throw { status: 403, code: "NOT_HOST", message: "فقط میزبان قادر به پایان دادن رویداد است" };
  }

  if (event.hasEnded) {
    return { message: "رویداد قبلاً پایان یافته است", hasEnded: true, state: "ENDED" };
  }

  await prisma.event.update({
    where: { id: eventId },
    data: { hasEnded: true},
  });

  // Event ended → chat is read-only; clear everyone out of the realtime room.
  try {
    const chat = await prisma.chat.findUnique({ where: { eventId }, select: { id: true } });
    if (chat) await evictAllFromChat(chat.id);
  } catch (_) { /* best-effort */ }

  return { message: "رویداد با موفقیت پایان یافت", hasEnded: true, state: "ENDED" };
};

// in event.service.js
module.exports.deleteEvent = async (eventId, userId) => {
  const event = await prisma.event.findFirst({
    where: { id: eventId, deletedAt: null },
    select: { id: true, hostId: true, startTime: true, deletedAt: true },
  });

  if (!event) {
    throw { status: 404, code: "EVENT_NOT_FOUND", message: "رویداد یافت نشد" };
  }

  // only host
  if (event.hostId !== userId) {
    throw { status: 403, code: "NOT_HOST", message: "فقط میزبان می‌تواند رویداد را حذف کند" };
  }

  // only before start time
  const now = new Date();
  if (event.startTime <= now) {
    throw { status: 400, code: "EVENT_ALREADY_STARTED", message: "بعد از شروع رویداد امکان حذف وجود ندارد" };
  }

  await prisma.event.update({
    where: { id: eventId },
    data: { deletedAt: now },
  });

  return { message: "رویداد با موفقیت حذف شد" };
};
