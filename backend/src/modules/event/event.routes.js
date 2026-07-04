const router = require("express").Router();
const { requireAuth } = require("../../middleware/auth.middleware.js");
const controller = require("./event.controller.js");

// NOTE:
// Swagger docs moved to: src/modules/event/event.docs.js

router.post("/", requireAuth, controller.addEvent);
router.post("/search", requireAuth, controller.searchEvents);

router.delete("/:id", requireAuth, controller.deleteEvent);

router.get("/:id", requireAuth, controller.getEvent);
router.patch("/:id", requireAuth, controller.updateEvent);

router.post("/:id/join", requireAuth, controller.joinEvent);
router.post("/:id/leave", requireAuth, controller.leaveEvent);

router.patch("/:id/remove", requireAuth, controller.removeMember);
router.patch("/:id/allow", requireAuth, controller.allowRejoin);

router.patch("/:id/end", requireAuth, controller.endEvent);

router.post("/:id/reviews", requireAuth, controller.createReview);
router.get("/:id/reviews/all", requireAuth, controller.listReviews);
router.get("/:id/reviews", requireAuth, controller.getReview);
router.patch("/:id/reviews", requireAuth, controller.updateReview);
router.delete("/:id/reviews", requireAuth, controller.deleteReview);

module.exports = router;
