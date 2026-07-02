# API Documentation

## 1) POST /auth/check-exist

Checks whether an identifier (email or phone) belongs to an existing
user or a pending user.

### Body

``` json
{
  "identifier": "example@gmail.com"
}
```

### Success Response

``` json
{
  "exists": true,
  "status": "active",
  "source": "User"
}
```

### Possible Errors

-   `INVALID_IDENTIFIER_FORMAT`

------------------------------------------------------------------------

## 2) POST /auth/pending-register

Starts registration, creates a pending user, generates a verification
code.

### Body

``` json
{
  "identifier": "example@gmail.com",
  "password": "123456"
}
```

### Success Response

``` json
{
  "message": "کاربر در انتظار تایید",
  "pendingUserId": "uuid"
}
```

### Possible Errors

-   `INVALID_IDENTIFIER_FORMAT`
-   `ALREADY_REGISTERED`
-   `ALREADY_PENDING`
-   `EMAIL_SEND_FAILED`

------------------------------------------------------------------------

## 3) POST /auth/register/send-code

Resends verification code for a pending user.

### Body

``` json
{
  "pendingUserId": "uuid"
}
```

### Success Response

``` json
{
  "message": "کد تایید ارسال شد"
}
```

### Possible Errors

-   `PENDING_NOT_FOUND`
-   `EMAIL_SEND_FAILED`
-   `TOO_MANY_REQUESTS`
-   `LIMIT_EXCEEDED`

------------------------------------------------------------------------

## 4) POST /auth/register/verify-code

Verifies the code and creates the final user account.

### Body

``` json
{
  "pendingUserId": "uuid",
  "code": "1234"
}
```

### Success Response

``` json
{
  "message": "Registration successful",
  "user": { ... },
  "accessToken": "token"
}
```

### Possible Errors

-   `PENDING_NOT_FOUND`
-   `NO_CODE`
-   `CODE_EXPIRED`
-   `INVALID_CODE`
-   `EMAIL_SEND_FAILED`

------------------------------------------------------------------------

## 5) POST /auth/pending-delete

Deletes a pending registration record.

### Body

``` json
{
  "pendingUserId": "uuid"
}
```

### Success Response

``` json
{
  "message": "کاربر در حالت انتظار حذف شد"
}
```

### Possible Errors

-   `PENDING_NOT_FOUND`

------------------------------------------------------------------------

## 6) POST /auth/login

Logs in via password.

### Body

``` json
{
  "identifier": "example@gmail.com",
  "password": "123456"
}
```

### Success Response

``` json
{
  "message": "Login successful",
  "user": { ... },
  "accessToken": "token"
}
```

### Possible Errors

-   `INVALID_IDENTIFIER_FORMAT`
-   `INVALID_CREDENTIALS`

------------------------------------------------------------------------

## 7) POST /auth/login/send-otp

Requests an OTP for login.

### Body

``` json
{
  "identifier": "example@gmail.com"
}
```

### Success Response

``` json
{
  "message": "کد تایید ارسال شد",
  "verificationId": "uuid"
}
```

### Possible Errors

-   `INVALID_IDENTIFIER_FORMAT`
-   `USER_NOT_FOUND`
-   `EMAIL_SEND_FAILED`
-   `TOO_MANY_REQUESTS`
-   `LIMIT_EXCEEDED`

------------------------------------------------------------------------

## 8) POST /auth/login/verify-otp

Verifies OTP and logs user in.

### Body

``` json
{
  "verificationId": "uuid",
  "code": "1234"
}
```

### Success Response

``` json
{
  "message": "ورود با کد تایید موفقیت‌آمیز بود",
  "user": { ... },
  "accessToken": "token"
}
```

### Possible Errors

-   `OTP_NOT_FOUND`
-   `OTP_EXPIRED`
-   `INVALID_CODE`
-   `TOO_MANY_ATTEMPTS`

------------------------------------------------------------------------

## 9) POST /auth/refresh

Rotates refresh token and returns a new access token.

### Success Response

``` json
{
  "accessToken": "token"
}
```

### Possible Errors

-   `NO_REFRESH_TOKEN`
-   `INVALID_REFRESH_TOKEN`
-   `REFRESH_TOKEN_EXPIRED`
-   `REFRESH_TOKEN_REVOKED`

------------------------------------------------------------------------

## 10) POST /auth/logout

Revokes refresh token.

### Success Response

