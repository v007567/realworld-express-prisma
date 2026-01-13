import { Response } from "express";
import { Request } from "express-jwt";
import followProfile from "./followProfile";
import userGetPrisma from "../../utils/db/user/userGetPrisma";
import userFollowProfilePrisma from "../../utils/db/user/userFollowProfilePrisma";
import profileViewer from "../../view/profileViewer";

jest.mock("../../utils/db/user/userGetPrisma");
jest.mock("../../utils/db/user/userFollowProfilePrisma");
jest.mock("../../view/profileViewer");

const mockedUserGetPrisma = jest.mocked(userGetPrisma);
const mockedUserFollowProfilePrisma = jest.mocked(userFollowProfilePrisma);
const mockedProfileViewer = jest.mocked(profileViewer);

function mockResponse() {
  const response = {
    status: jest.fn().mockReturnThis(),
    sendStatus: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return response;
}

const mockCurrentUser = {
  username: "currentuser",
  email: "current@example.com",
  password: "hashedpassword",
  bio: "Current user bio",
  image: "http://example.com/current.jpg",
  follows: [],
  followedBy: [],
  authored: [],
  favorites: [],
};

const mockProfileUser = {
  username: "profileuser",
  email: "profile@example.com",
  password: "hashedpassword",
  bio: "Profile user bio",
  image: "http://example.com/profile.jpg",
  followedBy: [mockCurrentUser],
};

const mockProfileView = {
  username: "profileuser",
  bio: "Profile user bio",
  image: "http://example.com/profile.jpg",
  following: true,
};

describe("Test followProfile controller", function () {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedProfileViewer.mockReturnValue(mockProfileView);
  });

  test("successful follow with authentication", async function () {
    const mockReq = {
      params: {
        username: "profileuser",
      },
      auth: {
        user: {
          username: "currentuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(mockCurrentUser);
    mockedUserFollowProfilePrisma.mockResolvedValueOnce(mockProfileUser);

    await followProfile(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith("currentuser");
    expect(mockedUserFollowProfilePrisma).toHaveBeenCalledWith(mockCurrentUser, "profileuser");
    expect(mockedProfileViewer).toHaveBeenCalledWith(mockProfileUser, mockCurrentUser);
    expect(mockRes.json).toHaveBeenCalledWith({ profile: mockProfileView });
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when current user not found", async function () {
    const mockReq = {
      params: {
        username: "profileuser",
      },
      auth: {
        user: {
          username: "nonexistentuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(null);

    await followProfile(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith("nonexistentuser");
    expect(mockRes.sendStatus).toHaveBeenCalledWith(401);
    expect(mockedUserFollowProfilePrisma).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test("calls next with error when profile user not found", async function () {
    const mockReq = {
      params: {
        username: "nonexistentprofile",
      },
      auth: {
        user: {
          username: "currentuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();
    const notFoundError = new Error("Record not found");

    mockedUserGetPrisma.mockResolvedValueOnce(mockCurrentUser);
    mockedUserFollowProfilePrisma.mockRejectedValueOnce(notFoundError);

    await followProfile(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith("currentuser");
    expect(mockedUserFollowProfilePrisma).toHaveBeenCalledWith(mockCurrentUser, "nonexistentprofile");
    expect(next).toHaveBeenCalledWith(notFoundError);
  });

  test("calls next with error on database failure", async function () {
    const mockReq = {
      params: {
        username: "profileuser",
      },
      auth: {
        user: {
          username: "currentuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();
    const dbError = new Error("Database connection failed");

    mockedUserGetPrisma.mockRejectedValueOnce(dbError);

    await followProfile(mockReq, mockRes as unknown as Response, next);

    expect(next).toHaveBeenCalledWith(dbError);
    expect(mockRes.json).not.toHaveBeenCalled();
    expect(mockRes.sendStatus).not.toHaveBeenCalled();
  });

  test("handles missing auth object", async function () {
    const mockReq = {
      params: {
        username: "profileuser",
      },
      auth: undefined,
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(null);

    await followProfile(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith(undefined);
    expect(mockRes.sendStatus).toHaveBeenCalledWith(401);
  });

  test("handles missing user in auth object", async function () {
    const mockReq = {
      params: {
        username: "profileuser",
      },
      auth: {},
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(null);

    await followProfile(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith(undefined);
    expect(mockRes.sendStatus).toHaveBeenCalledWith(401);
  });

  test("follow relationship is created correctly", async function () {
    const mockReq = {
      params: {
        username: "targetuser",
      },
      auth: {
        user: {
          username: "followeruser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    const followerUser = {
      ...mockCurrentUser,
      username: "followeruser",
    };
    const targetUser = {
      ...mockProfileUser,
      username: "targetuser",
      followedBy: [followerUser],
    };

    mockedUserGetPrisma.mockResolvedValueOnce(followerUser);
    mockedUserFollowProfilePrisma.mockResolvedValueOnce(targetUser);
    mockedProfileViewer.mockReturnValueOnce({
      username: "targetuser",
      bio: "Profile user bio",
      image: "http://example.com/profile.jpg",
      following: true,
    });

    await followProfile(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserFollowProfilePrisma).toHaveBeenCalledWith(followerUser, "targetuser");
    expect(mockedProfileViewer).toHaveBeenCalledWith(targetUser, followerUser);
    expect(mockRes.json).toHaveBeenCalled();
  });
});
