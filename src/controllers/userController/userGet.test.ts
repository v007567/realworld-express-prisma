import { Response } from "express";
import { Request } from "express-jwt";
import userGet from "./userGet";
import userGetPrisma from "../../utils/db/user/userGetPrisma";
import createUserToken from "../../utils/auth/createUserToken";
import userViewer from "../../view/userViewer";

jest.mock("../../utils/db/user/userGetPrisma");
jest.mock("../../utils/auth/createUserToken");
jest.mock("../../view/userViewer");

const mockedUserGetPrisma = jest.mocked(userGetPrisma);
const mockedCreateUserToken = jest.mocked(createUserToken);
const mockedUserViewer = jest.mocked(userViewer);

function mockResponse() {
  const response = {
    status: jest.fn().mockReturnThis(),
    sendStatus: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return response;
}

const mockUser = {
  username: "testuser",
  email: "test@example.com",
  password: "hashedpassword",
  bio: "Test bio",
  image: "http://example.com/image.jpg",
  follows: [],
  followedBy: [],
  authored: [],
  favorites: [],
};

const mockUserView = {
  user: {
    email: "test@example.com",
    token: "mock-token",
    username: "testuser",
    bio: "Test bio",
    image: "http://example.com/image.jpg",
  },
};

describe("Test userGet controller", function () {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedCreateUserToken.mockReturnValue("mock-token");
    mockedUserViewer.mockReturnValue(mockUserView);
  });

  test("successful user retrieval with authentication", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "testuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(mockUser);

    await userGet(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith("testuser");
    expect(mockedCreateUserToken).toHaveBeenCalledWith(mockUser);
    expect(mockedUserViewer).toHaveBeenCalledWith(mockUser, "mock-token");
    expect(mockRes.json).toHaveBeenCalledWith(mockUserView);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 404 when authenticated user not found", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "nonexistentuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(null);

    await userGet(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith("nonexistentuser");
    expect(mockRes.sendStatus).toHaveBeenCalledWith(404);
    expect(mockedCreateUserToken).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test("JWT token is refreshed in response", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "testuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(mockUser);
    mockedCreateUserToken.mockReturnValueOnce("refreshed-jwt-token");
    mockedUserViewer.mockReturnValueOnce({
      user: {
        ...mockUserView.user,
        token: "refreshed-jwt-token",
      },
    });

    await userGet(mockReq, mockRes as unknown as Response, next);

    expect(mockedCreateUserToken).toHaveBeenCalledWith(mockUser);
    expect(mockedUserViewer).toHaveBeenCalledWith(mockUser, "refreshed-jwt-token");
  });

  test("calls next with error on database failure", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "testuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();
    const dbError = new Error("Database connection failed");

    mockedUserGetPrisma.mockRejectedValueOnce(dbError);

    await userGet(mockReq, mockRes as unknown as Response, next);

    expect(next).toHaveBeenCalledWith(dbError);
    expect(mockRes.json).not.toHaveBeenCalled();
    expect(mockRes.sendStatus).not.toHaveBeenCalled();
  });

  test("handles missing auth object gracefully", async function () {
    const mockReq = {
      auth: undefined,
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(null);

    await userGet(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith(undefined);
    expect(mockRes.sendStatus).toHaveBeenCalledWith(404);
  });

  test("handles missing user in auth object", async function () {
    const mockReq = {
      auth: {},
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(null);

    await userGet(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith(undefined);
    expect(mockRes.sendStatus).toHaveBeenCalledWith(404);
  });
});
