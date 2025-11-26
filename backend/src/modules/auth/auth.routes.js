const router = require("express").Router();
const controller = require("./auth.controller");

// --- Registration ---
router.post("/check-exist", controller.checkExist);
router.post("/pending-register", controller.pendingRegister);
router.post("/pending-delete", controller.pendingDelete);
router.post("/register/send-code", controller.sendCode);
router.post("/register/verify-code", controller.verifyCode);


// --- Password login ---
router.post("/login", controller.login);
router.post("/refresh", controller.refresh);
router.post("/logout", controller.logout);

// --- OTP login ---
router.post("/send-otp", controller.sendOtp);
router.post("/resend-otp", controller.resendOtp);
router.post("/verify-otp", controller.verifyOtp);

module.exports = router;
