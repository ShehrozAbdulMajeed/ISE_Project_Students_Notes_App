
import prisma from "../config/database";

interface CreateFolderInput {
  name: string;
  keyword?: string | null;
  parentId?: string | null;
}

export async function createFolder(
  userId: string,
  input: CreateFolderInput
) {
  const name = input.name.trim();
  const keyword = input.keyword?.trim() || null;
  const parentId = input.parentId || null;

  if (!name) {
    throw new Error("FOLDER_NAME_REQUIRED");
  }

  // A nested folder must have a parent owned by the same user.
  if (parentId) {
    const parent = await prisma.folder.findFirst({
      where: {
        id: parentId,
        userId,
      },
    });

    if (!parent) {
      throw new Error("PARENT_FOLDER_NOT_FOUND");
    }
  }

  // A keyword, when provided, must be unique per user,
  // ignoring differences in letter casing.
  if (keyword) {
    const existingKeyword = await prisma.folder.findFirst({
      where: {
        userId,
        keyword: {
          equals: keyword,
          mode: "insensitive",
        },
      },
    });

    if (existingKeyword) {
      throw new Error("KEYWORD_ALREADY_EXISTS");
    }
  }

  return prisma.folder.create({
    data: {
      name,
      keyword,
      parentId,
      userId,
    },
  });
}

export async function getFolders(
  userId: string,
  parentId?: string,
  search?: string
) {
  const searchTerm = search?.trim();

  // Searching is global across the user's folders.
  if (searchTerm) {
    return prisma.folder.findMany({
      where: {
        userId,
        OR: [
          {
            name: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
          {
            keyword: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
        ],
      },
      orderBy: {
        name: "asc",
      },
    });
  }

  // Without a search term, return folders at the requested level.
  return prisma.folder.findMany({
    where: {
      userId,
      parentId: parentId || null,
    },
    orderBy: {
      name: "asc",
    },
  });
}