``` json
{
  "message": "خروج موفق از حساب کاربری"
}
```

------------------------------------------------------------------------

## 11) GET /profile

Returns authenticated user profile.

### Success Response

``` json
{
  "firstName": "",
  "lastName": "",
  "nickname": "",
  "avatarUrl": "",
  "gender": null,
  "birthdate": null
}
```

### Possible Errors

-   `PROFILE_NOT_FOUND`

------------------------------------------------------------------------

## 12) PUT /profile

Updates user profile.

### Body

``` json
{
  "firstName": "Test",
  "lastName": "User",
  "nickname": "tester",
  "gender": "MALE",
  "birthdate": "2000-10-10"
}
```

### Success Response

``` json
{
  "firstName": "Test",
  "lastName": "User",
  "nickname": "tester",
  "avatarUrl": "",
  "gender": "MALE",
  "birthdate": "2000-10-10"
}
```

### Possible Errors

-   `INVALID_GENDER`
-   `INVALID_BIRTHDATE`
-   `AGE_TOO_LOW`

------------------------------------------------------------------------

## 13) GET /user

Returns basic user info.

### Success Response

``` json
{
  "email": "example@gmail.com",
  "phoneNumber": "09120000000"
}
```

### Possible Errors

-   `USER_NOT_FOUND`

------------------------------------------------------------------------

## 14) DELETE /user

Soft deletes user account.

### Success Response

``` json
{
  "message": "کاربر غیرفعال شد"
}
```

### Possible Errors

-   `USER_NOT_FOUND`

------------------------------------------------------------------------

## 15) PUT /user/password

Updates user password.

### Body

``` json
{
  "newPassword": "NewPass123"
}
```

### Success Response

``` json
{
  "message": "پسورد آپدیت شد"
}
```

### Possible Errors

-   `INVALID_PASSWORD`
-   `USER_NOT_FOUND`
-   `PASSWORD_REUSED`

------------------------------------------------------------------------

## 16) POST /events

Creates a new event. Automatically sets PostGIS location, creates a chat, and adds the host as an event member with role `"HOST"`.

### Body

```json
{
  "activityId": "football",
  "name": "بازی دوستانه",
  "description": "توضیحات تستی",
  "latitude": 35.72,
  "longitude": 51.40,
  "startTime": "2025-12-20 18:00:00",
  "maxParticipants": 10
}
```

### Success Response

```json
{
  "id": "uuid",
  "hostId": "uuid",
  "activityId": "football",
  "name": "بازی دوستانه",
  "description": "توضیحات تستی",
  "startTime": "2025-12-20 18:00:00",
  "maxParticipants": 10,
  "chatId": "uuid"
}
```

### Possible Errors

- NO_HOST
- NO_ACTIVITY
- NO_COORDS
- BAD_CAPACITY
- INVALID_START
- HOST_NOT_FOUND
- ACTIVITY_NOT_FOUND

------------------------------------------------------------------------

## 17) GET /events/:id

Returns detailed event information including coordinates, activity, host, and member list.

### Success Response

```json
{
  "id": "uuid",
  "name": "بازی دوستانه",
  "description": "توضیحات",
  "startTime": "2025-12-20 18:00:00",
  "maxParticipants": 10,
  "participantCount": 5,
  "activity": "football",
  "host": "uuid",
  "location": {
    "latitude": 35.72,
    "longitude": 51.40
  },
  "members": [
    {
      "role": "HOST",
      "user": {
        "id": "uuid",
        "profile": {
          "firstName": "علی",
          "lastName": "رضایی",
          "avatarUrl": "..."
        }
      }
    }
  ],
  "chatId": "uuid",
  "isMember": true
}
```

### Possible Errors

- EVENT_NOT_FOUND

------------------------------------------------------------------------

## 18) POST /events/:id/join

Adds the authenticated user to an event as a `"PARTICIPANT"`.

### Success Response

```json
{
  "joined": true,
  "id": "uuid",
  "participantCount": "int"
}
```

### Possible Errors

- EVENT_NOT_FOUND  
- EVENT_STARTED  
- EVENT_FULL  
- ALREADY_JOINED  

------------------------------------------------------------------------

## POST /events/search

Performs an advanced geospatial event search using PostGIS.  
Supports location-based filtering, activity/type filters, date filters, membership filters, field selection, and pagination.

Authentication is required.

### Body

