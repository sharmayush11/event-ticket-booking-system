const dotenv = require("dotenv");
dotenv.config({ path: ".env.test" });
const jwt = require("jsonwebtoken");
const authMiddleware = require("../src/middleware/authMiddleware");

describe("Authentication Middleware", () => {
  test("should return 401 if token is missing", () => {
  const req = {
    headers: {},
  };

  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };

  const next = jest.fn();

  authMiddleware(req, res, next);

  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
});

  test("should return 401 if token is invalid", () => {
  const req = {
    headers: {
      authorization: "Bearer invalid-token",
    },
  };

  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };

  const next = jest.fn();

  authMiddleware(req, res, next);

  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
});

  test("should call next() if token is valid", () => {
  const token = jwt.sign(
    { id: "123", role: "user" },
    process.env.JWT_SECRET
  );

  const req = {
    headers: {
      authorization: `Bearer ${token}`,
    },
  };

  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };

  const next = jest.fn();

  authMiddleware(req, res, next);

  expect(next).toHaveBeenCalled();
});

test("should attach decoded user data to req.user", () => {
  const payload = { id: "123", role: "admin" };

  const token = jwt.sign(payload, process.env.JWT_SECRET);

  const req = {
    headers: {
      authorization: `Bearer ${token}`,
    },
  };

  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };

  const next = jest.fn();

  authMiddleware(req, res, next);

  expect(req.user.id).toBe("123");
  expect(req.user.role).toBe("admin");
});

  test("should attach decoded user data to req.user", () => {});
});