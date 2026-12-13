const mongoose = require("mongoose");
const Booking = require("../src/models/Booking");

describe("Booking Model", () => {
  const validBooking = {
    user: new mongoose.Types.ObjectId(),
    event: new mongoose.Types.ObjectId(),
    tickets: 2,
    priceAtBooking: 999,
  };

  test("should create a valid booking", async () => {
    const booking = new Booking(validBooking);

    await expect(booking.validate()).resolves.toBeUndefined();
  });

  test("should reject booking without user", async () => {
    const booking = new Booking({
      ...validBooking,
      user: undefined,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  test("should reject booking without event", async () => {
    const booking = new Booking({
      ...validBooking,
      event: undefined,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  test("should reject invalid ticket quantity", async () => {
    const booking = new Booking({
      ...validBooking,
      tickets: 0,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  test("should reject decimal ticket quantity", async () => {
    const booking = new Booking({
      ...validBooking,
      tickets: 1.5,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  test("should set booking status as booked by default", () => {
    const booking = new Booking(validBooking);

    expect(booking.status).toBe("booked");
  });
});