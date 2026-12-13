const Event = require("../models/Event");
const Booking = require("../models/Booking");

const bookEvent = async (req, res) => {
  try {
    const { tickets } = req.body;

    if (!Number.isInteger(tickets) || tickets < 1) {
      return res.status(400).json({
        message: "Tickets must be a positive whole number",
      });
    }

    const event = await Event.findOneAndUpdate(
      {
        _id: req.params.id,
        date: { $gt: new Date() },
        seatsAvailable: { $gte: tickets },
      },
      {
        $inc: { seatsAvailable: -tickets },
      },
      { returnDocument: "after" }
    );

    if (!event) {
      const existingEvent = await Event.findById(req.params.id);

      if (!existingEvent) {
        return res.status(404).json({
          message: "Event not found",
        });
      }

      if (existingEvent.date <= new Date()) {
        return res.status(400).json({
          message: "Cannot book past events",
        });
      }

      return res.status(400).json({
        message: "Insufficient seats available",
      });
    }

    try {
      const booking = await Booking.create({
        user: req.user.id,
        event: event._id,
        tickets,
        priceAtBooking: event.ticketPrice,
      });

      return res.status(201).json({
        message: "Tickets booked successfully",
        booking,
      });
    } catch (error) {
      await Event.findByIdAndUpdate(event._id, {
        $inc: { seatsAvailable: tickets },
      });

      throw error;
    }
  } catch (error) {
    console.error("Booking error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user.id,
    })
      .populate("event")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get bookings error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    if (booking.user.toString() !== req.user.id) {
      return res.status(403).json({
        message: "You cannot cancel another user's booking",
      });
    }

    if (booking.status === "cancelled") {
      return res.status(400).json({
        message: "Booking is already cancelled",
      });
    }

    const event = await Event.findById(booking.event);

    if (!event) {
      return res.status(404).json({
        message: "Event not found",
      });
    }

    if (event.date <= new Date()) {
      return res.status(400).json({
        message: "Cannot cancel booking after event starts",
      });
    }

    // Atomically cancel only if booking is still booked
    const cancelledBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        user: req.user.id,
        status: "booked",
      },
      {
        $set: { status: "cancelled" },
      },
      {
        returnDocument: "after",
      }
    );

    if (!cancelledBooking) {
      return res.status(400).json({
        message: "Booking is already cancelled",
      });
    }

    // Restore seats
    await Event.findByIdAndUpdate(event._id, {
      $inc: { seatsAvailable: booking.tickets },
    });

    return res.status(200).json({
      message: "Booking cancelled successfully",
      booking: cancelledBooking,
    });
  } catch (error) {
    console.error("Cancel booking error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

module.exports = {
  bookEvent,
  getMyBookings,
  cancelBooking,
};