/**
 * @openapi
 * components:
 *   schemas:
 *     # -----------------------------
 *     # Common
 *     # -----------------------------
 *     ErrorResponse:
 *       type: object
 *       required: [code, message]
 *       properties:
 *         code:
 *           type: string
 *           example: TOKEN_INVALID
 *         message:
 *           type: string
 *           example: Access token invalid
 *
 *     MessageResponse:
 *       type: object
 *       required: [message]
 *       properties:
 *         message:
 *           type: string
 *           example: OK
 *
 *     DateTimeYmdHms:
 *       type: string
 *       description: Date-time string in format "YYYY-MM-DD HH:mm:ss"
 *       pattern: '^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$'
 *       example: "2025-12-20 09:11:12"
 *
 *     # -----------------------------
 *     # Activities
 *     # -----------------------------
 *     Activity:
 *       type: object
 *       required: [id, name, showcaseImageUrl]
 *       properties:
 *         id:
 *           type: string
 *           example: mafia
 *         name:
 *           type: string
 *           example: "بازی گروهی (مافیا)"
 *         showcaseImageUrl:
 *           type: string
 *           format: uri
 *           example: "https://picsum.photos/500/500"
 *
 *     ActivitiesResponse:
 *       type: object
 *       required: [message, data]
 *       properties:
 *         message:
 *           type: string
 *           example: Activities fetched successfully
 *         data:
 *           type: object
 *           description: Map of category -> activities
 *           additionalProperties:
 *             type: array
 *             items:
 *               $ref: '#/components/schemas/Activity'
 *
 *     # -----------------------------
 *     # Events - Enums / shared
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
 *     EventState:
 *       type: string
 *       description: |
 *         Computed event state:
 *         - NOT_STARTED: now <= startTime
 *         - TAKING_PLACE: now > startTime AND event not ended by host
 *         - ENDED: event ended by host
 *       enum: [NOT_STARTED, TAKING_PLACE, ENDED]
 *       example: TAKING_PLACE
 *
 *     GeoLocation:
 *       type: object
 *       required: [latitude, longitude]
 *       properties:
 *         latitude:
 *           type: number
 *           example: 35.72
 *         longitude:
 *           type: number
 *           example: 51.40
 *
 *     EventActivity:
 *       type: object
 *       required: [id, name, type]
 *       properties:
 *         id: { type: string, example: football }
 *         name: { type: string, example: فوتبال }
 *         type: { type: string, example: SPORTS }
 *
 *     MemberProfile:
 *       type: object
 *       properties:
 *         firstName: { type: string, nullable: true }
 *         lastName: { type: string, nullable: true }
 *         avatarUrl: { type: string, nullable: true }
 *
 *     EventMember:
 *       type: object
 *       required: [id, role, state, profile]
 *       properties:
 *         id: { type: string, example: "uuid" }
 *         role:
 *           $ref: '#/components/schemas/EventMemberRole'
 *         state:
 *           $ref: '#/components/schemas/EventMemberState'
 *         profile:
 *           $ref: '#/components/schemas/MemberProfile'
 *
 *     # -----------------------------
 *     # Event Details
 *     # -----------------------------
 *     EventDetailsResponse:
 *       type: object
 *       required:
 *         - id
 *         - name
 *         - createdAt
 *         - startTime
 *         - maxParticipants
 *         - participantCount
 *         - activity
 *         - location
 *         - members
 *         - chatId
 *         - isHost
 *         - isMember
 *         - state
 *       properties:
 *         id: { type: string, example: "uuid" }
 *         name: { type: string, example: "Evening Football" }
 *         createdAt: { type: string, format: date-time }
 *         description: { type: string, nullable: true }
 *         startTime: { type: string, format: date-time }
 *         maxParticipants: { type: integer, example: 10 }
 *         participantCount: { type: integer, example: 5 }
 *         activity:
 *           $ref: '#/components/schemas/EventActivity'
 *         location:
 *           $ref: '#/components/schemas/GeoLocation'
 *         state:
 *           $ref: '#/components/schemas/EventState'
 *         members:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/EventMember'
 *         removedMembers:
 *           type: array
 *           nullable: true
 *           description: Present only if requester is host
 *           items:
 *             $ref: '#/components/schemas/EventMember'
 *         chatId:
 *           type: string
 *           nullable: true
 *           example: "uuid"
 *         isHost: { type: boolean, example: true }
 *         isMember: { type: boolean, example: true }
 *
 *     # -----------------------------
 *     # Add/Update Event
 *     # -----------------------------
 *     AddEventRequest:
 *       type: object
 *       required: [name, startTime, maxParticipants, activityId, location]
 *       properties:
 *         name: { type: string, example: "Evening Football" }
 *         description: { type: string, nullable: true }
 *         startTime:
 *           type: string
 *           format: date-time
 *           example: "2025-12-21T18:00:00Z"
 *         maxParticipants: { type: integer, example: 10, minimum: 1 }
 *         activityId: { type: string, example: football }
 *         location:
 *           type: object
 *           required: [latitude, longitude]
 *           properties:
 *             latitude: { type: number, example: 35.72 }
 *             longitude: { type: number, example: 51.40 }
 *
 *     AddEventResponse:
 *       type: object
 *       required: [id, hostId, activityId, name, startTime, maxParticipants, chatId]
 *       properties:
 *         id: { type: string, example: "uuid" }
 *         hostId: { type: string, example: "uuid" }
 *         activityId: { type: string, example: football }
 *         name: { type: string, example: "بازی دوستانه" }
 *         description: { type: string, nullable: true }
 *         startTime: { type: string, format: date-time }
 *         maxParticipants: { type: integer, example: 10 }
 *         chatId: { type: string, example: "uuid" }
 *
 *     UpdateEventRequest:
 *       type: object
 *       description: Fields are optional; include only what you want to update
 *       properties:
 *         name: { type: string }
 *         description: { type: string, nullable: true }
 *         startTime: { type: string, format: date-time }
 *         maxParticipants: { type: integer, minimum: 1 }
 *
 *     # -----------------------------
 *     # Search Events
 *     # -----------------------------
 *     SearchEventsRequest:
 *       type: object
 *       description: >
 *         Searches events with optional geospatial sorting and filters.
 *         If `location` is provided, results are filtered by distance and sorted by distance.
 *         If `location` is omitted, results are sorted by `startTime` (newest first).
 *       properties:
 *         location:
 *           type: object
 *           nullable: true
 *           required: [lat, long, dist]
 *           properties:
 *             lat: { type: number, example: 35.72 }
 *             long: { type: number, example: 51.4 }
 *             dist: { type: number, example: 5000, description: meters }
 *         filter:
 *           type: object
 *           properties:
 *             activity:
 *               type: array
 *               items: { type: string }
 *               example: [football, tennis]
 *             type:
 *               type: string
 *               example: SPORTS
 *             dateFrom:
 *               $ref: '#/components/schemas/DateTimeYmdHms'
 *             dateTo:
 *               $ref: '#/components/schemas/DateTimeYmdHms'
 *             excludePast:
 *               type: boolean
 *               example: true
 *             is_member:
 *               type: boolean
 *               nullable: true
 *               description: If true, only events user has joined. If false, only events user has not joined. If omitted, no membership filter.
 *               example: false
 *             is_host:
 *               type: boolean
 *               nullable: true
 *               description: If true, only events where the authenticated user is the host.
 *               example: true
 *             states:
 *               type: array
 *               description: |
 *                 Filter by event states (computed).\n
 *                 If omitted or empty, no state filter is applied (all states allowed).
 *               items:
 *                 $ref: '#/components/schemas/EventState'
 *               example: [NOT_STARTED, TAKING_PLACE]
 *         pagination:
 *           type: object
 *           properties:
 *             cursor: { type: integer, example: 0 }
 *             limit: { type: integer, example: 20 }
 *         fields:
 *           type: array
 *           description: >
 *             Projection of top-level event fields to return.
 *             Only the listed fields will be included in each result item.
 *             Unknown fields are ignored.
 *           items:
 *             type: string
 *             enum:
 *               - id
 *               - name
 *               - description
 *               - startTime
 *               - participantCount
 *               - maxParticipants
 *               - location
 *               - activity
 *               - isHost
 *               - isMember
 *               - state
 *           example: [id, name, location, activity, state]
 *       example:
 *         location: { lat: 35.72, long: 51.4, dist: 5000 }
 *         filter:
 *           activity: [football, tennis]
 *           type: SPORTS
 *           dateFrom: "2025-12-20 09:11:12"
 *           dateTo: "2025-12-20 23:59:59"
 *           excludePast: true
 *           is_member: false
 *           is_host: true
 *           states: [NOT_STARTED, TAKING_PLACE]
 *         pagination: { cursor: 0, limit: 20 }
 *         fields: [id, name, location, activity, state]
 *
 *     SearchEventLocation:
 *       type: object
 *       required: [lat, long]
 *       properties:
 *         lat: { type: number, example: 35.72 }
 *         long: { type: number, example: 51.4 }
 *         distance: { type: number, nullable: true, example: 1200, description: meters }
 *
 *     SearchEventActivity:
 *       type: object
 *       required: [id, name, type]
 *       properties:
 *         id: { type: string, example: football }
 *         name: { type: string, example: فوتبال }
 *         type: { type: string, example: SPORTS }
 *
 *     EventSearchItem:
 *       type: object
 *       description: Returned item. If request includes "fields", only those top-level fields are included.
 *       properties:
 *         id: { type: string, example: "uuid" }
 *         name: { type: string, example: "Dinner Gathering" }
 *         description: { type: string, nullable: true }
 *         startTime:
 *           $ref: '#/components/schemas/DateTimeYmdHms'
 *         participantCount: { type: integer, example: 3 }
 *         maxParticipants: { type: integer, example: 8 }
 *         state:
 *           $ref: '#/components/schemas/EventState'
 *         location:
 *           $ref: '#/components/schemas/SearchEventLocation'
 *         activity:
 *           $ref: '#/components/schemas/SearchEventActivity'
 *         isHost: { type: boolean, example: false }
 *         isMember: { type: boolean, example: false }
 *         icon:
 *           type: string
 *           nullable: true
 *           description: Optional field if supported by backend
 *
 *     SearchEventsResponse:
 *       type: array
 *       items:
 *         $ref: '#/components/schemas/EventSearchItem'
 *
 *     # -----------------------------
 *     # Membership management
 *     # -----------------------------
 *     RemoveMemberRequest:
 *       type: object
 *       required: [memberId]
 *       properties:
 *         memberId:
 *           type: string
 *           example: "uuid"
 *
 *     AllowRejoinRequest:
 *       type: object
 *       required: [memberId]
 *       properties:
 *         memberId:
 *           type: string
 *           example: "uuid"
 *
 *     # -----------------------------
 *     # End Event
 *     # -----------------------------
 *     EndEventResponse:
 *       type: object
 *       required: [message, state]
 *       properties:
 *         message:
 *           type: string
 *           example: "رویداد با موفقیت پایان یافت"
 *         state:
 *           $ref: '#/components/schemas/EventState'
 * 
 *     # -----------------------------
 *     # Delete Event
 *     # -----------------------------
 *     DeleteEventResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           example: "رویداد با موفقیت حذف شد"

 */

