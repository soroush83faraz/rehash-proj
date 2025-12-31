/**
 * @openapi
 * components:
 *   schemas:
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
 */

/**
 * @openapi
 * components:
 *   schemas:
 *     FavoriteActivityItem:
 *       type: object
 *       required: [id, name, showcaseImageUrl]
 *       properties:
 *         id:
 *           type: string
 *           example: football
 *         name:
 *           type: string
 *           example: فوتبال
 *         showcaseImageUrl:
 *           type: string
 *           format: uri
 *           example: https://picsum.photos/500/500
 */


// ----------------------------- Events ------------------------------
/**
 * @openapi
 * components:
 *   schemas:
 *     MessageResponse:
 *       type: object
 *       required: [message]
 *       properties:
 *         message:
 *           type: string
 *           example: OK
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
 *       required: [id, role, profile]
 *       properties:
 *         id: { type: string, example: "uuid" }
 *         role: { type: string, example: MEMBER }
 *         profile:
 *           $ref: '#/components/schemas/MemberProfile'
 *
 *     EventDetailsResponse:
 *       type: object
 *       required:
 *         [id, name, createdAt, startTime, maxParticipants, participantCount, activity, location, members, chatId, isHost, isMember]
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
 *     UpdateEventRequest:
 *       type: object
 *       description: Fields are optional; include only what you want to update
 *       properties:
 *         name: { type: string }
 *         description: { type: string, nullable: true }
 *         startTime: { type: string, format: date-time }
 *         maxParticipants: { type: integer, minimum: 1 }
 *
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
 *             long: { type: number, example: 51.40 }
 *             dist: { type: number, example: 5000, description: meters }
 *         filter:
 *           type: object
 *           properties:
 *             activity:
 *               type: array
 *               items: { type: string }
 *               example: [football, tennis]
 *             type: { type: string, example: SPORTS }
 *             dateFrom: { type: string, format: date-time }
 *             dateTo: { type: string, format: date-time }
 *             excludePast: { type: boolean, example: true }
 *             is_member: { type: boolean, example: false }
 *             is_host:
 *               type: boolean
 *               nullable: true
 *               description: If true, only events where the authenticated user is the host.
 *               example: true
 *         pagination:
 *           type: object
 *           properties:
 *             cursor: { type: integer, example: 0 }
 *             limit: { type: integer, example: 20 }
 *         fields:
 *           type: array
 *           items: { type: string }
 *
 *     EventSearchItem:
 *       type: object
 *       properties:
 *         id: { type: string, example: "uuid" }
 *         name: { type: string }
 *         description: { type: string, nullable: true }
 *         startTime: { type: string, format: date-time }
 *         participantCount: { type: integer }
 *         maxParticipants: { type: integer }
 *         activity:
 *           $ref: '#/components/schemas/EventActivity'
 *         location:
 *           type: object
 *           properties:
 *             latitude: { type: number }
 *             longitude: { type: number }
 *             distance: { type: number, nullable: true, description: meters }
 *         isHost: { type: boolean }
 *         isMember: { type: boolean }
 *
 *     SearchEventsResponse:
 *       type: array
 *       items:
 *         $ref: '#/components/schemas/EventSearchItem'
 *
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
 */

/**
 * @openapi
 * components:
 *   schemas:
 *     DateTimeYmdHms:
 *       type: string
 *       description: Date-time string in format "YYYY-MM-DD HH:mm:ss"
 *       pattern: '^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$'
 *       example: "2025-12-20 09:11:12"
 *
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
 *         pagination:
 *           type: object
 *           properties:
 *             cursor: { type: integer, example: 0 }
 *             limit: { type: integer, example: 20 }
 *         fields:
 *             type: array
 *             description: >
 *               Projection of top-level event fields to return.
 *               Only the listed fields will be included in each result item.
 *               Unknown fields are ignored.
 *             items:
 *               type: string
 *               enum:
 *                 - id
 *                 - name
 *                 - description
 *                 - startTime
 *                 - participantCount
 *                 - maxParticipants
 *                 - location
 *                 - activity
 *                 - isHost
 *                 - isMember
 *             example: [id, name, location, activity]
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
 *         pagination: { cursor: 0, limit: 20 }
 *         fields: [id, name, location, activity]
 */


/**
 * @openapi
 * components:
 *   schemas:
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
 *         name: { type: string, example: Dinner Gathering }
 *         description: { type: string, nullable: true }
 *         startTime:
 *           $ref: '#/components/schemas/DateTimeYmdHms'
 *         participantCount: { type: integer, example: 3 }
 *         maxParticipants: { type: integer, example: 8 }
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
 */
