import { hashPassword, compareWithHash } from "./hashPasswords";

describe("Test hashPasswords utilities", function () {
  describe("hashPassword function", function () {
    test("hashes a password successfully", function () {
      const password = "testpassword123";
      const hash = hashPassword(password);

      expect(hash).toBeDefined();
      expect(typeof hash).toBe("string");
      expect(hash).not.toBe(password);
    });

    test("produces different hashes for same password (due to salt)", function () {
      const password = "samepassword";
      const hash1 = hashPassword(password);
      const hash2 = hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });

    test("hashes empty string", function () {
      const password = "";
      const hash = hashPassword(password);

      expect(hash).toBeDefined();
      expect(typeof hash).toBe("string");
    });

    test("hashes long password", function () {
      const password = "a".repeat(100);
      const hash = hashPassword(password);

      expect(hash).toBeDefined();
      expect(typeof hash).toBe("string");
    });

    test("hashes password with special characters", function () {
      const password = "p@$$w0rd!#$%^&*()";
      const hash = hashPassword(password);

      expect(hash).toBeDefined();
      expect(typeof hash).toBe("string");
    });

    test("hashes password with unicode characters", function () {
      const password = "пароль密码パスワード";
      const hash = hashPassword(password);

      expect(hash).toBeDefined();
      expect(typeof hash).toBe("string");
    });
  });

  describe("compareWithHash function", function () {
    test("returns true for matching password and hash", function () {
      const password = "correctpassword";
      const hash = hashPassword(password);

      const result = compareWithHash(password, hash);

      expect(result).toBe(true);
    });

    test("returns false for non-matching password", function () {
      const password = "correctpassword";
      const wrongPassword = "wrongpassword";
      const hash = hashPassword(password);

      const result = compareWithHash(wrongPassword, hash);

      expect(result).toBe(false);
    });

    test("returns false for similar but different password", function () {
      const password = "password123";
      const similarPassword = "password124";
      const hash = hashPassword(password);

      const result = compareWithHash(similarPassword, hash);

      expect(result).toBe(false);
    });

    test("returns true for empty password when hash is from empty password", function () {
      const password = "";
      const hash = hashPassword(password);

      const result = compareWithHash(password, hash);

      expect(result).toBe(true);
    });

    test("returns false for empty password when hash is from non-empty password", function () {
      const password = "notempty";
      const hash = hashPassword(password);

      const result = compareWithHash("", hash);

      expect(result).toBe(false);
    });

    test("handles special characters in password comparison", function () {
      const password = "p@$$w0rd!#$%^&*()";
      const hash = hashPassword(password);

      const result = compareWithHash(password, hash);

      expect(result).toBe(true);
    });

    test("handles unicode characters in password comparison", function () {
      const password = "пароль密码パスワード";
      const hash = hashPassword(password);

      const result = compareWithHash(password, hash);

      expect(result).toBe(true);
    });

    test("case sensitive comparison", function () {
      const password = "Password";
      const hash = hashPassword(password);

      expect(compareWithHash("Password", hash)).toBe(true);
      expect(compareWithHash("password", hash)).toBe(false);
      expect(compareWithHash("PASSWORD", hash)).toBe(false);
    });
  });
});
