import { Response } from "express";
import { Request } from "express-jwt";
import userLogin from "./usersLogin";
import userGetEmailPrisma from "../../utils/db/user/userGetEmailPrisma";
import { compareWithHash } from "../../utils/hashPasswords";
import createUserToken from "../../utils/auth/createUserToken";
import userViewer from "../../view/userViewer";

jest.mock("../../utils/db/user/userGetEmailPrisma");
jest.mock("../../utils/hashPasswords");
jest.mock("../../utils/auth/createUserToken");
jest.mock("../../view/userViewer");

const mockedUserGetEmailPrisma = jest.mocked(userGetEmailPrisma);
const mockedCompareWithHash = jest.mocked(compareWithHash);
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

describe("Test usersLogin controller", function () {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedCreateUserToken.mockReturnValue("mock-token");
    mockedUserViewer.mockReturnValue(mockUserView);
  });

  test("successful login with valid credentials", async function () {
    const mockReq = {
      body: {
        user: {
          email: "test@example.com",
          password: "correctpassword",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetEmailPrisma.mockResolvedValueOnce(mockUser);
    mockedCompareWithHash.mockReturnValueOnce(true);

    await userLogin(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetEmailPrisma).toHaveBeenCalledWith("test@example.com");
    expect(mockedCompareWithHash).toHaveBeenCalledWith("correctpassword", "hashedpassword");
    expect(mockedCreateUserToken).toHaveBeenCalledWith(mockUser);
    expect(mockedUserViewer).toHaveBeenCalledWith(mockUser, "mock-token");
    expect(mockRes.json).toHaveBeenCalledWith(mockUserView);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 404 when user not found", async function () {
    const mockReq = {
      body: {
        user: {
          email: "nonexistent@example.com",
          password: "anypassword",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetEmailPrisma.mockResolvedValueOnce(null);

    await userLogin(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetEmailPrisma).toHaveBeenCalledWith("nonexistent@example.com");
    expect(mockRes.sendStatus).toHaveBeenCalledWith(404);
    expect(mockedCompareWithHash).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 403 when password does not match", async function () {
    const mockReq = {
      body: {
        user: {
          email: "test@example.com",
          password: "wrongpassword",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetEmailPrisma.mockResolvedValueOnce(mockUser);
    mockedCompareWithHash.mockReturnValueOnce(false);

    await userLogin(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetEmailPrisma).toHaveBeenCalledWith("test@example.com");
    expect(mockedCompareWithHash).toHaveBeenCalledWith("wrongpassword", "hashedpassword");
    expect(mockRes.sendStatus).toHaveBeenCalledWith(403);
    expect(mockedCreateUserToken).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test("calls next with error on database failure", async function () {
    const mockReq = {
      body: {
        user: {
          email: "test@example.com",
          password: "anypassword",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();
    const dbError = new Error("Database connection failed");

    mockedUserGetEmailPrisma.mockRejectedValueOnce(dbError);

    await userLogin(mockReq, mockRes as unknown as Response, next);

    expect(next).toHaveBeenCalledWith(dbError);
    expect(mockRes.json).not.toHaveBeenCalled();
    expect(mockRes.sendStatus).not.toHaveBeenCalled();
  });

  test("generates JWT token and includes in response", async function () {
    const mockReq = {
      body: {
        user: {
          email: "test@example.com",
          password: "correctpassword",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetEmailPrisma.mockResolvedValueOnce(mockUser);
    mockedCompareWithHash.mockReturnValueOnce(true);
    mockedCreateUserToken.mockReturnValueOnce("generated-jwt-token");
    mockedUserViewer.mockReturnValueOnce({
      user: {
        ...mockUserView.user,
        token: "generated-jwt-token",
      },
    });

    await userLogin(mockReq, mockRes as unknown as Response, next);

    expect(mockedCreateUserToken).toHaveBeenCalledWith(mockUser);
    expect(mockedUserViewer).toHaveBeenCalledWith(mockUser, "generated-jwt-token");
  });
});
