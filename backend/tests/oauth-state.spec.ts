import { describe, expect, it } from "vitest";
import {
  generateOAuthState,
  hashOAuthState,
  validateOAuthState,
} from "../src/utils/oauth-state";

describe("OAuth state security", () => {
  it("generates unique random states", () => {
    const first = generateOAuthState();
    const second = generateOAuthState();

    expect(first).not.toBe(second);
    expect(first).toHaveLength(64);
  });

  it("generates a consistent SHA-256 hash", () => {
    const state = generateOAuthState();

    expect(hashOAuthState(state)).toBe(hashOAuthState(state));
    expect(hashOAuthState(state)).not.toBe(state);
  });

  it("validates matching states", () => {
    const state = generateOAuthState();

    expect(validateOAuthState(state, state)).toBe(true);
  });

  it("rejects different states", () => {
    expect(validateOAuthState("state-one", "state-two")).toBe(false);
  });

  it("rejects empty states", () => {
    expect(validateOAuthState("", "some-state")).toBe(false);
    expect(validateOAuthState("some-state", "")).toBe(false);
  });
});