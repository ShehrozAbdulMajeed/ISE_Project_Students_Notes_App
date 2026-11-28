import prisma from "../config/database";

export async function getFiles(userId: string, folderId?: string) {
  // If a folder is specified, verify that it belongs to this user.
  if (folderId) {
    const folder = await prisma.folder.findFirst({
      where: {
        id: folderId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!folder) {
      throw new Error("FOLDER_NOT_FOUND");
    }
  }

  const files = await prisma.file.findMany({
    where: {
      userId,
      folderId: folderId ?? null,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      size: true,
      folderId: true,
      createdAt: true,
    },
  });

  // Convert BigInt to string because JSON cannot serialize BigInt.
  return files.map((file) => ({
    ...file,
    size: file.size.toString(),
  }));
}