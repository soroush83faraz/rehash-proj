const router = require('express').Router();
const { requireAuth } = require('../../middleware/auth.middleware.js');
const controller = require('./event.controller.js');
/**
 * @openapi
 * tags:
 *   - name: Events
 *     description: Event creation, search, details, membership
 */

/**
 * @openapi
 * components:
 *   schemas:
 *     AddEventRequest:
 *       type: object
 *       required:
 *         - activityId
 *         - name
 *         - latitude
 *         - longitude
 *         - startTime
 *         - maxParticipants
 *       properties:
 *         activityId:
 *           type: string
 *           example: football
 *         name:
 *           type: string
 *           example: بازی دوستانه
 *         description:
 *           type: string
 *           nullable: true
 *           example: توضیحات تستی
 *         latitude:
 *           type: number
 *           minimum: -90
 *           maximum: 90
 *           example: 35.72
 *         longitude:
 *           type: number
 *           minimum: -180
 *           maximum: 180
 *           example: 51.40
 *         startTime:
 *           type: string
 *           format: date-time
 *           example: "2025-12-20 18:00:00"
 *         maxParticipants:
 *           type: integer
 *           minimum: 1
 *           example: 10
 *
 *     AddEventResponse:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: uuid
 *         hostId:
 *           type: string
 *           example: uuid
 *         activityId:
 *           type: string
 *           example: football
 *         name:
 *           type: string
 *           example: بازی دوستانه
 *         description:
 *           type: string
 *           nullable: true
 *           example: توضیحات تستی
 *         startTime:
 *           type: string
 *           format: date-time
 *           example: "2025-12-20 18:00:00"
 *         maxParticipants:
 *           type: integer
 *           example: 10
 *         chatId:
 *           type: string
 *           example: uuid
 *
 * /events:
 *   post:
 *     summary: Create a new event
 *     tags:
 *       - Events
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AddEventRequest'
 *     responses:
 *       201:
 *         description: Event created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AddEventResponse'
 *       400:
 *         description: Validation or business rule error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Related resource not found
*/

router.post('/', requireAuth, controller.addEvent);

/**
 * @openapi
 * /events/search:
 *   post:
 *     tags: [Events]
 *     summary: Search events (geo + filters)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SearchEventsRequest'
 *     responses:
 *       200:
 *         description: Search results (may be projected with fields)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SearchEventsResponse'
 *       400:
 *         description: Bad request (e.g., BAD_LOCATION)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/search', requireAuth, controller.searchEvents);



// Single event operations --------------------------------------------
/**
 * @openapi
 * /events/{id}:
 *   get:
 *     tags: [Events]
 *     summary: Get event details
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Event details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EventDetailsResponse'
 *       404:
 *         description: Event not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/:id', requireAuth, controller.getEvent);

/**
 * @openapi
 * /events/{id}:
 *   patch:
 *     tags: [Events]
 *     summary: Update an event (host only)
 *     description: Only the event host can update.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateEventRequest'
 *     responses:
 *       200:
 *         description: Updated event details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EventDetailsResponse'
 *       403:
 *         description: Not host / forbidden
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Event not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch('/:id', requireAuth, controller.updateEvent);

/**
 * @openapi
 * /events/{id}/join:
 *   post:
 *     tags: [Events]
 *     summary: Join an event
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Joined successfully (or already a member)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       400:
 *         description: Cannot join (full, invalid state, etc.)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Event not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/:id/join', requireAuth, controller.joinEvent);



// Membership management (host only) --------------------------------------------
/**
 * @openapi
 * /events/{id}/remove:
 *   patch:
 *     tags: [Events]
 *     summary: Remove a member from an event (host only)
 *     description: Only the event host can remove members.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RemoveMemberRequest'
 *     responses:
 *       200:
 *         description: Member removed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       403:
 *         description: Not host / forbidden
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Event or member not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch('/:id/remove', requireAuth, controller.removeMember);


/**
 * @openapi
 * /events/{id}/allow:
 *   patch:
 *     tags: [Events]
 *     summary: Allow a removed member to rejoin (host only)
 *     description: Only the event host can allow rejoin.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AllowRejoinRequest'
 *     responses:
 *       200:
 *         description: Member allowed to rejoin
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       403:
 *         description: Not host / forbidden
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Event or member not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch('/:id/allow', requireAuth, controller.allowRejoin);


module.exports = router;
