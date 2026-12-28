import { describe, it, expect } from "vitest";
import {
  hashData,
  toBytes32,
  formatHash,
  generateEncryptionKey,
  exportKey,
  importKey,
} from "@/services/crypto";
import { hashPin } from "@/services/verification";

describe("crypto utilities", () => {
  it("produces deterministic 0x-prefixed SHA-256 hashes for data", async () => {
    const h1 = await hashData("kudumba-vault");
    const h2 = await hashData("kudumba-vault");
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^0x[0-9a-f]{64}$/);
  });

  it("pads hashes to bytes32 and formats truncated hashes", () => {
    expect(toBytes32("abcd")).toBe("0x" + "0".repeat(60) + "abcd");
    expect(toBytes32("0x1234")).toBe("0x" + "0".repeat(60) + "1234");
    const full = "0x" + "a".repeat(64);
    expect(formatHash(full, 4)).toBe("0xaaaa...aaaa");
    expect(formatHash("")).toBe("");
  });

  it("exports and imports AES-256-GCM keys", async () => {
    const key = await generateEncryptionKey();
    const hex = await exportKey(key);
    expect(hex).toMatch(/^[0-9a-f]{64}$/);
    const reimported = await importKey(hex);
    expect(reimported.type).toBe("secret");
    expect(reimported.algorithm.name).toBe("AES-GCM");
  });
});

describe("verification utilities", () => {
  it("hashes PINs deterministically with domain separation", async () => {
    const pinHash1 = await hashPin("1234");
    const pinHash2 = await hashPin("1234");
    const otherHash = await hashPin("4321");
    expect(pinHash1).toBe(pinHash2);
    expect(pinHash1).not.toBe(otherHash);
    expect(pinHash1).toMatch(/^[0-9a-f]{64}$/);
  });
});
