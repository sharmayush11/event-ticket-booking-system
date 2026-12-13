const mongoose = require("mongoose");
const Event = require("../src/models/Event");

describe("Event Model", () => {
  test("should create an event with valid data", () => {
    const event = new Event({
      eventCode: "EVT001",
      name: "Tech Conference 2026",
      venue: "Delhi",
      category: "conference",
      date: new Date("2026-12-20T10:00:00"),
      ticketPrice: 999,
      seatsAvailable: 100,
    });

    const error = event.validateSync();

    expect(error).toBeUndefined();
  });

  test("should require all mandatory fields", () => {
    const event = new Event({});

    const error = event.validateSync();

    expect(error).toBeDefined();

    expect(error.errors.eventCode).toBeDefined();
    expect(error.errors.name).toBeDefined();
    expect(error.errors.venue).toBeDefined();
    expect(error.errors.category).toBeDefined();
    expect(error.errors.date).toBeDefined();
    expect(error.errors.ticketPrice).toBeDefined();
    expect(error.errors.seatsAvailable).toBeDefined();
  });
});