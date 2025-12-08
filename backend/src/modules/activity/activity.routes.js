const router = require('express').Router();
const {requireAuth} = require('../../middleware/auth.middleware.js')
const activityController = require('./activity.controller.js')


router.get('/', requireAuth , activityController.getActivities )


module.exports = router