const eventService = require('./event.service.js');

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