```json
{
  "location": {
    "lat": 35.72,
    "long": 51.40,
    "dist": 5000
  },
  "filter": {
    "activity": ["football", "tennis"],
    "type": "SPORTS",
    "dateFrom": "2025-12-01 00:00:00",
    "dateTo": "2025-12-10 23:59:59",
    "excludePast": true,
    "is_member": true
  },
  "pagination": {
    "cursor": 0,
    "limit": 20
  },
  "fields": ["id", "name", "activity", "location"]
}
```

**Notes:**
*   Only the `location` object is **required**. All other sections (`filter`, `pagination`, `fields`) are optional.
*   All three fields inside `location` (`lat`, `long`, `dist`) must be numbers.

### Logic & Behavior

**Location & Sorting:**
*   Events are included in results only if they satisfy the PostGIS condition: `ST_DWithin(event.location, searchPoint, dist)`.
*   Results are sorted by geometric distance: `ST_Distance(event.location, searchPoint)`.

**Filter (`activity` + `type`):**
If both `activity` (list of IDs) and `type` are provided in the filter, the condition is:  
`(activityId IN activity[]) OR (activity.type = type)`.

**Filter (`is_member`):**

| Value     | Effect                                          |
| :-------- | :---------------------------------------------- |
| Omitted   | No membership filtering applied.                |
| `true`    | Returns only events where the user is a member. |
| `false`   | Returns only events where the user is **NOT** a member. |

**Fields:**
*   If the `fields` array is provided, the response will include **only** the listed fields for each event.
*   If omitted, full event objects are returned.

### Success Response (Full Schema)

```json
[
  {
    "id": "uuid",
    "name": "string",
    "description": "string or null",
    "startTime": "ISO timestamp",
    "participantCount": number,
    "maxParticipants": number,
    "location": {
      "lat": float,
      "long": float,
      "distance": float
    },
    "activity": "activityId",
    "is_host": boolean,
    "isMember": boolean
  }
]
```

### Possible Errors

*   **BAD_LOCATION** - Returned when `lat`, `long`, or `dist` are missing or not valid numbers.
    ```json
    {
      "status": 400,
      "code": "BAD_LOCATION",
      "message": "location.lat, location.long و location.dist باید عدد باشند."
    }
    ```
*   Invalid filter formats.
*   SQL/PostGIS errors.
*   Internal server errors (500).

------------------------------------------------------------------------
## PATCH /event/:id

Updates an existing event.  
Only the event **host** is authorized to perform updates.  
All fields are optional; only provided values are modified.  
If coordinates are updated, the event's PostGIS location is regenerated.

Authentication is required.

### Body

```json
{
  "activityId": "football",
  "name": "عنوان جدید",
  "description": "متن جدید توضیحات",
  "latitude": 35.72,
  "longitude": 51.40,
  "startTime": "2030-01-01 12:00:00",
  "maxParticipants": 20
}
```

**Notes:**
*   None of the fields are required. You may update **any subset** of them.
*   If `latitude` and `longitude` are both provided, the location will be updated via PostGIS.
*   If `startTime` is provided, it must be a valid future date.
*   If `maxParticipants` is provided, it must be greater than zero.
*   `activityId` must reference a valid activity.

### Logic & Behavior

**Authorization:**
*   The user must be the event host (`event.hostId === req.user.id`).
*   Otherwise, the request fails with `NOT_HOST`.

**Validation Rules (only for provided fields):**
*   `activityId`: must exist in Activity table.
*   `startTime`: must be a valid future ISO date.
*   `maxParticipants`: must be > 0.
*   `latitude` + `longitude`: must both be present to update location.

**Partial Updates:**
*   Missing fields are ignored.
*   Only specified values are changed; others remain untouched.

**Location Update:**
*   If coordinates are sent, the service runs:
    - `ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)`
*   Ensures consistent PostGIS behavior with event creation.

### Success Response

```json
{
  "message": "رویداد با موفقیت ویرایش شد"
}
```

### Possible Errors

* **EVENT_NOT_FOUND**  
  Event does not exist or has been deleted.

* **NOT_HOST**  
  The authenticated user is not the event host.

* **INVALID_START**  
  `startTime` is invalid or not in the future.
  
  ```json
  {
    "status": 400,
    "code": "INVALID_START",
    "message": "Start time must be in the future."
  }
  ```

* **BAD_CAPACITY**  
  `maxParticipants` ≤ 0.

* **ACTIVITY_NOT_FOUND**  
  Provided `activityId` does not exist.

