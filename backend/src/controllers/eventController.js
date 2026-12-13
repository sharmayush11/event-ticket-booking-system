const Event = require("../models/Event");
const Booking = require("../models/Booking");
// Create Event
const createEvent = async (req, res) => {
  try {
    const {
      eventCode,
      name,
      venue,
      category,
      date,
      ticketPrice,
      seatsAvailable,
    } = req.body;

    const existingEvent = await Event.findOne({ eventCode });

    if (existingEvent) {
      return res.status(409).json({
        message: "Event code already exists",
      });
    }

    const event = await Event.create({
      eventCode,
      name,
      venue,
      category,
      date,
      ticketPrice,
      seatsAvailable,
    });

    return res.status(201).json({
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Event code already exists",
      });
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Create event error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get Upcoming Events
const getUpcomingEvents = async (req, res) => {
  try {
    const events = await Event.find({
      date: { $gt: new Date() },
    }).sort({ date: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Get events error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};
// Search Events
// Search Events
const searchEvents = async (req, res) => {
  try {
    const {
      name,
      venue,
      category,
      startDate,
      endDate,
      minPrice,
      maxPrice,
    } = req.query;

    const filter = {
      date: { $gt: new Date() },
    };

    // Validate price filters
    if (minPrice !== undefined || maxPrice !== undefined) {
      const min = Number(minPrice);
      const max = Number(maxPrice);

      if (
        (minPrice !== undefined && (!Number.isFinite(min) || min < 0)) ||
        (maxPrice !== undefined && (!Number.isFinite(max) || max < 0))
      ) {
        return res.status(400).json({
          message: "Price must be a valid non-negative number",
        });
      }

      if (minPrice !== undefined && maxPrice !== undefined && min > max) {
        return res.status(400).json({
          message: "Minimum price cannot exceed maximum price",
        });
      }

      filter.ticketPrice = {};

      if (minPrice !== undefined) filter.ticketPrice.$gte = min;
      if (maxPrice !== undefined) filter.ticketPrice.$lte = max;
    }

    // Validate date filters
    if (startDate || endDate) {
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      if (
        (start && Number.isNaN(start.getTime())) ||
        (end && Number.isNaN(end.getTime()))
      ) {
        return res.status(400).json({
          message: "Please provide valid dates",
        });
      }

      if (start && end && start > end) {
        return res.status(400).json({
          message: "Start date cannot be after end date",
        });
      }

      if (start) filter.date.$gte = start;
      if (end) filter.date.$lte = end;
    }

    if (name) {
      filter.name = { $regex: name, $options: "i" };
    }

    if (venue) {
      filter.venue = { $regex: venue, $options: "i" };
    }

    if (category) {
      filter.category = category.toLowerCase();
    }

    const events = await Event.find(filter).sort({ date: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Search events error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Update Event
const updateEvent = async (req, res) => {
  try {
    const {
      eventCode,
      name,
      venue,
      category,
      date,
      ticketPrice,
      seatsAvailable,
    } = req.body;

    // Seats must be managed through the Add Seats API
    if (seatsAvailable !== undefined) {
      return res.status(400).json({
        message: "Use the add-seats API to update available seats",
      });
    }

    const updates = {};

    if (eventCode !== undefined) {
      updates.eventCode = eventCode.trim().toUpperCase();

      const existingEvent = await Event.findOne({
        eventCode: updates.eventCode,
        _id: { $ne: req.params.id },
      });

      if (existingEvent) {
        return res.status(409).json({
          message: "Event code already exists",
        });
      }
    }

    if (name !== undefined) updates.name = name;
    if (venue !== undefined) updates.venue = venue;
    if (category !== undefined) updates.category = category;
    if (date !== undefined) updates.date = date;
    if (ticketPrice !== undefined) updates.ticketPrice = ticketPrice;

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!event) {
      return res.status(404).json({
        message: "Event not found",
      });
    }

    return res.status(200).json({
      message: "Event updated successfully",
      event,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Event code already exists",
      });
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Update event error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Delete Event
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        message: "Event not found",
      });
    }

    const activeBookings = await Booking.exists({
      event: event._id,
      status: "booked",
    });

    if (activeBookings) {
      return res.status(400).json({
        message: "Cannot delete event with active bookings",
      });
    }

    await Event.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      message: "Event deleted successfully",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid event ID",
      });
    }

    console.error("Delete event error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Add Seats to Event (Admin only)
const addSeats = async (req, res) => {
  try {
    const { seats } = req.body;

    if (!Number.isInteger(seats) || seats <= 0) {
      return res.status(400).json({
        message: "Seats must be a positive whole number",
      });
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { $inc: { seatsAvailable: seats } },
      { returnDocument: "after", runValidators: true }
    );

    if (!event) {
      return res.status(404).json({
        message: "Event not found",
      });
    }

    return res.status(200).json({
      message: "Seats added successfully",
      event,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid event ID",
      });
    }

    console.error("Add seats error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};