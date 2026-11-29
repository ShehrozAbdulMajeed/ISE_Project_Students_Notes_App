
import prisma from "../config/database";

export async function getFiles(
  userId: string,
  folderId?: string,
  search?: string
) {
  if (folderId && !search?.trim()) {
    const folder = await prisma.folder.findFirst({
      where: {
        id: folderId,
        userId,
      },
      select: { id: true },
    });

    if (!folder) throw new Error("FOLDER_NOT_FOUND");
  }

  const files = await prisma.file.findMany({
    where: {
      userId,
      deletedAt: null,
      ...(search?.trim()
        ? {
            originalName: {
              contains: search.trim(),
              mode: "insensitive",
            },
          }
        : {
            folderId: folderId ?? null,
          }),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      size: true,
      folderId: true,
      createdAt: true,
    },
  });

  return files.map((file) => ({
    ...file,
    size: file.size.toString(),
  }));
}
