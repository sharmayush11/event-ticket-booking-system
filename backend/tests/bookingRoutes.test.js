const dotenv = require("dotenv");
dotenv.config({ path: ".env.test" });

const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const request = require("supertest");

const app = require("../src/app");
const Event = require("../src/models/Event");
const Booking = require("../src/models/Booking");

describe("GET /api/bookings/me", () => {
  const userId = new mongoose.Types.ObjectId();
  const otherUserId = new mongoose.Types.ObjectId();

  const userToken = jwt.sign(
    { id: userId.toString(), role: "user" },
    process.env.JWT_SECRET
  );

  const createEvent = () =>
    Event.create({
      eventCode: `BOOK${Math.random().toString(36).slice(2, 8)}`,
      name: "Tech Conference",
      venue: "Delhi",
      category: "conference",
      date: new Date(Date.now() + 10 * 86400000),
      ticketPrice: 999,
      seatsAvailable: 100,
    });

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI);
  });

  afterEach(async () => {
    await Booking.deleteMany({});
    await Event.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  test("User can view their own bookings", async () => {
    const event = await createEvent();

    await Booking.create({
      user: userId,
      event: event._id,
      tickets: 2,
      priceAtBooking: 999,
    });

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
  });

  test("Reject request without authentication", async () => {
    const response = await request(app).get("/api/bookings/me");

    expect(response.statusCode).toBe(401);
  });

  test("User should not see other users' bookings", async () => {
    const event = await createEvent();

    await Booking.create({
      user: otherUserId,
      event: event._id,
      tickets: 2,
      priceAtBooking: 999,
    });

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.bookings).toHaveLength(0);
  });
});
describe("POST /api/bookings/:id/cancel", () => {
  const userId = new mongoose.Types.ObjectId();
  const otherUserId = new mongoose.Types.ObjectId();

  const userToken = jwt.sign(
    { id: userId.toString(), role: "user" },
    process.env.JWT_SECRET
  );

  const otherUserToken = jwt.sign(
    { id: otherUserId.toString(), role: "user" },
    process.env.JWT_SECRET
  );beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }
});

afterEach(async () => {
  await Booking.deleteMany({});
  await Event.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.close();
});

  const createBooking = async () => {
    const event = await Event.create({
      eventCode: `CANCEL${Math.random().toString(36).slice(2, 8)}`,
      name: "Tech Conference",
      venue: "Delhi",
      category: "conference",
      date: new Date(Date.now() + 10 * 86400000),
      ticketPrice: 999,
      seatsAvailable: 98,
    });

    const booking = await Booking.create({
      user: userId,
      event: event._id,
      tickets: 2,
      priceAtBooking: 999,
    });

    return { event, booking };
  };

  test("User can cancel their own booking and seats are restored", async () => {
    const { event, booking } = await createBooking();

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(200);

    const updatedBooking = await Booking.findById(booking._id);
    const updatedEvent = await Event.findById(event._id);

    expect(updatedBooking.status).toBe("cancelled");
    expect(updatedEvent.seatsAvailable).toBe(100);
  });

  test("Reject cancellation without authentication", async () => {
    const { booking } = await createBooking();

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`);

    expect(response.statusCode).toBe(401);
  });

  test("User cannot cancel another user's booking", async () => {
    const { booking } = await createBooking();

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${otherUserToken}`);

    expect(response.statusCode).toBe(403);
  });

  test("Reject cancellation after event starts", async () => {
    const { event, booking } = await createBooking();

    event.date = new Date(Date.now() - 86400000);
    await event.save();

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(400);
  });

  test("Reject cancelling an already cancelled booking", async () => {
    const { booking } = await createBooking();

    booking.status = "cancelled";
    await booking.save();

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(400);
  });
});