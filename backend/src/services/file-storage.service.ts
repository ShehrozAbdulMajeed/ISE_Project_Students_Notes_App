import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { Readable } from "node:stream";
import { getS3Config } from "../config/s3";

export async function uploadToS3(
  storageKey: string,
  body: Readable,
  contentType: string,
  contentLength: number
) {
  const { client, bucket } = getS3Config();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      Body: body,
      ContentType: contentType,
      ContentLength: contentLength,
    })
  );
}

export async function getS3Object(storageKey: string, range?: string) {
  const { client, bucket } = getS3Config();

  return client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      ...(range ? { Range: range } : {}),
    })
  );
}

export async function getS3ObjectMetadata(storageKey: string) {
  const { client, bucket } = getS3Config();

  return client.send(
    new HeadObjectCommand({
      Bucket: bucket,
      Key: storageKey,
    })
  );
}

export async function deleteFromS3(storageKey: string) {
  const { client, bucket } = getS3Config();

  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: storageKey,
    })
  );
}