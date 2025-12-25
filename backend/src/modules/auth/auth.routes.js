const router = require("express").Router();
const controller = require("./auth.controller");

/**
 * @openapi
 * tags:
 *   - name: Auth
 *     description: Authentication and registration
 *
 * components:
 *   schemas:
 *     IdentifierRequest:
 *       type: object
 *       required: [identifier]
 *       properties:
 *         identifier:
 *           type: string
 *           description: Email or phone number
 *           example: example@gmail.com
 *
 *     PendingDeleteRequest:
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
 *           description: OTP/verification code
 *           example: "1234"
 *
 *     LoginPasswordRequest:
 *       type: object
 *       required: [identifier, password]
 *       properties:
 *         identifier:
 *           type: string
 *           example: example@gmail.com
 *         password:
 *           type: string
 *           format: password
 *           example: "P@ssw0rd!"
 *
 *     SendOtpResponse:
 *       type: object
 *       required: [message, verificationId]
 *       properties:
 *         message:
 *           type: string
 *           example: OTP sent
 *         verificationId:
 *           type: string
 *           example: "5a3c9d2e-5e2a-4c62-9a7e-3f4db0b0f1d1"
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
 *           example: "1234"
 *
 *     TokensResponse:
 *       type: object
 *       required: [accessToken]
 *       properties:
 *         accessToken:
 *           type: string
 *           description: JWT access token (use in Authorization header)
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *
 *     MessageResponse:
 *       type: object
 *       required: [message]
 *       properties:
 *         message:
 *           type: string
 *           example: OK
 *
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
 *         description: OK
 *       400:
 *         description: Bad Request
 */
router.post("/check-exist", controller.checkExist);

/**
 * @openapi
 * /auth/pending-register:
 *   post:
 *     tags: [Auth]
 *     summary: Create a pending registration
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/IdentifierRequest'
 *     responses:
 *       200:
 *         description: Pending registration created
 *       400:
 *         description: Bad Request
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
 *       400:
 *         description: Bad Request
 */
router.post("/pending-delete", controller.pendingDelete);

/**
 * @openapi
 * /auth/register/send-code:
 *   post:
 *     tags: [Auth]
 *     summary: Send registration verification code
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/IdentifierRequest'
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
 *     summary: Verify registration code and issue tokens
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
 *     summary: Login with identifier and password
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
 *       401:
 *         description: Unauthorized
 */
router.post("/login", controller.login);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Refresh the access token
 *     description: Requires refresh token cookie (HttpOnly). Returns a new access token.
 *     responses:
 *       200:
 *         description: New access token issued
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
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Logout
 *     description: Invalidates refresh token (cookie-based) and logs out.
 *     responses:
 *       200:
 *         description: Logged out
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       401:
 *         description: Unauthorized
 */
router.post("/logout", controller.logout);

/**
 * @openapi
 * /auth/send-otp:
 *   post:
 *     tags: [Auth]
 *     summary: Send OTP for login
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
 */
router.post("/send-otp", controller.sendOtp);

/**
 * @openapi
 * /auth/resend-otp:
 *   post:
 *     tags: [Auth]
 *     summary: Resend OTP for login
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/IdentifierRequest'
 *     responses:
 *       200:
 *         description: OTP resent
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SendOtpResponse'
 *       400:
 *         description: Bad Request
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
