const router = require("express").Router();
const controller = require("./auth.controller");

router.post("/check-exist", controller.checkExist);
router.post("/pending-register", controller.pendingRegister);
router.post("/register/send-code", controller.sendCode);
router.post("/register/verify-code", controller.verifyCode);

router.post("/login", controller.login);
router.post("/refresh", controller.refresh);
router.post("/logout", controller.logout);

module.exports = router;
