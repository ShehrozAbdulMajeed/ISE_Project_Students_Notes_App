
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    folder: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock("../src/config/database", () => ({
  default: prismaMock,
}));

import { createFolder, getFolders } from "../src/services/folder.service";

describe("Folder service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createFolder", () => {
    it("creates a folder with a trimmed name", async () => {
      prismaMock.folder.create.mockResolvedValue({
        id: "folder-1",
        userId: "user-1",
        name: "University",
        keyword: null,
        parentId: null,
      });

      const result = await createFolder("user-1", {
        name: " University ",
      });

      expect(prismaMock.folder.create).toHaveBeenCalledWith({
        data: {
          name: "University",
          keyword: null,
          parentId: null,
          userId: "user-1",
        },
      });

      expect(result.name).toBe("University");
    });

    it("rejects an empty folder name", async () => {
      await expect(
        createFolder("user-1", { name: "   " })
      ).rejects.toThrow("FOLDER_NAME_REQUIRED");

      expect(prismaMock.folder.create).not.toHaveBeenCalled();
    });

    it("rejects a parent folder that does not belong to the user", async () => {
      prismaMock.folder.findFirst.mockResolvedValue(null);

      await expect(
        createFolder("user-1", {
          name: "Semester 1",
          parentId: "other-users-folder",
        })
      ).rejects.toThrow("PARENT_FOLDER_NOT_FOUND");

      expect(prismaMock.folder.create).not.toHaveBeenCalled();
    });

    it("rejects a duplicate keyword", async () => {
      prismaMock.folder.findFirst.mockResolvedValue({
        id: "existing-folder",
      });

      await expect(
        createFolder("user-1", {
          name: "Programming",
          keyword: "CS",
        })
      ).rejects.toThrow("KEYWORD_ALREADY_EXISTS");

      expect(prismaMock.folder.create).not.toHaveBeenCalled();
    });

    it("creates a nested folder when its parent belongs to the user", async () => {
      prismaMock.folder.findFirst.mockResolvedValue({
        id: "parent-1",
        userId: "user-1",
      });

      prismaMock.folder.create.mockResolvedValue({
        id: "child-1",
        userId: "user-1",
        name: "Semester 1",
        keyword: null,
        parentId: "parent-1",
      });

      const result = await createFolder("user-1", {
        name: "Semester 1",
        parentId: "parent-1",
      });

      expect(result.parentId).toBe("parent-1");
      expect(prismaMock.folder.create).toHaveBeenCalled();
    });
  });

  describe("getFolders", () => {
    it("returns root folders when no parent or search is provided", async () => {
      prismaMock.folder.findMany.mockResolvedValue([]);

      await getFolders("user-1");

      expect(prismaMock.folder.findMany).toHaveBeenCalledWith({
        where: {
          userId: "user-1",
          parentId: null,
        },
        orderBy: {
          name: "asc",
        },
      });
    });

    it("searches folder names and keywords without case sensitivity", async () => {
      prismaMock.folder.findMany.mockResolvedValue([]);

      await getFolders("user-1", undefined, "  physics  ");

      expect(prismaMock.folder.findMany).toHaveBeenCalledWith({
        where: {
          userId: "user-1",
          OR: [
            {
              name: {
                contains: "physics",
                mode: "insensitive",
              },
            },
            {
              keyword: {
                contains: "physics",
                mode: "insensitive",
              },
            },
          ],
        },
        orderBy: {
          name: "asc",
        },
      });
    });
  });
});
