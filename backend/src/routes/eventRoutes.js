const { bookEvent } = require("../controllers/bookingController");
const express = require("express");
const router = express.Router();

const {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
} = require("../controllers/eventController");

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

// Get all upcoming events
router.get("/", getUpcomingEvents);
router.get("/search", searchEvents);

// Create event (Admin only)
router.post(
  "/",
  authMiddleware,
  authorizeRoles("admin"),
  createEvent
);
router.put(
  "/:id",
  authMiddleware,
  authorizeRoles("admin"),
  updateEvent
);
// Delete event (Admin only)
router.delete(
  "/:id",
  authMiddleware,
  authorizeRoles("admin"),
  deleteEvent
);
// Add seats to event (Admin only)
router.post(
  "/:id/add-seats",
  authMiddleware,
  authorizeRoles("admin"),
  addSeats
);
// Book event tickets (Authenticated users)
router.post(
  "/:id/book",
  authMiddleware,
  bookEvent
);

module.exports = router;