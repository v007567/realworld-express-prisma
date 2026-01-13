import { Response } from "express";
import { Request } from "express-jwt";
import usersRegister from "./usersRegister";
import userCreatePrisma from "../../utils/db/user/userCreatePrisma";
import { hashPassword } from "../../utils/hashPasswords";
import createUserToken from "../../utils/auth/createUserToken";
import userViewer from "../../view/userViewer";

jest.mock("../../utils/db/user/userCreatePrisma");
jest.mock("../../utils/hashPasswords");
jest.mock("../../utils/auth/createUserToken");
jest.mock("../../view/userViewer");

const mockedUserCreatePrisma = jest.mocked(userCreatePrisma);
const mockedHashPassword = jest.mocked(hashPassword);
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
  username: "newuser",
  email: "newuser@example.com",
  password: "hashedpassword",
  bio: null,
  image: null,
};

const mockUserView = {
  user: {
    email: "newuser@example.com",
    token: "mock-token",
    username: "newuser",
    bio: null,
    image: null,
  },
};

describe("Test usersRegister controller", function () {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedHashPassword.mockReturnValue("hashedpassword");
    mockedCreateUserToken.mockReturnValue("mock-token");
    mockedUserViewer.mockReturnValue(mockUserView);
  });

  test("successful registration with valid data", async function () {
    const mockReq = {
      body: {
        user: {
          email: "newuser@example.com",
          password: "plainpassword",
          username: "newuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserCreatePrisma.mockResolvedValueOnce(mockUser);

    await usersRegister(mockReq, mockRes as unknown as Response, next);

    expect(mockedHashPassword).toHaveBeenCalledWith("plainpassword");
    expect(mockedUserCreatePrisma).toHaveBeenCalledWith("newuser", "newuser@example.com", "hashedpassword");
    expect(mockedCreateUserToken).toHaveBeenCalledWith(mockUser);
    expect(mockedUserViewer).toHaveBeenCalledWith(mockUser, "mock-token");
    expect(mockRes.status).toHaveBeenCalledWith(201);
    expect(mockRes.json).toHaveBeenCalledWith(mockUserView);
    expect(next).not.toHaveBeenCalled();
  });

  test("password is hashed before database storage", async function () {
    const mockReq = {
      body: {
        user: {
          email: "test@example.com",
          password: "myplainpassword",
          username: "testuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedHashPassword.mockReturnValueOnce("securely-hashed-password");
    mockedUserCreatePrisma.mockResolvedValueOnce({
      ...mockUser,
      password: "securely-hashed-password",
    });

    await usersRegister(mockReq, mockRes as unknown as Response, next);

    expect(mockedHashPassword).toHaveBeenCalledWith("myplainpassword");
    expect(mockedUserCreatePrisma).toHaveBeenCalledWith(
      "testuser",
      "test@example.com",
      "securely-hashed-password"
    );
  });

  test("JWT token is generated and included in response", async function () {
    const mockReq = {
      body: {
        user: {
          email: "newuser@example.com",
          password: "password",
          username: "newuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserCreatePrisma.mockResolvedValueOnce(mockUser);
    mockedCreateUserToken.mockReturnValueOnce("generated-jwt-token");
    mockedUserViewer.mockReturnValueOnce({
      user: {
        ...mockUserView.user,
        token: "generated-jwt-token",
      },
    });

    await usersRegister(mockReq, mockRes as unknown as Response, next);

    expect(mockedCreateUserToken).toHaveBeenCalledWith(mockUser);
    expect(mockedUserViewer).toHaveBeenCalledWith(mockUser, "generated-jwt-token");
  });

  test("calls next with error on database failure", async function () {
    const mockReq = {
      body: {
        user: {
          email: "newuser@example.com",
          password: "password",
          username: "newuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();
    const dbError = new Error("Database connection failed");

    mockedUserCreatePrisma.mockRejectedValueOnce(dbError);

    await usersRegister(mockReq, mockRes as unknown as Response, next);

    expect(next).toHaveBeenCalledWith(dbError);
    expect(mockRes.status).not.toHaveBeenCalled();
    expect(mockRes.json).not.toHaveBeenCalled();
  });

  test("calls next with error for duplicate user", async function () {
    const mockReq = {
      body: {
        user: {
          email: "existing@example.com",
          password: "password",
          username: "existinguser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();
    const duplicateError = new Error("Unique constraint failed on the fields: (`email`)");

    mockedUserCreatePrisma.mockRejectedValueOnce(duplicateError);

    await usersRegister(mockReq, mockRes as unknown as Response, next);

    expect(next).toHaveBeenCalledWith(duplicateError);
    expect(mockRes.status).not.toHaveBeenCalled();
    expect(mockRes.json).not.toHaveBeenCalled();
  });

  test("returns 201 status code on successful registration", async function () {
    const mockReq = {
      body: {
        user: {
          email: "newuser@example.com",
          password: "password",
          username: "newuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserCreatePrisma.mockResolvedValueOnce(mockUser);

    await usersRegister(mockReq, mockRes as unknown as Response, next);

    expect(mockRes.status).toHaveBeenCalledWith(201);
  });
});
