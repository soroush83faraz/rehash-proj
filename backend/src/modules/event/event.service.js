const prisma = require('../../config/prisma.js');
const { computeEventState } = require("./event.utils.js");

module.exports.addEvent = async (data) => {
    const {
        hostId,
        activityId,
        name,
        description,
        latitude,
        longitude,
        startTime,
        maxParticipants
    } = data;

    // ---- Basic validations ----
    if (!hostId) throw { status: 400, code: 'NO_HOST', message: 'Host required.' };
    if (!activityId) throw { status: 400, code: 'NO_ACTIVITY', message: 'Activity required.' };
    if (!latitude || !longitude)
        throw { status: 400, code: 'NO_COORDS', message: 'Latitude and longitude required.' };
    if (maxParticipants <= 0)
        throw { status: 400, code: 'BAD_CAPACITY', message: 'maxParticipants must be > 0.' };

    const start = new Date(startTime);
    if (isNaN(start.getTime()) || start < new Date())
        throw { status: 400, code: 'INVALID_START', message: 'Start time must be in the future.' };

    // ---- Verify host exists ----
    const host = await prisma.user.findUnique({ where: { id: hostId } });
    if (!host) {
        throw { status: 404, code: 'HOST_NOT_FOUND', message: 'Host user does not exist.' };
    }

    // ---- Verify activity exists ----
    const activity = await prisma.activity.findUnique({ where: { id: activityId } });
    if (!activity) {
        throw { status: 404, code: 'ACTIVITY_NOT_FOUND', message: 'Activity does not exist.' };
    }

    // ---- Create event (without location) ----
    const event = await prisma.event.create({
        data: {
            hostId,
            activityId,
            name,
            description,
            startTime: start,
            maxParticipants
        }
    });

    // ---- Set PostGIS location using raw SQL ----
    // POINT(lon lat) order is required.
    await prisma.$executeRawUnsafe(
      `
      UPDATE "Event"
      SET location = extensions.ST_SetSRID(
          extensions.ST_MakePoint($1::float, $2::float),
          4326
      )
      WHERE id = $3
      `,
      longitude,
      latitude,
      event.id
    );

    // ---- Create Chat ----
    const chat = await prisma.chat.create({
        data: { eventId: event.id }
    });

    // ---- Add Host to EventMember ----
    await prisma.eventMember.create({
        data: {
            eventId: event.id,
            userId: hostId,
            role: "HOST",
            state: "ACTIVE",
            joinedAt: new Date()
        }
    });

    return {
        ...event,
        chatId: chat.id
    };
};


