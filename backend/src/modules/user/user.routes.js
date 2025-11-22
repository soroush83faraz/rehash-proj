const express = require("express");
const router = express.Router();

const { requireAuth } = require("../../middleware/auth.middleware.js");
const {
  getUserInfo,
  softDeleteUser,
  changePassword
} = require("./user.controller.js");

router.get("/", requireAuth, getUserInfo);
router.delete("/", requireAuth, softDeleteUser);
router.put("/password", requireAuth, changePassword);

module.exports = router;
