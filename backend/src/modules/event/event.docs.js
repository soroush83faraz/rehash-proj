/**
 * @openapi
 * tags:
 *   - name: Events
 *     description: Event creation, search, details, membership, state, reviews
 */

/**
 * @openapi
 * components:
 *   schemas:
 *     # -----------------------------
 *     # Membership enums
 *     # -----------------------------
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
 *     # -----------------------------
 *     # Event state enum (computed)
 *     # -----------------------------
 *     EventState:
 *       type: string
 *       description: |
 *         Computed event state:
 *         - NOT_STARTED: now <= startTime
 *         - TAKING_PLACE: startTime < now < endTime AND not ended by host
 *         - ENDED: host ended it (hasEnded) OR now >= endTime
 *       enum: [NOT_STARTED, TAKING_PLACE, ENDED]
 *       example: TAKING_PLACE
 *
 *     # -----------------------------
 *     # Common responses
 *     # -----------------------------
 *     MessageResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           example: "عملیات موفق"
 *
 *     ErrorResponse:
 *       type: object
 *       required: [code, message]
 *       properties:
 *         code:
 *           type: string
 *           example: NOT_HOST
 *         message:
 *           type: string
 *           example: "فقط میزبان قابلیت مدیریت شرکت کننده‌ها را دارد"
 *
 *     # -----------------------------
 *     # Requests (members)
 *     # -----------------------------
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
 *     # -----------------------------
 *     # Create event
 *     # -----------------------------
 *     AddEventRequest:
 *       type: object
 *       required:
 *         - activityId
 *         - name
 *         - latitude
 *         - longitude
 *         - startTime
 *         - maxParticipants
 *         - durationMinutes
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
 *         durationMinutes:
 *           type: integer
 *           minimum: 1
 *           maximum: 1440
 *           description: Event length in minutes (1 min .. 24h). endTime = startTime + durationMinutes.
 *           example: 120
 *
 *     AddEventResponse:
 *       type: object
 *       properties:
 *         id: { type: string, example: "uuid" }
 *         hostId: { type: string, example: "uuid" }
 *         activityId: { type: string, example: "football" }
 *         name: { type: string, example: "بازی دوستانه" }
 *         description: { type: string, nullable: true, example: "توضیحات تستی" }
 *         startTime: { type: string, format: date-time, example: "2025-12-20 18:00:00" }
 *         endTime: { type: string, format: date-time, example: "2025-12-20 20:00:00" }
 *         maxParticipants: { type: integer, example: 10 }
 *         chatId: { type: string, example: "uuid" }
 *
 *     # -----------------------------
 *     # End event
 *     # -----------------------------
 *     EndEventResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           example: "رویداد با موفقیت پایان یافت"
 *         state:
 *           $ref: '#/components/schemas/EventState'
 *
 *     # -----------------------------
 *     # Reviews
 *     # -----------------------------
 *     CreateEventReviewRequest:
 *       type: object
 *       required: [rating]
 *       properties:
 *         rating:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *           example: 5
 *         description:
 *           type: string
 *           nullable: true
 *           maxLength: 1000
 *           example: "Great event, well organized."
 *
 *     CreateEventReviewResponse:
 *       type: object
 *       properties:
 *         review:
 *           type: object
 *           properties:
 *             id: { type: string, example: "uuid" }
 *             rating: { type: integer, minimum: 1, maximum: 5, example: 4 }
 *             description: { type: string, nullable: true, example: "Nice vibe and friendly people." }
 *             createdAt: { type: string, format: date-time, example: "2025-12-31T20:15:30.000Z" }
 *
 *     EventReview:
 *       type: object
 *       properties:
 *         rating: { type: integer, minimum: 1, maximum: 5, example: 4 }
 *         description: { type: string, nullable: true, example: "Nice vibe and friendly people." }
 *
 *     GetMyEventReviewResponse:
 *       type: object
 *       properties:
 *         review:
 *           nullable: true
 *           allOf:
 *             - $ref: '#/components/schemas/EventReview'
 *
 *     EventReviewListItem:
 *       type: object
 *       properties:
 *         id: { type: string, example: "uuid" }
 *         rating: { type: integer, minimum: 1, maximum: 5, example: 5 }
 *         description: { type: string, nullable: true, example: "Great event." }
 *         createdAt: { type: string, format: date-time, example: "2025-12-31T20:15:30.000Z" }
 *         isMine: { type: boolean, description: "True if this review belongs to the caller", example: false }
 *         profile:
 *           type: object
 *           nullable: true
 *           properties:
 *             firstName: { type: string, nullable: true, example: "علی" }
 *             lastName: { type: string, nullable: true, example: "رضایی" }
 *             avatarUrl: { type: string, nullable: true, example: "https://.../a.png" }
 *
 *     ListEventReviewsResponse:
 *       type: object
 *       properties:
 *         reviews:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/EventReviewListItem'
 *         count: { type: integer, example: 3 }
 *         average: { type: number, format: float, example: 4.33 }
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

/**
 * @openapi
 * /events/search:
 *   post:
 *     tags: [Events]
 *     summary: Search events (geo + filters)
 *     description: |
 *       Returns a list of events. Each result contains `state`, `endTime` and `hasEnded`.\n
 *       You can filter by event states using `filter.states` (list).\n
 *       `filter.lifecycle` is a convenience split used by the "My Events" tabs:\n
 *         - `UPCOMING` → not-yet-ended events, ordered soonest-first\n
 *         - `ENDED` → ended events, ordered most-recently-ended first\n
 *       When `filter.lifecycle` is set it takes precedence over `excludePast`. An\n
 *       invalid value returns `BAD_LIFECYCLE`.\n
 *       If `filter.states`/`filter.lifecycle` are omitted, all states are returned (subject to other filters).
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

/**
 * @openapi
 * /events/{id}:
 *   delete:
 *     tags: [Events]
 *     summary: Delete an event (host only)
 *     description: |
 *       Soft deletes an event (sets deletedAt).\n
 *       **Rules:**\n
 *       - Only the event host can delete\n
 *       - Event can be deleted only if startTime has not been reached yet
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
 *         description: Deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/DeleteEventResponse'
 *               # OR use MessageResponse if you didn't add DeleteEventResponse:
 *               # $ref: '#/components/schemas/MessageResponse'
 *       400:
 *         description: Cannot delete (event already started)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *       401:
 *         description: Unauthorized
 */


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

