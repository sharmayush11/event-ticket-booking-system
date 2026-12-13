const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const {
  getMyBookings,
  cancelBooking,
} = require("../controllers/bookingController");

router.get("/me", authMiddleware, getMyBookings);
router.post("/:id/cancel", authMiddleware, cancelBooking);

module.exports = router;