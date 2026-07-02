const router = require("express").Router();
const controller = require("./auth.controller");

/**
 * @openapi
 * components:
 *   schemas:
 *     IdentifierRequest:
 *       type: object
 *       required: [identifier]
 *       properties:
 *         identifier:
 *           type: string
 *           description: Email or Iranian mobile number (09xxxxxxxxx)
 *           examples:
 *             email:
 *               value: "example@gmail.com"
 *             phone:
 *               value: "09123456789"
 *
 *     PendingRegisterRequest:
 *       type: object
 *       required: [identifier, password]
 *       properties:
 *         identifier:
 *           type: string
 *           description: Email or Iranian mobile number (09xxxxxxxxx)
 *           examples:
 *             email:
 *               value: "example@gmail.com"
 *             phone:
 *               value: "09123456789"
 *         password:
 *           type: string
 *           example: "123456"
 *
 *     PendingRegisterResponse:
 *       type: object
 *       required: [message, pendingUserId]
 *       properties:
 *         message:
 *           type: string
 *           example: "ثبت نام شما در حالت انتظار قرار گرفت"
 *         pendingUserId:
 *           type: string
 *           example: "0bf4f4bb-cd83-45e9-92fb-446a82d8c06c"
 *
 *     PendingDeleteRequest:
 *       type: object
 *       required: [pendingUserId]
 *       properties:
 *         pendingUserId:
 *           type: string
 *           example: "0bf4f4bb-cd83-45e9-92fb-446a82d8c06c"
 *
 *     PendingDeleteResponse:
 *       type: object
 *       required: [message, deleted]
 *       properties:
 *         message:
 *           type: string
 *           example: "کاربری از حالت انتظار خارج شد"
 *         deleted:
 *           type: boolean
 *           example: true
 *
 *     SendOtpResponse:
 *       type: object
 *       required: [message, verificationId]
 *       properties:
 *         message:
 *           type: string
 *           example: "کد تایید ارسال شد"
 *         verificationId:
 *           type: string
 *           example: "5a3c9d2e-5e2a-4c62-9a7e-3f4db0b0f1d1"
 *
 *     ResendOtpRequest:
 *       type: object
 *       required: [verificationId]
 *       properties:
 *         verificationId:
 *           type: string
 *           example: "5a3c9d2e-5e2a-4c62-9a7e-3f4db0b0f1d1"
 *
 *     MessageResponse:
 *       type: object
 *       required: [message]
 *       properties:
 *         message:
 *           type: string
 *           example: "OK"
 *
 *     MessageFaResponse:
 *       type: object
 *       required: [message]
 *       properties:
 *         message:
 *           type: string
 *           example: "موفق"
 *
 *     LoginPasswordRequest:
 *       type: object
 *       required: [identifier, password]
 *       properties:
 *         identifier:
 *           type: string
 *           description: Email or Iranian mobile number (09xxxxxxxxx)
 *           examples:
 *             email:
 *               value: "example@gmail.com"
 *             phone:
 *               value: "09123456789"
 *         password:
 *           type: string
 *           format: password
 *           example: "P@ssw0rd!"
 *
 *     SendRegisterCodeRequest:
 *       type: object
 *       required: [pendingUserId]
 *       properties:
 *         pendingUserId:
 *           type: string
 *           example: "0bf4f4bb-cd83-45e9-92fb-446a82d8c06c"
 *
 *     VerifyRegisterCodeRequest:
 *       type: object
 *       required: [pendingUserId, code]
 *       properties:
 *         pendingUserId:
 *           type: string
 *           example: "0bf4f4bb-cd83-45e9-92fb-446a82d8c06c"
 *         code:
 *           type: string
 *           description: 6-digit code
 *           example: "123456"
 *
 *     VerifyOtpRequest:
 *       type: object
 *       required: [verificationId, code]
 *       properties:
 *         verificationId:
 *           type: string
 *           example: "5a3c9d2e-5e2a-4c62-9a7e-3f4db0b0f1d1"
 *         code:
 *           type: string
 *           description: 6-digit code
 *           example: "123456"
 *
 *     TokensResponse:
 *       type: object
 *       required: [message, user, accessToken]
 *       properties:
 *         message:
 *           type: string
 *           example: "Login successful"
 *         accessToken:
 *           type: string
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *         user:
 *           type: object
 *           properties:
 *             id:
 *               type: string
 *               example: "b6c7f2d1-2f2b-4c3f-9e8a-9fcd0b7a1c22"
 *             email:
 *               type: string
 *               nullable: true
 *               example: "example@gmail.com"
 *             phoneNumber:
 *               type: string
 *               nullable: true
 *               example: "09123456789"
 *             lastLogin:
 *               type: string
 *               nullable: true
 *               example: "2026-01-04T12:00:00.000Z"
 *             createdAt:
 *               type: string
 *               example: "2026-01-01T10:00:00.000Z"
 *             updatedAt:
 *               type: string
 *               example: "2026-01-04T12:00:00.000Z"
 *             deletedAt:
 *               type: string
 *               nullable: true
 *               example: null
 *
 *     ErrorResponse:
 *       type: object
 *       required: [code, message]
 *       properties:
 *         code:
 *           type: string
 *           example: "BAD_REQUEST"
 *         message:
 *           type: string
 *           example: "ورودی نامعتبر است"
 */