/**
 * @openapi
 * /events/{id}/reviews:
 *   post:
 *     tags: [Events]
 *     summary: Create my review for an event
 *     description: |
 *       Creates the authenticated user's review for the event (max 1 per user).\n
 *       Only ACTIVE members can review.\n
 *       Reviews can only be created after the event has ended (state = ENDED).
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateEventReviewRequest'
 *     responses:
 *       201:
 *         description: Review created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CreateEventReviewResponse'
 *       400:
 *         description: Bad request (e.g., event not ended, invalid rating/description)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (not an ACTIVE member)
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
 *       409:
 *         description: Already reviewed (unique constraint)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @openapi
 * /events/{id}/reviews:
 *   get:
 *     tags: [Events]
 *     summary: Get my review for an event
 *     description: |
 *       Returns the authenticated user's review for the event.\n
 *       Only ACTIVE members can access.\n
 *       If the user has not submitted a review yet, returns `review: null`.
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
 *         description: Review fetched
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/GetMyEventReviewResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (not an ACTIVE member)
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

/**
 * @openapi
 * /events/{id}/reviews/all:
 *   get:
 *     tags: [Events, Reviews]
 *     summary: List all reviews for an event (public social proof)
 *     description: |
 *       Returns every review for the event, newest first, each with the reviewer's public
 *       profile and an `isMine` flag for the caller's own review.\n
 *       NOT membership-gated: anyone who can see the event can read its reviews.\n
 *       Reviews only exist once the event is ENDED, so a never-ended event returns an empty list.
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
 *         description: Reviews list
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ListEventReviewsResponse'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Event not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @openapi
 * /events/{id}/reviews:
 *   patch:
 *     tags: [Events, Reviews]
 *     summary: Update my review for an event
 *     description: |
 *       Updates the authenticated user's review for an event.
 *
 *       **Rules:**
 *       - User must be an **ACTIVE member** of the event
 *       - Event must be in **ENDED** state
 *       - User must have already submitted a review
 *       - Only `rating` and/or `description` can be updated
 *       - At least one field must be provided
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 4
 *               description:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 1000
 *                 example: "Updated after thinking about it more."
 *           examples:
 *             updateRating:
 *               summary: Update only rating
 *               value:
 *                 rating: 5
 *             updateText:
 *               summary: Update only description
 *               value:
 *                 description: "Great experience overall."
 *             updateBoth:
 *               summary: Update both fields
 *               value:
 *                 rating: 4
 *                 description: "Fun event but could be better organized."
 *
 *     responses:
 *       200:
 *         description: Review updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 review:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       example: "uuid"
 *                     rating:
 *                       type: integer
 *                       example: 4
 *                     description:
 *                       type: string
 *                       nullable: true
 *                       example: "Fun event but could be better organized."
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                       example: "2025-12-31T20:15:30.000Z"
 *
 *       400:
 *         description: Invalid request (event not ended, invalid rating, empty body)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       403:
 *         description: User is not an active member of the event
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       404:
 *         description: Event or review not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Unauthorized
 */

/**
 * @openapi
 * /events/{id}/reviews:
 *   delete:
 *     tags: [Events, Reviews]
 *     summary: Delete my review for an event
 *     description: |
 *       Deletes the authenticated user's own review for an event.
 *
 *       **Rules:**
 *       - Only the review's author can delete it
 *       - The review must exist (otherwise `REVIEW_NOT_FOUND`)
 *       - No lifecycle gate: a review only exists after the event has ended
 *         (and an ended event can't be un-ended), so the author may remove it
 *         at any time and post a new one later.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *
 *     responses:
 *       200:
 *         description: Review deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "نظر شما حذف شد"
 *
 *       404:
 *         description: Event or review not found (REVIEW_NOT_FOUND)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Unauthorized
 */
