import jwt from "jsonwebtoken";

const originalEnv = process.env.JWT_SECRET;

beforeAll(() => {
  process.env.JWT_SECRET = "test-secret";
});

afterAll(() => {
  process.env.JWT_SECRET = originalEnv;
});

describe("Test createUserToken", function () {
  beforeEach(() => {
    jest.resetModules();
    process.env.JWT_SECRET = "test-secret";
  });

  test("creates valid JWT token with user information", async function () {
    const createUserToken = (await import("./createUserToken")).default;
    const mockUser = {
      username: "testuser",
      email: "test@example.com",
      password: "hashedpassword",
      bio: "Test bio",
      image: "http://example.com/image.jpg",
    };

    const token = createUserToken(mockUser as Parameters<typeof createUserToken>[0]);

    expect(token).toBeDefined();
    expect(typeof token).toBe("string");

    const decoded = jwt.verify(token, "test-secret");
    const payload = typeof decoded === "string" ? JSON.parse(decoded) : decoded;
    expect(payload.user.username).toBe("testuser");
    expect(payload.user.email).toBe("test@example.com");
  });

  test("creates token with minimal user information", async function () {
    const createUserToken = (await import("./createUserToken")).default;
    const mockUser = {
      username: "minimaluser",
      email: "minimal@example.com",
      password: "hashedpassword",
      bio: null,
      image: null,
    };

    const token = createUserToken(mockUser as Parameters<typeof createUserToken>[0]);

    expect(token).toBeDefined();
    const decoded = jwt.verify(token, "test-secret");
    const payload = typeof decoded === "string" ? JSON.parse(decoded) : decoded;
    expect(payload.user.username).toBe("minimaluser");
    expect(payload.user.email).toBe("minimal@example.com");
  });

  test("token payload contains only username and email", async function () {
    const createUserToken = (await import("./createUserToken")).default;
    const mockUser = {
      username: "testuser",
      email: "test@example.com",
      password: "secretpassword",
      bio: "Bio should not be in token",
      image: "http://example.com/image.jpg",
    };

    const token = createUserToken(mockUser as Parameters<typeof createUserToken>[0]);
    const decoded = jwt.verify(token, "test-secret");
    const payload = typeof decoded === "string" ? JSON.parse(decoded) : decoded;

    expect(payload.user).toHaveProperty("username");
    expect(payload.user).toHaveProperty("email");
    expect(payload.user).not.toHaveProperty("password");
    expect(payload.user).not.toHaveProperty("bio");
    expect(payload.user).not.toHaveProperty("image");
  });

  test("throws error when JWT_SECRET is missing", async function () {
    jest.resetModules();
    const originalSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;

    const createUserToken = (await import("./createUserToken")).default;
    const mockUser = {
      username: "testuser",
      email: "test@example.com",
      password: "hashedpassword",
      bio: null,
      image: null,
    };

    expect(() => {
      createUserToken(mockUser as Parameters<typeof createUserToken>[0]);
    }).toThrow("JWT_SECRET missing in environment.");

    process.env.JWT_SECRET = originalSecret;
  });

  test("creates different tokens for different users", async function () {
    const createUserToken = (await import("./createUserToken")).default;
    const user1 = {
      username: "user1",
      email: "user1@example.com",
      password: "password1",
      bio: null,
      image: null,
    };
    const user2 = {
      username: "user2",
      email: "user2@example.com",
      password: "password2",
      bio: null,
      image: null,
    };

    const token1 = createUserToken(user1 as Parameters<typeof createUserToken>[0]);
    const token2 = createUserToken(user2 as Parameters<typeof createUserToken>[0]);

    expect(token1).not.toBe(token2);
  });
});
