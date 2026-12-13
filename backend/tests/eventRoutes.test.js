const dotenv = require("dotenv");
dotenv.config({ path: ".env.test" });

const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const request = require("supertest");

const app = require("../src/app");
const Event = require("../src/models/Event");

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
});

afterEach(async () => {
  await Event.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe("POST /api/events", () => {
  const adminToken = jwt.sign(
    { id: "admin123", role: "admin" },
    process.env.JWT_SECRET
  );

  const userToken = jwt.sign(
    { id: "user123", role: "user" },
    process.env.JWT_SECRET
  );

  const eventData = {
    eventCode: "EVT001",
    name: "Tech Conference 2026",
    venue: "Delhi",
    category: "conference",
    date: "2026-12-20T10:00:00",
    ticketPrice: 999,
    seatsAvailable: 100,
  };

  test("should return 401 if token is missing", async () => {
    const response = await request(app)
      .post("/api/events")
      .send(eventData);

    expect(response.statusCode).toBe(401);
  });

  test("should return 403 if normal user tries to create an event", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(eventData);

    expect(response.statusCode).toBe(403);
  });

  test("should create an event if admin is authenticated", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventData);

    expect(response.statusCode).toBe(201);
    expect(response.body.event.eventCode).toBe("EVT001");
    expect(response.body.event.name).toBe("Tech Conference 2026");
  });

  test("should reject event creation if required fields are missing", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Incomplete Event" });

    expect(response.statusCode).toBe(400);
  });

  test("should reject duplicate event codes", async () => {
    await Event.create(eventData);

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventData);

    expect(response.statusCode).toBe(409);
  });
});
describe("GET /api/events", () => {
  const createEventData = (overrides = {}) => ({
    eventCode: `EVT${Math.random().toString(36).slice(2, 8)}`,
    name: "Tech Conference",
    venue: "Delhi",
    category: "conference",
    date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    ticketPrice: 999,
    seatsAvailable: 100,
    ...overrides,
  });

  test("should return all upcoming events", async () => {
    const event = await Event.create(createEventData());

    const response = await request(app).get("/api/events");

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].eventCode).toBe(event.eventCode);
  });

  test("should not return past events", async () => {
    await Event.create(
      createEventData({
        eventCode: "PAST001",
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      })
    );

    const response = await request(app).get("/api/events");

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(0);
  });

  test("should sort events by date in ascending order", async () => {
    await Event.create(
      createEventData({
        eventCode: "LATER001",
        date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      })
    );

    await Event.create(
      createEventData({
        eventCode: "SOONER001",
        date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      })
    );

    const response = await request(app).get("/api/events");

    expect(response.statusCode).toBe(200);
    expect(response.body.events[0].eventCode).toBe("SOONER001");
    expect(response.body.events[1].eventCode).toBe("LATER001");
  });

  test("should return an empty array when no upcoming events exist", async () => {
    const response = await request(app).get("/api/events");

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toEqual([]);
  });
});
describe("GET /api/events/search", () => {
  const createEventData = (overrides = {}) => ({
    eventCode: `EVT${Math.random().toString(36).slice(2, 8)}`,
    name: "Tech Conference",
    venue: "Delhi",
    category: "conference",
    date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    ticketPrice: 999,
    seatsAvailable: 100,
    ...overrides,
  });

  test("should search events by name", async () => {
    await Event.create(createEventData({
      name: "JavaScript Workshop",
    }));

    await Event.create(createEventData({
      name: "Music Festival",
    }));

    const response = await request(app)
      .get("/api/events/search?name=JavaScript");

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].name).toBe("JavaScript Workshop");
  });

  test("should search events by venue", async () => {
    await Event.create(createEventData({
      venue: "Mumbai Stadium",
    }));

    await Event.create(createEventData({
      eventCode: "EVT002",
      venue: "Delhi Arena",
    }));

    const response = await request(app)
      .get("/api/events/search?venue=Mumbai");

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].venue).toBe("Mumbai Stadium");
  });

  test("should filter events by category", async () => {
    await Event.create(createEventData({
      category: "concert",
    }));

    await Event.create(createEventData({
      eventCode: "EVT003",
      category: "sports",
    }));

    const response = await request(app)
      .get("/api/events/search?category=concert");

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].category).toBe("concert");
  });

  test("should filter events by date range", async () => {
    const startDate = new Date(Date.now() + 5 * 86400000);
    const endDate = new Date(Date.now() + 15 * 86400000);

    await Event.create(createEventData({
      date: new Date(Date.now() + 10 * 86400000),
    }));

    await Event.create(createEventData({
      eventCode: "EVT004",
      date: new Date(Date.now() + 20 * 86400000),
    }));

    const response = await request(app)
      .get(`/api/events/search?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
  });

  test("should filter events by price range", async () => {
    await Event.create(createEventData({
      ticketPrice: 500,
    }));

    await Event.create(createEventData({
      eventCode: "EVT005",
      ticketPrice: 5000,
    }));

    const response = await request(app)
      .get("/api/events/search?minPrice=400&maxPrice=1000");

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].ticketPrice).toBe(500);
  });
});
describe("PUT /api/events/:id", () => {
  const adminToken = jwt.sign(
    { id: "admin123", role: "admin" },
    process.env.JWT_SECRET
  );

  const userToken = jwt.sign(
    { id: "user123", role: "user" },
    process.env.JWT_SECRET
  );

  const eventData = {
    eventCode: "UPDATE001",
    name: "Tech Conference",
    venue: "Delhi",
    category: "conference",
    date: new Date(Date.now() + 10 * 86400000),
    ticketPrice: 999,
    seatsAvailable: 100,
  };

  test("should update an event if admin is authenticated", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Conference" });

    expect(response.statusCode).toBe(200);
    expect(response.body.event.name).toBe("Updated Conference");
  });

  test("should return 401 if token is missing", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .send({ name: "Updated Conference" });

    expect(response.statusCode).toBe(401);
  });

  test("should return 403 if normal user tries to update an event", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Updated Conference" });

    expect(response.statusCode).toBe(403);
  });

  test("should return 404 if event does not exist", async () => {
    const fakeId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .put(`/api/events/${fakeId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Conference" });

    expect(response.statusCode).toBe(404);
  });
});
describe("DELETE /api/events/:id", () => {
  const adminToken = jwt.sign(
    { id: "admin123", role: "admin" },
    process.env.JWT_SECRET
  );

  const userToken = jwt.sign(
    { id: "user123", role: "user" },
    process.env.JWT_SECRET
  );

  test("should delete an event if admin is authenticated", async () => {
    const event = await Event.create({
      eventCode: "DELETE001",
      name: "Tech Conference",
      venue: "Delhi",
      category: "conference",
      date: new Date(Date.now() + 10 * 86400000),
      ticketPrice: 999,
      seatsAvailable: 100,
    });

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Event deleted successfully");

    const deletedEvent = await Event.findById(event._id);
    expect(deletedEvent).toBeNull();
  });

  test("should return 401 if token is missing", async () => {
    const event = await Event.create({
      eventCode: "DELETE002",
      name: "Music Festival",
      venue: "Mumbai",
      category: "concert",
      date: new Date(Date.now() + 10 * 86400000),
      ticketPrice: 500,
      seatsAvailable: 50,
    });

    const response = await request(app)
      .delete(`/api/events/${event._id}`);

    expect(response.statusCode).toBe(401);
  });

  test("should return 403 if normal user tries to delete an event", async () => {
    const event = await Event.create({
      eventCode: "DELETE003",
      name: "Sports Event",
      venue: "Delhi",
      category: "sports",
      date: new Date(Date.now() + 10 * 86400000),
      ticketPrice: 700,
      seatsAvailable: 80,
    });

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(403);
  });

  test("should return 404 if event does not exist", async () => {
    const fakeId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .delete(`/api/events/${fakeId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(404);
  });
});
describe("POST /api/events/:id/add-seats", () => {
  const adminToken = jwt.sign(
    { id: "admin123", role: "admin" },
    process.env.JWT_SECRET
  );

  const userToken = jwt.sign(
    { id: "user123", role: "user" },
    process.env.JWT_SECRET
  );

  const eventData = {
    eventCode: "ADDSEATS001",
    name: "Tech Conference",
    venue: "Delhi",
    category: "conference",
    date: new Date(Date.now() + 10 * 86400000),
    ticketPrice: 999,
    seatsAvailable: 100,
  };

  test("Admin can add seats to an existing event", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.statusCode).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(150);
  });

  test("Reject adding seats without authentication", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .send({ seats: 50 });

    expect(response.statusCode).toBe(401);
  });

  test("Reject adding seats for a normal user", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 50 });

    expect(response.statusCode).toBe(403);
  });

  test("Reject invalid seat quantity", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: -5 });

    expect(response.statusCode).toBe(400);
  });
});
describe("POST /api/events/:id/book", () => {
  const userId = new mongoose.Types.ObjectId();

const userToken = jwt.sign(
  { id: userId.toString(), role: "user" },
  process.env.JWT_SECRET
);

  const eventData = {
    eventCode: "BOOK001",
    name: "Tech Conference",
    venue: "Delhi",
    category: "conference",
    date: new Date(Date.now() + 10 * 86400000),
    ticketPrice: 999,
    seatsAvailable: 100,
  };

  test("User can book tickets successfully", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.statusCode).toBe(201);
    expect(response.body.booking.tickets).toBe(2);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.seatsAvailable).toBe(98);
  });

  test("Reject booking without authentication", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .send({ tickets: 2 });

    expect(response.statusCode).toBe(401);
  });

  test("Reject booking when seats are insufficient", async () => {
    const event = await Event.create({
      ...eventData,
      seatsAvailable: 1,
    });

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.statusCode).toBe(400);
  });

  test("Reject booking for past events", async () => {
    const event = await Event.create({
      ...eventData,
      date: new Date(Date.now() - 86400000),
    });

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.statusCode).toBe(400);
  });

  test("Reject invalid ticket quantity", async () => {
    const event = await Event.create(eventData);

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 0 });

    expect(response.statusCode).toBe(400);
  });
});