/**
 * @openapi
 * /auth/check-exist:
 *   post:
 *     tags: [Auth]
 *     summary: Check if an identifier already exists
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/IdentifierRequest'
 *     responses:
 *       200:
 *         description: Existence checked
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       400:
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/check-exist", controller.checkExist);

/**
 * @openapi
 * /auth/pending-register:
 *   post:
 *     tags: [Auth]
 *     summary: Create a pending registration (before sending verification code)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PendingRegisterRequest'
 *     responses:
 *       200:
 *         description: Pending registration created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PendingRegisterResponse'
 *       400:
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/pending-register", controller.pendingRegister);

/**
 * @openapi
 * /auth/pending-delete:
 *   post:
 *     tags: [Auth]
 *     summary: Delete a pending registration
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PendingDeleteRequest'
 *     responses:
 *       200:
 *         description: Pending registration deleted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PendingDeleteResponse'
 *       400:
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/pending-delete", controller.pendingDelete);

/**
 * @openapi
 * /auth/register/send-code:
 *   post:
 *     tags: [Auth]
 *     summary: Send register verification code to pending user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SendRegisterCodeRequest'
 *     responses:
 *       200:
 *         description: Code sent
 *       400:
 *         description: Bad Request
 */
router.post("/register/send-code", controller.sendCode);

/**
 * @openapi
 * /auth/register/verify-code:
 *   post:
 *     tags: [Auth]
 *     summary: Verify register code and create user + issue tokens
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/VerifyRegisterCodeRequest'
 *     responses:
 *       200:
 *         description: Tokens issued
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TokensResponse'
 *       400:
 *         description: Bad Request
 */
router.post("/register/verify-code", controller.verifyCode);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login with identifier + password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginPasswordRequest'
 *     responses:
 *       200:
 *         description: Tokens issued
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TokensResponse'
 *       400:
 *         description: Bad Request
 *       401:
 *         description: Unauthorized
 */
router.post("/login", controller.login);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Logout (clears refresh token cookie)
 *     responses:
 *       200:
 *         description: Logged out
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageFaResponse'
 */
router.post("/logout", controller.logout);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Refresh access token using refresh token cookie
 *     responses:
 *       200:
 *         description: Tokens issued
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TokensResponse'
 *       401:
 *         description: Unauthorized
 */
router.post("/refresh", controller.refresh);

/**
 * @openapi
 * /auth/send-otp:
 *   post:
 *     tags: [Auth]
 *     summary: Send OTP to identifier (email or phone)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/IdentifierRequest'
 *     responses:
 *       200:
 *         description: OTP sent
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SendOtpResponse'
 *       400:
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/send-otp", controller.sendOtp);

/**
 * @openapi
 * /auth/resend-otp:
 *   post:
 *     tags: [Auth]
 *     summary: Resend OTP using verificationId
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ResendOtpRequest'
 *     responses:
 *       200:
 *         description: OTP resent
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SendOtpResponse'
 *       400:
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/resend-otp", controller.resendOtp);

/**
 * @openapi
 * /auth/verify-otp:
 *   post:
 *     tags: [Auth]
 *     summary: Verify OTP and issue tokens
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/VerifyOtpRequest'
 *     responses:
 *       200:
 *         description: Tokens issued
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TokensResponse'
 *       401:
 *         description: Unauthorized
 */
router.post("/verify-otp", controller.verifyOtp);

module.exports = router;
