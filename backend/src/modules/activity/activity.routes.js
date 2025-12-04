const router = require('express').Router();
const {requireAuth} = require('../../middleware/auth.middleware.js')
const activityController = require('./activity.controller.js')


router.get('/get-all-activities', activityController.getAllActivities )
// router.post('/add-to-favorites', requireAuth, )


module.exports = router