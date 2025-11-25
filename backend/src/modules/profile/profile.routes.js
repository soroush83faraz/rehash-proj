const router = require('express').Router();
const {requireAuth} = require('../../middleware/auth.middleware.js')

const {
    getUserProfile,
    updateUserProfile

} = require('./profile.controller.js')

router.get('/',requireAuth,getUserProfile)
router.put('/',requireAuth,updateUserProfile)

module.exports = router