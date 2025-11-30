const router = require('express').Router();
const {requireAuth} = require('../../middleware/auth.middleware.js')
const controller = require('./event.controller.js');

router.post('/', requireAuth, controller.addEvent);

module.exports = router;
