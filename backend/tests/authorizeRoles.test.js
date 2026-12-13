const authorizeRoles = require("../src/middleware/authorizeRoles");

describe("Role Authorization Middleware", () => {
  test("should return 403 if user role is not allowed", () => {
  const req = {
    user: {
      id: "123",
      role: "user",
    },
  };

  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };

  const next = jest.fn();

  const middleware = authorizeRoles("admin");
  middleware(req, res, next);

  expect(res.status).toHaveBeenCalledWith(403);
  expect(next).not.toHaveBeenCalled();
});

  test("should call next() if user role is allowed", () => {});

  test("should return 401 if user is not authenticated", () => {});
});