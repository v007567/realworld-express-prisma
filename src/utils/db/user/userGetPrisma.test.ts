import prismaMock from "../../test/prismaMock";
import userGetPrisma from "./userGetPrisma";

describe("userGetPrisma", () => {
  test("returns null when username is empty", async () => {
    const result = await userGetPrisma("");
    expect(result).toBeNull();
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  test("returns user when found", async () => {
    const mockUser = {
      username: "testuser",
      email: "test@example.com",
      password: "hashed",
      bio: null,
      image: null,
      follows: [],
      followedBy: [],
      authored: [],
      favorites: [],
    };
    prismaMock.user.findUnique.mockResolvedValueOnce(mockUser);

    const result = await userGetPrisma("testuser");

    expect(result).toEqual(mockUser);
    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { username: "testuser" },
      include: {
        follows: true,
        followedBy: true,
        authored: true,
        favorites: true,
      },
    });
  });

  test("returns null when user not found", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null);

    const result = await userGetPrisma("nonexistent");

    expect(result).toBeNull();
  });
});