* **NO_COORDS**  
  Only one coordinate (`latitude` or `longitude`) was sent; both required together.

* **Internal server errors (500)**  
  Database or PostGIS update failures.

------------------------------------------------------------------------
------------------------------------------------------------------------

## POST /events/:id/join

Adds the authenticated user as a participant of the event.

The event must:

- exist
- not have started
- have available capacity (ignoring removed members)
- not already contain an active membership for the user

Authentication is required.

### Body

```json
{}
```

### Logic & Behavior

**Event checks:**
*   If event does not exist → **EVENT_NOT_FOUND**
*   If start time has passed → **EVENT_STARTED**

**Capacity check:**
*   Only active members (`role != "REMOVED"`) count.
*   If capacity is reached → **EVENT_FULL**

**Membership check:**
*   If a membership record exists with `role = "REMOVED"` → **REMOVED_FROM_EVENT**
*   If a membership record exists with any other role → **ALREADY_JOINED**

**Success:**
Creates a new `EventMember` row with `role = "PARTICIPANT"`.

### Success Response

```json
{
  "joined": true,
  "id": "event-member-id",
  "participantCount": 5
}
```

### Possible Errors

*   **EVENT_NOT_FOUND**
*   **EVENT_STARTED**
*   **EVENT_FULL**
*   **ALREADY_JOINED**
*   **REMOVED_FROM_EVENT**
*   **500** – Internal server errors

------------------------------------------------------------------------

## PATCH /events/:id/remove

Removes a member from an event by membership row ID (`EventMember.id`).  
Only the event host may perform this operation.

Removal is soft: the membership row is updated with `role = "REMOVED"`.

Authentication is required.

### Body

```json
{
  "memberId": "event-member-row-id"
}
```

### Logic & Behavior

**Host check:**
*   If the authenticated user is not the host → **NOT_HOST**

**Membership validation:**
*   If the membership row is not found → **MEMBER_NOT_FOUND**
*   If the membership does not belong to this event → **WRONG_EVENT**
*   Host cannot remove themselves → **SELF_REMOVING**

**Soft removal:**
Sets the member's `role = "REMOVED"`.

### Success Response

```json
{
  "message": "کاربر با موفقیت حذف شد"
}
```

### Possible Errors

*   **EVENT_NOT_FOUND**
*   **NOT_HOST**
*   **MEMBER_NOT_FOUND**
*   **WRONG_EVENT**
*   **SELF_REMOVING**
*   **500** – Internal server errors

------------------------------------------------------------------------

## PATCH /events/:id/allow

Allows a previously removed member to rejoin the event.  
This is a host-only action.

This endpoint deletes the membership row if its role is `"REMOVED"`.  
After deletion, the user may call `/events/:id/join` to join normally.

Authentication is required.

### Body

```json
{
  "memberId": "event-member-row-id"
}
```

### Logic & Behavior

**Host check:**
*   If not the host → **NOT_HOST**

**Membership validation:**
*   If the row is not found → **MEMBER_NOT_FOUND**
*   If the membership belongs to a different event → **WRONG_EVENT**
*   If the row is not in the `REMOVED` state → **MEMBER_NOT_REMOVED**

**Allow rejoin:**
Deletes the `EventMember` row, clearing the removed state.

### Success Response

```json
{
  "message": "کاربر از لیست حذف‌شده‌ها خارج شد و می‌تواند دوباره به رویداد بپیوندد"
}
```

### Possible Errors

*   **EVENT_NOT_FOUND**
*   **NOT_HOST**
*   **MEMBER_NOT_FOUND**
*   **WRONG_EVENT**
*   **MEMBER_NOT_REMOVED**
*   **500** – Internal server errors

------------------------------------------------------------------------

## Health & Observability

### GET /health

Liveness probe. Cheap, no dependencies — used by the container HEALTHCHECK.

``` json
{ "status": "ok" }
```

Always `200` while the process is up.

### GET /ready

Readiness probe. Verifies that Postgres and Redis are reachable.

``` json
{ "status": "ready" }
```

*   `200` — ready
*   `503` — not ready (`{ "status": "not-ready", "error": "<reason>" }`)

### Request correlation id

Every response carries an **`x-request-id`** header. Send your own
`x-request-id` on a request to have it echoed back and used in the server logs,
or let the server generate one. Use this id to correlate a client call with its
backend log lines.

------------------------------------------------------------------------