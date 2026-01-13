import { Response } from "express";
import { Request } from "express-jwt";
import userUpdate from "./userUpdate";
import userUpdatePrisma from "../../utils/db/user/userUpdatePrisma";
import createUserToken from "../../utils/auth/createUserToken";
import userViewer from "../../view/userViewer";

jest.mock("../../utils/db/user/userUpdatePrisma");
jest.mock("../../utils/auth/createUserToken");
jest.mock("../../view/userViewer");

const mockedUserUpdatePrisma = jest.mocked(userUpdatePrisma);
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

describe("Test userUpdate controller", function () {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedCreateUserToken.mockReturnValue("mock-token");
    mockedUserViewer.mockReturnValue(mockUserView);
  });

  test("successful user update with valid data", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "testuser",
        },
      },
      body: {
        user: {
          email: "newemail@example.com",
          bio: "Updated bio",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    const updatedUser = {
      ...mockUser,
      email: "newemail@example.com",
      bio: "Updated bio",
    };
    mockedUserUpdatePrisma.mockResolvedValueOnce(updatedUser);

    await userUpdate(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserUpdatePrisma).toHaveBeenCalledWith("testuser", {
      email: "newemail@example.com",
      bio: "Updated bio",
    });
    expect(mockedCreateUserToken).toHaveBeenCalledWith(updatedUser);
    expect(mockedUserViewer).toHaveBeenCalledWith(updatedUser, "mock-token");
    expect(mockRes.json).toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test("partial update with only email", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "testuser",
        },
      },
      body: {
        user: {
          email: "newemail@example.com",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    const updatedUser = {
      ...mockUser,
      email: "newemail@example.com",
    };
    mockedUserUpdatePrisma.mockResolvedValueOnce(updatedUser);

    await userUpdate(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserUpdatePrisma).toHaveBeenCalledWith("testuser", {
      email: "newemail@example.com",
    });
    expect(mockRes.json).toHaveBeenCalled();
  });

  test("partial update with only bio", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "testuser",
        },
      },
      body: {
        user: {
          bio: "New bio content",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    const updatedUser = {
      ...mockUser,
      bio: "New bio content",
    };
    mockedUserUpdatePrisma.mockResolvedValueOnce(updatedUser);

    await userUpdate(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserUpdatePrisma).toHaveBeenCalledWith("testuser", {
      bio: "New bio content",
    });
    expect(mockRes.json).toHaveBeenCalled();
  });

  test("partial update with only image", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "testuser",
        },
      },
      body: {
        user: {
          image: "http://example.com/newimage.jpg",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    const updatedUser = {
      ...mockUser,
      image: "http://example.com/newimage.jpg",
    };
    mockedUserUpdatePrisma.mockResolvedValueOnce(updatedUser);

    await userUpdate(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserUpdatePrisma).toHaveBeenCalledWith("testuser", {
      image: "http://example.com/newimage.jpg",
    });
    expect(mockRes.json).toHaveBeenCalled();
  });

  test("returns 404 when user not found", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "nonexistentuser",
        },
      },
      body: {
        user: {
          bio: "Updated bio",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserUpdatePrisma.mockResolvedValueOnce(null);

    await userUpdate(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserUpdatePrisma).toHaveBeenCalledWith("nonexistentuser", {
      bio: "Updated bio",
    });
    expect(mockRes.sendStatus).toHaveBeenCalledWith(404);
    expect(mockedCreateUserToken).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test("JWT token is refreshed after update", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "testuser",
        },
      },
      body: {
        user: {
          bio: "Updated bio",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserUpdatePrisma.mockResolvedValueOnce(mockUser);
    mockedCreateUserToken.mockReturnValueOnce("refreshed-jwt-token");
    mockedUserViewer.mockReturnValueOnce({
      user: {
        ...mockUserView.user,
        token: "refreshed-jwt-token",
      },
    });

    await userUpdate(mockReq, mockRes as unknown as Response, next);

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
      body: {
        user: {
          bio: "Updated bio",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();
    const dbError = new Error("Database connection failed");

    mockedUserUpdatePrisma.mockRejectedValueOnce(dbError);

    await userUpdate(mockReq, mockRes as unknown as Response, next);

    expect(next).toHaveBeenCalledWith(dbError);
    expect(mockRes.json).not.toHaveBeenCalled();
    expect(mockRes.sendStatus).not.toHaveBeenCalled();
  });

  test("handles missing auth object", async function () {
    const mockReq = {
      auth: undefined,
      body: {
        user: {
          bio: "Updated bio",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserUpdatePrisma.mockResolvedValueOnce(null);

    await userUpdate(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserUpdatePrisma).toHaveBeenCalledWith(undefined, {
      bio: "Updated bio",
    });
    expect(mockRes.sendStatus).toHaveBeenCalledWith(404);
  });

  test("update with all optional fields", async function () {
    const mockReq = {
      auth: {
        user: {
          username: "testuser",
        },
      },
      body: {
        user: {
          email: "newemail@example.com",
          username: "newusername",
          password: "newpassword",
          image: "http://example.com/newimage.jpg",
          bio: "New bio",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    const updatedUser = {
      ...mockUser,
      email: "newemail@example.com",
      username: "newusername",
      password: "newpassword",
      image: "http://example.com/newimage.jpg",
      bio: "New bio",
    };
    mockedUserUpdatePrisma.mockResolvedValueOnce(updatedUser);

    await userUpdate(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserUpdatePrisma).toHaveBeenCalledWith("testuser", {
      email: "newemail@example.com",
      username: "newusername",
      password: "newpassword",
      image: "http://example.com/newimage.jpg",
      bio: "New bio",
    });
    expect(mockRes.json).toHaveBeenCalled();
  });
});
