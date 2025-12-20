const router = require('express').Router();
const {requireAuth} = require('../../middleware/auth.middleware.js')
const activityController = require('./activity.controller.js')
/**
 * @openapi
 * /activities:
 *   get:
 *     tags: [Activities]
 *     summary: Get all activities
 *     description: Returns activities grouped by category. Authentication required.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Activities grouped by category
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ActivitiesResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/', requireAuth , activityController.getActivities )


module.exports = router