module.exports.getEvent = async (eventId, userId) => {
    // 1) Fetch event + host + activity + chat
    const event = await prisma.event.findFirst({
      where: {
        id: eventId
      },
      include: {
        activity: {
          select: {
            id: true,
            name: true,
            type:true
          }
        },
        host: {
          select: {
            id: true
          }
        },
        chat: {
          select: {
            id: true
          }
        },
        members: {
          select: {
            id: true,
            role: true,
            state: true,
            user: {
              select: {
                profile: {
                  select: {
                    firstName: true,
                    lastName: true,
                    avatarUrl: true
                  }
                }
              }
            }
          }
        }  
      }
    });

    if (!event) {
        throw {
            status: 404,
            code: 'EVENT_NOT_FOUND',
            message: 'رویداد مورد نظر یافت نشد'
        };
    }

    const eventState = computeEventState({
      startTime: event.startTime,
      hasEnded: event.hasEnded,
    });

    if (event.state !== eventState) {
      await prisma.event.update({
        where: { id: eventId },
        data: { state: eventState },
      });
    }



    // 2) Extract lat/lng from PostGIS
    const coords = await prisma.$queryRawUnsafe(
        `
        SELECT 
            extensions.ST_Y(location::extensions.geometry) AS latitude,
            extensions.ST_X(location::extensions.geometry) AS longitude
        FROM "Event"
        WHERE id = $1
        `,
        eventId
    );

    const { latitude, longitude } = coords[0];

    // 3) Participant count
    const participantCount = await prisma.eventMember.count({
        where: { 
          eventId,
          state : "ACTIVE"
         }
    });

    // 4) Check membership using findUnique + manual REMOVED filter
    const membership = await prisma.eventMember.findUnique({
        where: {
          eventId_userId: {
          eventId,
          userId,
            },
          },
    });

    // 5) flatten the members
    const members = event.members.map(m => ({
      id: m.id,
      role: m.role,
      state: m.state,
      profile: m.user.profile   // <-- flatten user.profile
    }));

    // If membership exists but is REMOVED, treat it as "no active membership"
    const activeMembership = membership && membership.state === 'ACTIVE' ? membership : null;
    
    const isHost = event.host.id === userId;
    let removedMembers;
    if (isHost) {
      const removed = await prisma.eventMember.findMany({
        where: { eventId, state: "REMOVED" },
        select: {
          id: true,
          role: true, // will be "REMOVED"
          user: {
            select: {
              profile: {
                select: {
                  firstName: true,
                  lastName: true,
                  avatarUrl: true,
                },
              },
            },
          },
        },
        // orderBy: { createdAt: "desc" }, // remove if you don't have createdAt on EventMember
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
        maxParticipants: event.maxParticipants,
        participantCount,

        activity:event.activity,

        location: {
            latitude,
            longitude
        },
        
        state: eventState,

        members,
        ...(isHost ? { removedMembers } : {}),

        chatId: event.chat?.id || null,
        isHost: event.host.id == userId,
        isMember: Boolean(activeMembership)
    };
};



function normalizeStates(list) {
  const ALLOWED_STATES = new Set(["NOT_STARTED", "TAKING_PLACE", "ENDED"]);
  
  if (list == null) return null; // means "no filtering"

  if (!Array.isArray(list)) {
    throw { status: 400, code: "BAD_STATES", message: "filter.states must be an array." };
  }

  if (list.length === 0) return null; // empty list => treat as no filtering

  const norm = list.map((s) => String(s).toUpperCase().trim());
  for (const s of norm) {
    if (!ALLOWED_STATES.has(s)) {
      throw { status: 400, code: "BAD_STATE", message: `Invalid state: ${s}` };
    }
  }

  // dedupe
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
    states = undefined,  
  } = filter || {};
  
  const { cursor = 0, limit = 20 } = pagination || {};
  
  const wantedStates = normalizeStates(states);
  
  // --------------------------------------------
  // Build WHERE clauses
  // --------------------------------------------
  let whereClauses = [];

  // GEO FILTER
  if (hasLocation) {
    whereClauses.push(`
      extensions.ST_DWithin(
        e.location,
        extensions.ST_SetSRID(
          extensions.ST_MakePoint(${long}::float, ${lat}::float),
          4326
        ),
        ${dist}::float
      )
    `);
  }

  whereClauses.push(`
    NOT EXISTS (
      SELECT 1
      FROM "EventMember" m_removed
      WHERE m_removed."eventId" = e.id
        AND m_removed."userId" = '${userId}'
        AND m_removed."state" = 'REMOVED'
    )
    `);
    
  // Date filtering
  if (excludePast && !wantedStates) {
    whereClauses.push(`e."startTime" >= NOW()`);
  }

  if (dateFrom) {
    whereClauses.push(`e."startTime" >= '${dateFrom}'`);
  }

  if (dateTo) {
    whereClauses.push(`e."startTime" <= '${dateTo}'`);
  }

  // Activity + Type OR logic
  let activityOrType = [];

  if (Array.isArray(activity) && activity.length > 0) {
    const list = activity.map(a => `'${a}'`).join(",");
    activityOrType.push(`e."activityId" IN (${list})`);
  }

  if (type) {
    activityOrType.push(`a."type" = '${type}'`);
  }

  if (activityOrType.length > 0) {
    whereClauses.push(`(${activityOrType.join(" OR ")})`);
  }

  // --------------------------------------------
  // NEW: Membership filter (true / false / undefined)
  // --------------------------------------------

  if (is_host === true) {
    // Only events where user is host
    whereClauses.push(`e."hostId" = '${userId}'`);
    
    // Do NOT add is_member filters when is_host=true
  } else {
    // For is_host=false or is_host=undefined => only look at is_member rules
  
    if (is_member === true) {
      whereClauses.push(`
        EXISTS (
          SELECT 1 
          FROM "EventMember" m
          WHERE m."eventId" = e.id
            AND m."userId" = '${userId}'
            AND m."state" = 'ACTIVE'
        )
      `);
    } else if (is_member === false) {
      whereClauses.push(`
        NOT EXISTS (
          SELECT 1 
          FROM "EventMember" m
          WHERE m."eventId" = e.id
            AND m."userId" = '${userId}'
            AND m."state" = 'ACTIVE'
        )
      `);
    }
  }


  if (wantedStates) {
    const list = wantedStates.map((s) => `'${s}'`).join(",");

    whereClauses.push(`
      (
        CASE
          WHEN e."hasEnded" = true THEN 'ENDED'
          WHEN NOW() <= e."startTime" THEN 'NOT_STARTED'
          ELSE 'TAKING_PLACE'
        END
      ) IN (${list})
    `);
  }

  
  const WHERE_SQL =
    whereClauses.length > 0
      ? "WHERE " + whereClauses.join(" AND ")
      : "";


  // --------------------------------------------
  // SQL QUERY
  // --------------------------------------------
  let rows = await prisma.$queryRawUnsafe(`
    SELECT
      e.id,
      e.name,
      e.description,
      e."startTime",
      e."maxParticipants",

      e."hasEnded" AS "hasEnded",

      CASE
        WHEN e."hasEnded" = true THEN 'ENDED'
        WHEN NOW() <= e."startTime" THEN 'NOT_STARTED'
        ELSE 'TAKING_PLACE'
      END AS "state",


      ${hasLocation ? `
        extensions.ST_Y(e.location) AS latitude,
        extensions.ST_X(e.location) AS longitude,
        extensions.ST_Distance(
          e.location,
          extensions.ST_SetSRID(
            extensions.ST_MakePoint(${long}::float, ${lat}::float),
            4326
          )
        ) AS distance
      ` : `
        NULL AS latitude,
        NULL AS longitude,
        NULL AS distance
      `},

      -- Activity
      a.id AS "activityId",
      a.name AS "activityName",
      a.type AS "activityType",

      -- Is this user the host?
      (e."hostId" = '${userId}') AS "isHost",

      -- Count participants
      (
        SELECT COUNT(*)::int
        FROM "EventMember" em
        WHERE em."eventId" = e.id
          AND em."state" = 'ACTIVE'
      ) AS "participantCount",

      -- Is user a member?
      EXISTS(
        SELECT 1 
        FROM "EventMember" em2
        WHERE em2."eventId" = e.id
          AND em2."userId" = '${userId}'
          AND em2."state" = 'ACTIVE'
      ) AS "isMember"

    FROM "Event" e
    LEFT JOIN "Activity" a ON a.id = e."activityId"

    ${WHERE_SQL}

    ${hasLocation ? `ORDER BY distance ASC` : `ORDER BY e."startTime" ASC`}

    LIMIT ${limit}
    OFFSET ${cursor};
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

   return {
     id: r.id,
     name: r.name,
     description: r.description,
     startTime: formatted,                // <-- use formatted string
     participantCount: r.participantCount,
     maxParticipants: r.maxParticipants,

     state: r.state,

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
  // 1. Ensure event exists
  const event = await prisma.event.findFirst({
    where: { id: eventId, deletedAt: null },
  });


  if (!event) {
    throw {
      status: 404,
      code: "EVENT_NOT_FOUND",
      message: "رویداد موردنظر پیدا نشد"
    };
  }

  // 2. Prevent joining after start
  if (event.startTime <= new Date()) {
    throw {
      status: 400,
      code: "EVENT_STARTED",
      message: "زمان شروع رویداد گذشته"
    };
  }

  // 3. Check capacity
  const participantCount = await prisma.eventMember.count({
    where: { eventId, state: "ACTIVE" }
  });

  if (participantCount >= event.maxParticipants) {
    throw {
      status: 400,
      code: "EVENT_FULL",
      message: "ظرفیت رویداد تکمیل شده"
    };
  }

  // 4. Ensure user not already joined
  const existing = await prisma.eventMember.findUnique({
    where: {
      eventId_userId: { eventId, userId }
    }
  });

  if (existing) {

    if (existing.state === "REMOVED") {
      throw {
        status: 403,
        code: "REMOVED_FROM_EVENT",
        message: "شما از این رویداد حذف شده‌اید و نمی‌توانید دوباره عضو شوید"
      };
    }

    if (existing.state === "ACTIVE") {
      throw {
        status: 400,
        code: "ALREADY_JOINED",
        message: "شما در این رویداد حضور دارید"
      };
    }

    const member = await prisma.eventMember.update({
      where: { eventId_userId: { eventId, userId } },
      data: {
        state: "ACTIVE",
        role: "PARTICIPANT",
        joinedAt: new Date(),
        leftAt: null,
        removedAt: null
      }
    });

    return {
      joined: true,
      id: member.id,
      participantCount: participantCount + 1
    };
  }

  // 5. Add user to event
  const member = await prisma.eventMember.create({
    data: {
      eventId,
      userId,
      state: "ACTIVE",
      role: "PARTICIPANT",
      joinedAt: new Date()
    }
  });

  return {
    joined: true,
    id: member.id,
    participantCount: participantCount + 1
  };
};

module.exports.updateEvent = async (eventId, userId, data) => {
  const {
    activityId,
    name,
    description,
    latitude,
    longitude,
    startTime,
    maxParticipants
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

  // 6. Update event (excluding location)
  await prisma.event.update({
    where: { id: eventId },
    data: updateData
  });

  // 7. Update location if provided
  if (latitude !== undefined && longitude !== undefined) {
    await prisma.$executeRawUnsafe(`
      UPDATE "Event"
      SET location = extensions.ST_SetSRID(
        extensions.ST_MakePoint(${longitude}::float, ${latitude}::float),
        4326
      )
      WHERE id = '${eventId}'
    `);
  }

  return { message: "رویداد با موفقیت ویرایش شد" };
};

module.exports.leaveEvent = async (eventId, userId) => {
  // 1) Ensure event exists
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, hostId: true },
  });

  if (!event) {
    throw { status: 404, code: 'EVENT_NOT_FOUND', message: 'رویداد یافت نشد' };
  }

  // 2) Host cannot leave their own event (you can change this rule later if you implement host transfer)
  if (event.hostId === userId) {
    throw { status: 403, code: 'HOST_CANNOT_LEAVE', message: 'میزبان نمی‌تواند از رویداد خودش خارج شود' };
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
    data: { hasEnded: true, state: "ENDED" },
  });

  return { message: "رویداد با موفقیت پایان یافت", hasEnded: true, state: "ENDED" };
};
