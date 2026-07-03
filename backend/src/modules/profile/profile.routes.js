const router = require('express').Router();
const { requireAuth } = require('../../middleware/auth.middleware.js');
const { avatarUpload } = require('../../middleware/upload.middleware.js');

const {
  getUserProfile,
  updateUserProfile,
  uploadAvatar,
  getOtherUserProfile,
  getMyHostSummary,
  getMemberHostSummary,
  getMyHostReviews,
  getMemberHostReviews,
  getMyHostEvents,
  getMemberHostEvents
} = require('./profile.controller.js');

/**
 * @openapi
 * tags:
 *   - name: Profile
 *     description: User profile and favorites
 *
 * components:
 *   schemas:
 *     ActivitySummary:
 *       type: object
 *       required: [id, name]
 *       properties:
 *         id:
 *           type: string
 *           example: "a3f2c2a6-9c0e-4e77-9f58-3d4d3f0a4c11"
 *         name:
 *           type: string
 *           example: "کوهنوردی"
 *         type:
 *           type: string
 *           example: "HIKING"
 *         showcaseImageUrl:
 *           type: string
 *           nullable: true
 *           example: "https://cdn.example.com/activities/hiking.webp"
 *
 *     ProfileResponse:
 *       type: object
 *       required: [firstName, lastName]
 *       properties:
 *         firstName:
 *           type: string
 *           example: "پرهام"
 *         lastName:
 *           type: string
 *           example: "بیک"
 *         nickname:
 *           type: string
 *           nullable: true
 *           example: "Parham"
 *         birthdate:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           example: "2002-01-01T00:00:00.000Z"
 *         avatarUrl:
 *           type: string
 *           nullable: true
 *           example: "https://cdn.example.com/users/uuid/avatar.webp"
 *         gender:
 *           type: string
 *           nullable: true
 *           example: "MALE"
 *         favoriteActivities:
 *           type: array
 *           description: Present only if favorites were updated via PUT /profile
 *           items:
 *             $ref: '#/components/schemas/ActivitySummary'
 *
 *     ProfileUpdateRequest:
 *       type: object
 *       description: Send only changed fields. Unknown fields are ignored.
 *       properties:
 *         firstName:
 *           type: string
 *           example: "پرهام"
 *         lastName:
 *           type: string
 *           example: "بیک"
 *         nickname:
 *           type: string
 *           example: "Parham"
 *         gender:
 *           type: string
 *           description: Allowed values are MALE, FEMALE, OTHER
 *           example: "MALE"
 *         birthdate:
 *           type: string
 *           description: ISO date string (e.g. 2002-01-01)
 *           example: "2002-01-01"
 *         activityIds:
 *           type: array
 *           description: Optional. If provided, favorites are replaced with this list.
 *           items:
 *             type: string
 *           example: ["mafia"]
 *
 *     FavoriteActivitiesRequest:
 *       type: object
 *       required: [activityIds]
 *       properties:
 *         activityIds:
 *           type: array
 *           items:
 *             type: string
 *           example: ["d0b6c2fb-0d12-4d9f-9b7e-1fbd2b3e6a5a"]
 *
 *     FavoriteActivitiesResponse:
 *       type: object
 *       required: [message, data]
 *       properties:
 *         message:
 *           type: string
 *           example: "لیست علاقه‌مندی‌ها با موفقیت به‌روزرسانی شد"
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/ActivitySummary'
 */

/**
 * @openapi
 * /profile:
 *   get:
 *     tags: [Profile]
 *     summary: Get current user's profile
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfileResponse'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Profile not found
 */
router.get('/', requireAuth, getUserProfile);

/**
 * @openapi
 * /profile:
 *   patch:
 *     tags: [Profile]
 *     summary: Update current user's profile (partial update supported)
 *     description: |
 *       Send only the fields the user changed. If `activityIds` is provided,
 *       favorite activities are replaced with the given list.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProfileUpdateRequest'
 *     responses:
 *       200:
 *         description: Updated profile
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfileResponse'
 *       400:
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 */
router.patch('/', requireAuth, updateUserProfile);


/**
 * @swagger
 * /profile/avatar:
 *   post:
 *     summary: Upload user profile avatar
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - avatar
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *                 description: Image file (jpeg, png, or webp, max 5MB)
 *     responses:
 *       200:
 *         description: Avatar uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 profile:
 *                   type: object
 *                   properties:
 *                     avatarUrl:
 *                       type: string
 *       400:
 *         description: Invalid file or missing avatar
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

router.post('/avatar',requireAuth,avatarUpload.single('avatar'),uploadAvatar);

/**
 * @openapi
 * /profile/me/summary:
 *   get:
 *     tags: [Profile]
 *     summary: Host credibility summary for the current user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: OK
 */
router.get('/me/summary', requireAuth, getMyHostSummary);
router.get('/me/reviews', requireAuth, getMyHostReviews);
router.get('/me/events', requireAuth, getMyHostEvents);

/**
 * @openapi
 * /profile/{id}/summary:
 *   get:
 *     tags: [Profile]
 *     summary: Host credibility summary for a member (by EventMember id)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Member ID
 *     responses:
 *       200:
 *         description: OK
 *       404:
 *         description: Member not found
 */
router.get('/:id/summary', requireAuth, getMemberHostSummary);
router.get('/:id/reviews', requireAuth, getMemberHostReviews);
router.get('/:id/events', requireAuth, getMemberHostEvents);

/**
 * @openapi
 * /profile/{id}:
 *   get:
 *     tags: [Profile]
 *     summary: Get Other user's profile
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Member ID
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfileResponse'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Profile not found
 */

router.get('/:id', requireAuth, getOtherUserProfile)

module.exports = router;
