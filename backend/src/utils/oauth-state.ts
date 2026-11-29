import crypto from "crypto";

export function generateOAuthState(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashOAuthState(state: string): string {
  return crypto.createHash("sha256").update(state).digest("hex");
}

export function validateOAuthState(
  receivedState: string,
  storedState: string
): boolean {
  if (!receivedState || !storedState) return false;

  const received = Buffer.from(receivedState, "utf8");
  const stored = Buffer.from(storedState, "utf8");

  if (received.length !== stored.length) return false;

  return crypto.timingSafeEqual(received, stored);
}