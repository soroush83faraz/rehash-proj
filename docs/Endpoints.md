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
  "startTime": "2025-12-20T18:00:00.000Z",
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
  "startTime": "2025-12-20T18:00:00.000Z",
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
  "createdAt": "2025-12-01T10:00:00.000Z",
  "description": "توضیحات",
  "startTime": "2025-12-20T18:00:00.000Z",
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
  "eventId": "uuid",
  "userId": "uuid",
  "role": "PARTICIPANT",
  "participantCount": 6
}
```

### Possible Errors

- EVENT_NOT_FOUND  
- EVENT_STARTED  
- EVENT_FULL  
- ALREADY_JOINED  

------------------------------------------------------------------------

## 19) POST /events/search

Performs a geospatial search using PostGIS, with optional activity and type filtering.

### Body

```json
{
  "location": {
    "lat": 35.72,
    "long": 51.40,
    "dist": 20000
  },
  "filter": {
    "activity": ["football"],
    "type": "SPORTS",
    "excludePast": true
  },
  "pagination": {
    "cursor": 0,
    "limit": 20
  },
  "fields": ["id", "name", "activity", "location"]
}
```

### Success Response

```json
[
  {
    "id": "uuid",
    "name": "بازی دوستانه",
    "description": "توضیحات",
    "startTime": "2025-12-10T16:00:00.000Z",
    "participantCount": 8,
    "maxParticipants": 12,
    "location": {
      "lat": 35.72,
      "long": 51.39,
      "distance": 123.45
    },
    "activity": "football",
    "host": "uuid",
    "isMember": false
  }
]
```

### Possible Errors

- BAD_LOCATION

------------------------------------------------------------------------