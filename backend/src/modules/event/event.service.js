const prisma = require('../../config/prisma.js');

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
            id: eventId,
            deletedAt: null
        },
        include: {
            activity: true,
            host: {
                include: { profile: true }
            },
            chat: true
        }
    });

    if (!event) {
        throw {
            status: 404,
            code: 'EVENT_NOT_FOUND',
            message: 'Event does not exist.'
        };
    }

    // 2) Extract lat/lng from PostGIS
    const coords = await prisma.$queryRawUnsafe(
        `
        SELECT 
            extensions.ST_Y(location) AS latitude,
            extensions.ST_X(location) AS longitude
        FROM "Event"
        WHERE id = $1
        `,
        eventId
    );

    const { latitude, longitude } = coords[0];

    // 3) Participant count
    const participantCount = await prisma.eventMember.count({
        where: { eventId }
    });

    // 4) Check membership
    const membership = await prisma.eventMember.findUnique({
        where: { eventId_userId: { eventId, userId } }
    });

    return {
        id: event.id,
        name: event.name,
        description: event.description,
        startTime: event.startTime,
        maxParticipants: event.maxParticipants,
        createdAt: event.createdAt,

        activity: {
            id: event.activity.id,
            type: event.activity.type,
            name: event.activity.name,
            avatarUrl: event.activity.avatarUrl
        },

        host: {
            id: event.host.id,
            firstName: event.host.profile?.firstName || null,
            lastName: event.host.profile?.lastName || null,
            avatarUrl: event.host.profile?.avatarUrl || null
        },

        location: {
            latitude,
            longitude
        },

        chatId: event.chat?.id || null,
        participantCount,
        isMember: Boolean(membership)
    };
};

