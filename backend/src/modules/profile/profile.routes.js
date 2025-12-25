const router = require('express').Router();
const {requireAuth} = require('../../middleware/auth.middleware.js')

const {
    getUserProfile,
    updateUserProfile,
    getFavoriteActivities,
    setFavoriteActivities

} = require('./profile.controller.js')

router.get('/',requireAuth,getUserProfile)
router.put('/',requireAuth,updateUserProfile)

router.post('/favorites', requireAuth, setFavoriteActivities)
router.get('/favorites', requireAuth, getFavoriteActivities)

module.exports = router