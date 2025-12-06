const router = require('express').Router();
const {requireAuth} = require('../../middleware/auth.middleware.js')
const controller = require('./event.controller.js');

router.post('/', requireAuth, controller.addEvent);
router.get('/:id', requireAuth, controller.getEvent);
router.put('/:id', requireAuth, controller.updateEvent);
router.post('/:id/join', requireAuth, controller.joinEvent);
router.post('/search', requireAuth, controller.searchEvents);
router.patch('/remove', requireAuth, controller.removeMember);
router.patch('/allow', requireAuth, controller.allowRejoinMember);
module.exports = router;
