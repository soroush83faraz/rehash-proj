const { message } = require('../../config/prisma.js');
const eventService = require('./event.service.js');
const memberService = require("./member.service.js");
const reviewService = require("./review.service.js")
const { slidingWindowLimit } = require("../../utils/rateLimiter");

// Per-user throttle for the (expensive, map-driven) search endpoint.
const SEARCH_RATE_MAX = Number(process.env.EVENTS_SEARCH_RATE_MAX || 60);
const SEARCH_RATE_WINDOW = Number(process.env.EVENTS_SEARCH_RATE_WINDOW_SEC || 60);

module.exports.addEvent = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const {
            activityId,
            name,
            description,
            latitude,
            longitude,
            startTime,
            maxParticipants,
            durationMinutes
        } = req.body;

        const event = await eventService.addEvent({
            hostId: userId,
            activityId,
            name,
            description,
            latitude,
            longitude,
            startTime,
            maxParticipants,
            durationMinutes
        });

        res.status(201).json(event);
    } catch (err) {
        next(err);
    }
};

module.exports.getEvent = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const eventId = req.params.id;

        const event = await eventService.getEvent(eventId, userId);

        res.status(200).json(event);
    } catch (err) {
        next(err);
    }
};

module.exports.searchEvents = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await slidingWindowLimit(`events:search:${userId}`, SEARCH_RATE_MAX, SEARCH_RATE_WINDOW);

    const { location, filter, pagination, fields } = req.body;

    const events = await eventService.searchEvents({
      userId,
      location,
      filter,
      pagination,
      fields,
    });

    res.json(events);
  } catch (err) {
    next(err);
  }
};

module.exports.joinEvent = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.user.id;

    const result = await eventService.joinEvent(eventId, userId);

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

module.exports.updateEvent = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.user.id;

    const result = await eventService.updateEvent(eventId, userId, req.body);

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};


exports.leaveEvent = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const eventId = req.params.id;

    const result = await eventService.leaveEvent(eventId, userId);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
};


module.exports.removeMember = async (req, res, next)=>{
  try{
    const eventId = req.params.id;
    const { memberId } = req.body
    const userId = req.user.id;

    const result = await memberService.removeMember(eventId, userId, memberId);

    res.status(200).json(
      result
    )
  }catch(err){
    next(err);
  } 

};


module.exports.allowRejoin = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const { memberId } = req.body
    const userId = req.user.id; // host

    const result = await memberService.allowRejoin(eventId, userId, memberId);

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

module.exports.endEvent = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const eventId = req.params.id;

    const result = await eventService.endEvent(eventId, userId);

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};


module.exports.createReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const eventId = req.params.id;

    const result = await reviewService.createReview(eventId, userId, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

module.exports.getReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const eventId = req.params.id;

    const data = await reviewService.getReview(
      eventId,
      userId,
    );

    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
};

module.exports.listReviews = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const eventId = req.params.id;

    const data = await reviewService.listReviews(eventId, userId);
    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
};

module.exports.updateReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const eventId = req.params.id;

    const result = await reviewService.updateReview(eventId, userId, req.body);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
};

module.exports.deleteReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const eventId = req.params.id;

    const result = await reviewService.deleteReview(eventId, userId);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
};

module.exports.deleteEvent = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const eventId = req.params.id;

    const result = await eventService.deleteEvent(eventId, userId);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
