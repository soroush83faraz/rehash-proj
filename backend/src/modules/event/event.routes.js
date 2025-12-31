const router = require("express").Router();
const { requireAuth } = require("../../middleware/auth.middleware.js");
const controller = require("./event.controller.js");

/**
 * @openapi
 * tags:
 *   - name: Events
 *     description: Event creation, search, details, membership, state
 */

/**
 * @openapi
 * components:
 *   schemas:
 *     EventMemberState:
 *       type: string
 *       description: Membership lifecycle state
 *       enum: [ACTIVE, LEFT, REMOVED]
 *       example: ACTIVE
 *
 *     EventMemberRole:
 *       type: string
 *       description: Membership role (permission)
 *       enum: [HOST, PARTICIPANT]
 *       example: PARTICIPANT
 *
 *     EventState:
 *       type: string
 *       description: |
 *         Computed event state:
 *         - NOT_STARTED: now <= startTime
 *         - TAKING_PLACE: now > startTime AND event is not ended
 *         - ENDED: event ended by host
 *       enum: [NOT_STARTED, TAKING_PLACE, ENDED]
 *       example: TAKING_PLACE
 *
 *     RemoveMemberRequest:
 *       type: object
 *       required: [memberId]
 *       properties:
 *         memberId:
 *           type: string
 *           description: EventMember id of the user to remove
 *           example: "a9e049d0-0a4c-4185-91af-0d05d233b6ea"
 *
 *     AllowRejoinRequest:
 *       type: object
 *       required: [memberId]
 *       properties:
 *         memberId:
 *           type: string
 *           description: EventMember id of the user to allow rejoin (must be REMOVED)
 *           example: "a9e049d0-0a4c-4185-91af-0d05d233b6ea"
 *
 *     MessageResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           example: "عملیات موفق"
 *
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         error:
 *           type: object
 *           properties:
 *             code:
 *               type: string
 *               example: "NOT_HOST"
 *             message:
 *               type: string
 *               example: "فقط میزبان قابلیت مدیریت شرکت کننده‌ها را دارد"
 *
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
 *     EndEventResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           example: "رویداد با موفقیت پایان یافت"
 *         state:
 *           $ref: '#/components/schemas/EventState'
 */

/**
 * @openapi
 * /events:
 *   post:
 *     summary: Create a new event
 *     tags: [Events]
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
router.post("/", requireAuth, controller.addEvent);

/**
 * @openapi
 * /events/search:
 *   post:
 *     tags: [Events]
 *     summary: Search events (geo + filters)
 *     description: |
 *       Returns a list of events. Each result contains `state`.\n
 *       You can filter by event states using `filter.states` (list).\n
 *       If `filter.states` is omitted or empty, all states are returned (subject to other filters).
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
 *       400:
 *         description: Bad request (e.g., BAD_LOCATION, BAD_STATE)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/search", requireAuth, controller.searchEvents);

// Single event operations --------------------------------------------

/**
 * @openapi
 * /events/{id}:
 *   get:
 *     tags: [Events]
 *     summary: Get event details
 *     description: Returns event details including computed `state`.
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
 *       404:
 *         description: Event not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 */
router.get("/:id", requireAuth, controller.getEvent);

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
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateEventRequest'
 *     responses:
 *       200:
 *         description: Updated
 *       403:
 *         description: Not host / forbidden
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Event not found
 *       401:
 *         description: Unauthorized
 */
router.patch("/:id", requireAuth, controller.updateEvent);

/**
 * @openapi
 * /events/{id}/join:
 *   post:
 *     tags: [Events]
 *     summary: Join an event
 *     description: |
 *       Join is allowed only if the event has not started yet (state = NOT_STARTED).\n
 *       If the event has started or ended, join will fail.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Joined successfully
 *       400:
 *         description: Cannot join (full, started, ended, etc.)
 *       404:
 *         description: Event not found
 *       401:
 *         description: Unauthorized
 */
router.post("/:id/join", requireAuth, controller.joinEvent);

/**
 * @openapi
 * /events/{id}/leave:
 *   post:
 *     tags: [Events]
 *     summary: Leave an event (member only)
 *     description: |
 *       Changes the caller's membership state to LEFT.\n
 *       - Host cannot leave their own event.\n
 *       - REMOVED members cannot leave (they are already inactive).\n
 *       - If already LEFT, operation is idempotent (returns success).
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
 *         description: Left successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       403:
 *         description: Forbidden (host leaving, removed member, etc.)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Event or membership not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 */
router.post("/:id/leave", requireAuth, controller.leaveEvent);

// Membership management (host only) --------------------------------------------

/**
 * @openapi
 * /events/{id}/remove:
 *   patch:
 *     tags: [Events]
 *     summary: Remove a member from an event (host only)
 *     description: Sets the member state to REMOVED (does NOT delete membership row).
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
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
 *       404:
 *         description: Event or member not found
 *       401:
 *         description: Unauthorized
 */
router.patch("/:id/remove", requireAuth, controller.removeMember);

/**
 * @openapi
 * /events/{id}/allow:
 *   patch:
 *     tags: [Events]
 *     summary: Allow a removed member to rejoin (host only)
 *     description: Changes the member state from REMOVED to LEFT (membership row preserved).
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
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
 *       404:
 *         description: Event or member not found
 *       401:
 *         description: Unauthorized
 */
router.patch("/:id/allow", requireAuth, controller.allowRejoin);

/**
 * @openapi
 * /events/{id}/end:
 *   patch:
 *     tags: [Events]
 *     summary: End an event (host only)
 *     description: |
 *       Marks the event as ended. Only the host can end an event.\n
 *       After this, the event `state` becomes ENDED.\n
 *       This action is idempotent: if the event is already ended, it returns success.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Event ended (or already ended)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EndEventResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (not host)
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
 */
router.patch("/:id/end", requireAuth, controller.endEvent);

module.exports = router;