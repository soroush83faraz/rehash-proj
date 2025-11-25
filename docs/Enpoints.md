# Rehash Backend API Documentation
Version: v1
Audience: Frontend Developers

## 🔐 AUTH MODULE

### 1) POST /auth/check-exist
Check if an email or phone number already exists.

**Body**
```
{
  "identifier": "09904969220"
}
```

**Success**
```
{
  "exists": false,
  "status": "available",
  "source": null
}
```

| status | meaning |
|--------|---------|
| active | User already registered |
| pending | Pending registration |
| available | Free to register |

**Errors**
- INVALID_IDENTIFIER_FORMAT: فرمت شماره یا ایمیل معتبر نیست


### 2) POST /auth/pending-register
Starts registration, creates pending user, sends OTP.

**Body**
```
{
  "identifier": "09904969220",
  "password": "123456"
}
```

**Success**
```
{
  "message": "کاربر در انتظار تایید",
  "pendingUserId": "uuid"
}
```

**Errors**
- INVALID_IDENTIFIER_FORMAT  
- ALREADY_REGISTERED  
- ALREADY_PENDING  
- EMAIL_SEND_FAILED  


### 3) POST /auth/register/send-code

**Body**
```
{ "pendingUserId": "uuid" }
```

**Success**
```
{ "message": "کد تایید ارسال شد" }
```

**Errors**
- PENDING_NOT_FOUND  
- EMAIL_SEND_FAILED  


### 4) POST /auth/register/verify-code

**Body**
```
{
  "pendingUserId": "uuid",
  "code": "1234"
}
```

**Success**
```
{
  "message": "Registration successful",
  "user": {...},
  "accessToken": "xxx"
}
```

**Errors**
- PENDING_NOT_FOUND  
- NO_CODE  
- CODE_EXPIRED  
- INVALID_CODE  


### 5) POST /auth/login

**Body**
```
{
  "identifier": "09904969220",
  "password": "123456"
}
```

**Success**
```
{
  "message": "ورود موفق",
  "user": {...},
  "accessToken": "xxx"
}
```

**Errors**
- INVALID_IDENTIFIER_FORMAT  
- INVALID_CREDENTIALS  


### 6) POST /auth/refresh

**Cookies**
refreshToken

**Success**
```
{ "accessToken": "xxx" }
```

**Errors**
- NO_REFRESH_TOKEN  
- INVALID_REFRESH_TOKEN  
- REFRESH_TOKEN_EXPIRED  
- REFRESH_TOKEN_REVOKED  


### 7) POST /auth/logout

Revokes refresh token + clears cookie.

---

## 👤 USER MODULE

### GET /user

**Success**
```
{
  "email": "...",
  "phoneNumber": "..."
}
```

**Errors**
- USER_NOT_FOUND


### DELETE /user
Soft deletes the user.

**Success**
```
{ "message": "کاربر غیرفعال شد" }
```

**Errors**
- USER_NOT_FOUND


### PUT /user/password

**Body**
```
{ "newPassword": "newPass123" }
```

**Success**
```
{ "message": "پسورد آپدیت شد" }
```

**Errors**
- INVALID_PASSWORD  
- USER_NOT_FOUND  
- PASSWORD_REUSED  


---

## 🧑‍💼 PROFILE MODULE

### GET /profile

**Success**
```
{
  "firstName": "",
  "lastName": "",
  "birthdate": "YYYY-MM-DD",
  "avatarUrl": "",
  "gender": "MALE"
}
```

**Errors**
- PROFILE_NOT_FOUND  


### PUT /profile

**Body**
```
{
  "firstName": "",
  "lastName": "",
  "gender": "MALE",
  "birthdate": "2020-10-12"
}
```

**Success**
(updated profile JSON)

**Errors**
- INVALID_GENDER  
- INVALID_BIRTHDATE  


---
