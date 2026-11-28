
import { randomUUID } from "node:crypto";
import {
  mkdir,
  writeFile,
  readFile,
  unlink,
} from "node:fs/promises";
import { createReadStream } from "node:fs";
import type { ReadStream } from "node:fs";
import path from "node:path";

const UPLOAD_DIRECTORY = path.resolve(process.cwd(), "uploads");

export async function saveFile(
  userId: string,
  fileBuffer: Buffer
): Promise<{ storageKey: string }> {
  const fileId = randomUUID();
  const storageKey = `users/${userId}/files/${fileId}`;
  const filePath = path.join(UPLOAD_DIRECTORY, storageKey);

  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, fileBuffer, { flag: "wx" });

  return { storageKey };
}

export async function getFile(storageKey: string): Promise<Buffer> {
  const filePath = getSafeFilePath(storageKey);
  return readFile(filePath);
}

export function getFileStream(storageKey: string): ReadStream {
  const filePath = getSafeFilePath(storageKey);
  return createReadStream(filePath);
}

export async function deleteFile(storageKey: string): Promise<void> {
  const filePath = getSafeFilePath(storageKey);

  try {
    await unlink(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}

function getSafeFilePath(storageKey: string): string {
  const normalizedKey = storageKey.replace(/\\/g, "/");
  const segments = normalizedKey.split("/");

  if (
    segments.length !== 4 ||
    segments[0] !== "users" ||
    segments[2] !== "files" ||
    !segments[1] ||
    !segments[3] ||
    segments.some(
      (segment) => segment === "." || segment === ".."
    )
  ) {
    throw new Error("Invalid storage key.");
  }

  return path.join(UPLOAD_DIRECTORY, ...segments);
}
