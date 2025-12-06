const { message } = require('../../config/prisma.js');
const eventService = require('./event.service.js');
const removeMemberService = require("./removeMember.service.js")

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
            maxParticipants
        } = req.body;

        const event = await eventService.addEvent({
            hostId: userId,
            activityId,
            name,
            description,
            latitude,
            longitude,
            startTime,
            maxParticipants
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


module.exports.removeMember = async (req, res, next)=>{
  try{
    const eventId = req.params.id;
    const { memberId } = req.body
    const userId = req.user.id;

    const result = await removeMemberService.removeMember(eventId, userId, memberId);

    res.status(200).json(
      result
    )
  }catch(err){
    next(err);
  } 

};


module.exports.allowRejoinMember = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const { memberId } = req.body
    const userId = req.user.id; // host

    const result = await removeMemberService.allowRejoin(eventId, userId, memberId);

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};