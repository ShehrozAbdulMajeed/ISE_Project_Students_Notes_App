
import { Request, Response } from "express";
import { Readable } from "node:stream";
import prisma from "../config/database";
import { getS3Object, getS3ObjectMetadata } from "../services/file-storage.service";

export async function downloadFileController(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const file = await prisma.file.findFirst({
     where: {
  id: String(req.params.id),
  userId: req.user.id,
},
    });

    if (!file) {
      return res.status(404).json({ success: false, message: "File not found." });
    }

    const metadata = await getS3ObjectMetadata(file.storageKey);
    const totalSize = Number(metadata.ContentLength);

    if (!Number.isSafeInteger(totalSize) || totalSize < 0) {
      return res.status(500).json({ success: false, message: "Invalid file metadata." });
    }

    const rangeHeader = req.headers.range;
    let range: string | undefined;

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);

      if (!match || (!match[1] && !match[2])) {
        res.setHeader("Content-Range", `bytes */${totalSize}`);
        return res.status(416).end();
      }

      let start: number;
      let end: number;

      if (!match[1]) {
        const suffixLength = Number(match[2]);
        if (suffixLength <= 0) {
          res.setHeader("Content-Range", `bytes */${totalSize}`);
          return res.status(416).end();
        }
        start = Math.max(totalSize - suffixLength, 0);
        end = totalSize - 1;
      } else {
        start = Number(match[1]);
        end = match[2] ? Number(match[2]) : totalSize - 1;
      }

      if (start >= totalSize || start > end || !Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
        res.setHeader("Content-Range", `bytes */${totalSize}`);
        return res.status(416).end();
      }

      end = Math.min(end, totalSize - 1);
      range = `bytes=${start}-${end}`;
    }

    const object = await getS3Object(file.storageKey, range);

    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(file.originalName)}`);

    if (metadata.ETag) {
      res.setHeader("ETag", metadata.ETag);
    }

    if (range) {
      res.status(206);
      res.setHeader("Content-Range", object.ContentRange ?? "");
      res.setHeader("Content-Length", String(object.ContentLength));
    } else {
      res.status(200);
      res.setHeader("Content-Length", String(totalSize));
    }

    if (!object.Body) {
      return res.end();
    }

    (object.Body as Readable).on("error", (error) => {
      console.error("S3 download stream failed:", error);
      res.destroy(error);
    });

    (object.Body as Readable).pipe(res);
  } catch (error) {
    console.error("File download failed:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "File download failed.",
      });
    }

    res.destroy();
  }
}
