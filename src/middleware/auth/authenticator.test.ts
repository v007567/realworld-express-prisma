import { Response, NextFunction } from "express";
import { Request } from "express-jwt";
import jwt from "jsonwebtoken";

const originalEnv = process.env.JWT_SECRET;

beforeAll(() => {
  process.env.JWT_SECRET = "test-secret";
});

afterAll(() => {
  process.env.JWT_SECRET = originalEnv;
});

function mockResponse() {
  const response = {
    status: jest.fn().mockReturnThis(),
    sendStatus: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return response;
}

describe("Test authenticator middleware", function () {
  let authenticate: typeof import("./authenticator").authenticate;
  let optionalAuthenticate: typeof import("./authenticator").optionalAuthenticate;

  beforeEach(() => {
    jest.resetModules();
    process.env.JWT_SECRET = "test-secret";
  });

  describe("getTokenInHeader function", function () {
    beforeEach(async () => {
      const module = await import("./authenticator");
      authenticate = module.authenticate;
      optionalAuthenticate = module.optionalAuthenticate;
    });

    test("authenticate middleware passes with valid Token header", async function () {
      const token = jwt.sign(
        JSON.stringify({ user: { username: "testuser", email: "test@test.com" } }),
        "test-secret"
      );
      const mockReq = {
        headers: {
          authorization: `Token ${token}`,
        },
        get: jest.fn((name: string) => {
          if (name === "authorization") return `Token ${token}`;
          return undefined;
        }),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        authenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeUndefined();
    });

    test("authenticate middleware passes with valid Bearer header", async function () {
      const token = jwt.sign(
        JSON.stringify({ user: { username: "testuser", email: "test@test.com" } }),
        "test-secret"
      );
      const mockReq = {
        headers: {
          authorization: `Bearer ${token}`,
        },
        get: jest.fn((name: string) => {
          if (name === "authorization") return `Bearer ${token}`;
          return undefined;
        }),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        authenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeUndefined();
    });

    test("authenticate middleware fails with missing authorization header", async function () {
      const mockReq = {
        headers: {},
        get: jest.fn(() => undefined),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        authenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeDefined();
    });

    test("authenticate middleware fails with invalid token format (no space)", async function () {
      const mockReq = {
        headers: {
          authorization: "InvalidTokenFormat",
        },
        get: jest.fn((name: string) => {
          if (name === "authorization") return "InvalidTokenFormat";
          return undefined;
        }),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        authenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeDefined();
    });

    test("authenticate middleware fails with invalid tag (not Token or Bearer)", async function () {
      const token = jwt.sign(
        JSON.stringify({ user: { username: "testuser", email: "test@test.com" } }),
        "test-secret"
      );
      const mockReq = {
        headers: {
          authorization: `Basic ${token}`,
        },
        get: jest.fn((name: string) => {
          if (name === "authorization") return `Basic ${token}`;
          return undefined;
        }),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        authenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeDefined();
    });

    test("authenticate middleware fails with invalid JWT token", async function () {
      const mockReq = {
        headers: {
          authorization: "Token invalid.jwt.token",
        },
        get: jest.fn((name: string) => {
          if (name === "authorization") return "Token invalid.jwt.token";
          return undefined;
        }),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        authenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeDefined();
    });

    test("authenticate middleware fails with too many spaces in authorization header", async function () {
      const mockReq = {
        headers: {
          authorization: "Token too many spaces",
        },
        get: jest.fn((name: string) => {
          if (name === "authorization") return "Token too many spaces";
          return undefined;
        }),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        authenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeDefined();
    });
  });

  describe("optionalAuthenticate middleware", function () {
    beforeEach(async () => {
      const module = await import("./authenticator");
      optionalAuthenticate = module.optionalAuthenticate;
    });

    test("optionalAuthenticate passes without authorization header", async function () {
      const mockReq = {
        headers: {},
        get: jest.fn(() => undefined),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        optionalAuthenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeUndefined();
    });

    test("optionalAuthenticate passes with valid Token header", async function () {
      const token = jwt.sign(
        JSON.stringify({ user: { username: "testuser", email: "test@test.com" } }),
        "test-secret"
      );
      const mockReq = {
        headers: {
          authorization: `Token ${token}`,
        },
        get: jest.fn((name: string) => {
          if (name === "authorization") return `Token ${token}`;
          return undefined;
        }),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        optionalAuthenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeUndefined();
    });

    test("optionalAuthenticate fails with invalid JWT token", async function () {
      const mockReq = {
        headers: {
          authorization: "Token invalid.jwt.token",
        },
        get: jest.fn((name: string) => {
          if (name === "authorization") return "Token invalid.jwt.token";
          return undefined;
        }),
      } as unknown as Request;
      const mockRes = mockResponse();
      const next = jest.fn();

      await new Promise<void>((resolve) => {
        optionalAuthenticate(mockReq, mockRes as unknown as Response, ((err?: unknown) => {
          next(err);
          resolve();
        }) as NextFunction);
      });

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeDefined();
    });
  });

  describe("JWT_SECRET environment validation", function () {
    test("throws error when JWT_SECRET is missing", async function () {
      jest.resetModules();
      const originalSecret = process.env.JWT_SECRET;
      delete process.env.JWT_SECRET;

      await expect(async () => {
        await import("./authenticator");
      }).rejects.toThrow("JWT_SECRET missing in environment.");

      process.env.JWT_SECRET = originalSecret;
    });
  });
});
