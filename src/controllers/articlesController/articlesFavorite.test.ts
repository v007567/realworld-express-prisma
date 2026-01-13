import { Response } from "express";
import { Request } from "express-jwt";
import articlesFavorite from "./articlesFavorite";
import userGetPrisma from "../../utils/db/user/userGetPrisma";
import articleFavoritePrisma from "../../utils/db/article/articleFavoritePrisma";
import articleViewer from "../../view/articleViewer";

jest.mock("../../utils/db/user/userGetPrisma");
jest.mock("../../utils/db/article/articleFavoritePrisma");
jest.mock("../../view/articleViewer");

const mockedUserGetPrisma = jest.mocked(userGetPrisma);
const mockedArticleFavoritePrisma = jest.mocked(articleFavoritePrisma);
const mockedArticleViewer = jest.mocked(articleViewer);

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

const mockArticle = {
  slug: "test-article",
  title: "Test Article",
  description: "Test description",
  body: "Test body content",
  createdAt: new Date(),
  updatedAt: new Date(),
  authorUsername: "author",
  tagList: [],
  author: {
    username: "author",
    email: "author@example.com",
    password: "hashedpassword",
    bio: "Author bio",
    image: "http://example.com/author.jpg",
    followedBy: [],
  },
  _count: { favoritedBy: 1 },
};

const mockArticleView = {
  slug: "test-article",
  title: "Test Article",
  description: "Test description",
  body: "Test body content",
  tagList: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  favorited: true,
  favoritesCount: 1,
  author: {
    username: "author",
    bio: "Author bio",
    image: "http://example.com/author.jpg",
    following: false,
  },
};

describe("Test articlesFavorite controller", function () {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedArticleViewer.mockReturnValue(mockArticleView);
  });

  test("successful favorite with authentication", async function () {
    const mockReq = {
      params: {
        slug: "test-article",
      },
      auth: {
        user: {
          username: "currentuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    const userWithFavorite = {
      ...mockCurrentUser,
      favorites: [{ slug: "test-article" }],
    } as typeof mockCurrentUser;

    mockedUserGetPrisma
      .mockResolvedValueOnce(mockCurrentUser)
      .mockResolvedValueOnce(userWithFavorite);
    mockedArticleFavoritePrisma.mockResolvedValueOnce(mockArticle);

    await articlesFavorite(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith("currentuser");
    expect(mockedArticleFavoritePrisma).toHaveBeenCalledWith(mockCurrentUser, "test-article");
    expect(mockedArticleViewer).toHaveBeenCalledWith(mockArticle, userWithFavorite);
    expect(mockRes.json).toHaveBeenCalledWith({ article: mockArticleView });
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when current user not found", async function () {
    const mockReq = {
      params: {
        slug: "test-article",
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

    await articlesFavorite(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith("nonexistentuser");
    expect(mockRes.sendStatus).toHaveBeenCalledWith(401);
    expect(mockedArticleFavoritePrisma).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 404 when article not found", async function () {
    const mockReq = {
      params: {
        slug: "nonexistent-article",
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
    mockedArticleFavoritePrisma.mockResolvedValueOnce(null as unknown as ReturnType<typeof articleFavoritePrisma>);

    await articlesFavorite(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith("currentuser");
    expect(mockedArticleFavoritePrisma).toHaveBeenCalledWith(mockCurrentUser, "nonexistent-article");
    expect(mockRes.sendStatus).toHaveBeenCalledWith(404);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 500 when user disappears after favoriting", async function () {
    const mockReq = {
      params: {
        slug: "test-article",
      },
      auth: {
        user: {
          username: "currentuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma
      .mockResolvedValueOnce(mockCurrentUser)
      .mockResolvedValueOnce(null);
    mockedArticleFavoritePrisma.mockResolvedValueOnce(mockArticle);

    await articlesFavorite(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledTimes(2);
    expect(mockRes.sendStatus).toHaveBeenCalledWith(500);
    expect(mockedArticleViewer).not.toHaveBeenCalled();
  });

  test("calls next with error on database failure", async function () {
    const mockReq = {
      params: {
        slug: "test-article",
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

    await articlesFavorite(mockReq, mockRes as unknown as Response, next);

    expect(next).toHaveBeenCalledWith(dbError);
    expect(mockRes.json).not.toHaveBeenCalled();
    expect(mockRes.sendStatus).not.toHaveBeenCalled();
  });

  test("calls next with error on favorite operation failure", async function () {
    const mockReq = {
      params: {
        slug: "test-article",
      },
      auth: {
        user: {
          username: "currentuser",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();
    const favoriteError = new Error("Failed to favorite article");

    mockedUserGetPrisma.mockResolvedValueOnce(mockCurrentUser);
    mockedArticleFavoritePrisma.mockRejectedValueOnce(favoriteError);

    await articlesFavorite(mockReq, mockRes as unknown as Response, next);

    expect(next).toHaveBeenCalledWith(favoriteError);
    expect(mockRes.json).not.toHaveBeenCalled();
  });

  test("handles missing auth object", async function () {
    const mockReq = {
      params: {
        slug: "test-article",
      },
      auth: undefined,
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    mockedUserGetPrisma.mockResolvedValueOnce(null);

    await articlesFavorite(mockReq, mockRes as unknown as Response, next);

    expect(mockedUserGetPrisma).toHaveBeenCalledWith(undefined);
    expect(mockRes.sendStatus).toHaveBeenCalledWith(401);
  });

  test("favorite relationship is created correctly", async function () {
    const mockReq = {
      params: {
        slug: "favorite-article",
      },
      auth: {
        user: {
          username: "favoriter",
        },
      },
    } as unknown as Request;
    const mockRes = mockResponse();
    const next = jest.fn();

    const favoriterUser = {
      ...mockCurrentUser,
      username: "favoriter",
    };
    const favoritedArticle = {
      ...mockArticle,
      slug: "favorite-article",
      _count: { favoritedBy: 2 },
    };
    const userAfterFavorite = {
      ...favoriterUser,
      favorites: [{ slug: "favorite-article" }],
    } as typeof mockCurrentUser;

    mockedUserGetPrisma
      .mockResolvedValueOnce(favoriterUser)
      .mockResolvedValueOnce(userAfterFavorite);
    mockedArticleFavoritePrisma.mockResolvedValueOnce(favoritedArticle);
    mockedArticleViewer.mockReturnValueOnce({
      ...mockArticleView,
      slug: "favorite-article",
      favorited: true,
      favoritesCount: 2,
    });

    await articlesFavorite(mockReq, mockRes as unknown as Response, next);

    expect(mockedArticleFavoritePrisma).toHaveBeenCalledWith(favoriterUser, "favorite-article");
    expect(mockedArticleViewer).toHaveBeenCalledWith(favoritedArticle, userAfterFavorite);
    expect(mockRes.json).toHaveBeenCalled();
  });
});
