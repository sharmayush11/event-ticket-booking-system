const User = require("../src/models/User");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config({ path: ".env.test" });
const request = require("supertest");
const app = require("../src/app");

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;

  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.connection.close();
});
describe("POST /api/auth/register", () => {
  test("should reject registration when required fields are missing", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({});

    expect(response.statusCode).toBe(400);

    expect(response.body).toHaveProperty(
      "message",
      "Name, email and password are required"
    );
  });

  test("should reject registration with an invalid email", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Ayush",
        email: "invalid-email",
        password: "password123",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body).toHaveProperty(
      "message",
      "Please provide a valid email address"
    );
  });
});
test("should reject registration with an already registered email", async () => {
  await User.create({
    name: "Existing User",
    email: "ayush@example.com",
    password: "hashedpassword123",
  });

  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Ayush",
      email: "ayush@example.com",
      password: "password123",
    });

  expect(response.statusCode).toBe(409);

  expect(response.body).toHaveProperty(
    "message",
    "Email already registered"
  );
});
test("should store the password in hashed form", async () => {
  await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test User",
      email: "hash@example.com",
      password: "password123",
    });

  const user = await User.findOne({ email: "hash@example.com" });

  expect(user.password).not.toBe("password123");

  const isPasswordValid = await require("bcryptjs").compare(
    "password123",
    user.password
  );

  expect(isPasswordValid).toBe(true);
});
test("should store email in lowercase", async () => {
  await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test User",
      email: "AYUSH@GMAIL.COM",
      password: "password123",
    });

  const user = await User.findOne({
    email: "ayush@gmail.com",
  });

  expect(user).not.toBeNull();
  expect(user.email).toBe("ayush@gmail.com");
});
test("should reject login when user does not exist", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "unknown@example.com",
      password: "password123",
    });

  expect(response.statusCode).toBe(401);
  expect(response.body).toHaveProperty(
    "message",
    "Invalid email or password"
  );
});
test("should reject login with an incorrect password", async () => {
  await User.create({
    name: "Ayush",
    email: "login@example.com",
    password: await require("bcryptjs").hash("password123", 10),
  });

  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "login@example.com",
      password: "wrongpassword",
    });

  expect(response.statusCode).toBe(401);
  expect(response.body).toHaveProperty(
    "message",
    "Invalid email or password"
  );
});
test("should login successfully with valid credentials", async () => {
  const hashedPassword = await require("bcryptjs").hash(
    "password123",
    10
  );

  await User.create({
    name: "Ayush",
    email: "success@example.com",
    password: hashedPassword,
  });

  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "success@example.com",
      password: "password123",
    });

  expect(response.statusCode).toBe(200);
  expect(response.body).toHaveProperty("token");
  expect(response.body.user).toHaveProperty(
    "email",
    "success@example.com"
  );
  expect(response.body.user).not.toHaveProperty("password");
});
test("should register a new user successfully", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Ayush",
      email: "ayush@example.com",
      password: "password123",
    });

  expect(response.statusCode).toBe(201);

  expect(response.body).toHaveProperty(
    "message",
    "User registered successfully"
  );

  expect(response.body.user).toHaveProperty("name", "Ayush");
  expect(response.body.user).toHaveProperty(
    "email",
    "ayush@example.com"
  );

  expect(response.body.user).not.toHaveProperty("password");
});