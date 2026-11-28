import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { encryptToken, decryptToken } from "../src/utils/token-encryption";

test("encrypts and decrypts a Google token correctly", () => {
  const originalToken = "sample-google-access-token";

  const encrypted = encryptToken(originalToken);
  const decrypted = decryptToken(encrypted);

  assert.notEqual(encrypted, originalToken);
  assert.equal(decrypted, originalToken);
});

test("uses a different encrypted value each time", () => {
  const token = "sample-google-access-token";

  const first = encryptToken(token);
  const second = encryptToken(token);

  assert.notEqual(first, second);
});

test("rejects a tampered encrypted token", () => {
  const encrypted = encryptToken("sample-google-access-token");
  const [iv, tag, ciphertext] = encrypted.split(":");

  const tamperedTag = Buffer.from(tag, "base64");
  tamperedTag[0] ^= 1;

  const tampered = [
    iv,
    tamperedTag.toString("base64"),
    ciphertext,
  ].join(":");

  assert.throws(() => decryptToken(tampered));
});