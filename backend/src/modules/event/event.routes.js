const router = require('express').Router();
const { requireAuth } = require('../../middleware/auth.middleware.js');
const controller = require('./event.controller.js');

// Create + search
router.post('/', requireAuth, controller.addEvent);
router.post('/search', requireAuth, controller.searchEvents);

// Single event operations
router.get('/:id', requireAuth, controller.getEvent);
router.patch('/:id', requireAuth, controller.updateEvent);
router.post('/:id/join', requireAuth, controller.joinEvent);

// Membership management (host only)
router.patch('/:id/remove', requireAuth, controller.removeMember);
router.patch('/:id/allow', requireAuth, controller.allowRejoinMember);

module.exports = router;
