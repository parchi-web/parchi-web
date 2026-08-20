import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

function requireEnv(name: string): Buffer {
  const raw = process.env[name];
  if (!raw) throw new Error(`${name} is not set`);
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new Error(`${name} must be 32 bytes, base64 encoded`);
  }
  return key;
}

export function normaliseName(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function nameHash(value: string): string {
  const normalised = normaliseName(value);
  if (!normalised) throw new Error("name is empty after normalisation");
  return createHmac("sha256", requireEnv("SUBJECT_NAME_PEPPER"))
    .update(normalised)
    .digest("hex");
}

export function sameName(a: string, b: string): boolean {
  const x = Buffer.from(nameHash(a), "hex");
  const y = Buffer.from(nameHash(b), "hex");
  return timingSafeEqual(x, y);
}

export function encryptName(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", requireEnv("SUBJECT_NAME_KEY"), iv);
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${body.toString("base64url")}.${tag.toString("base64url")}`;
}

export function decryptName(payload: string): string {
  const [version, iv, body, tag] = payload.split(".");
  if (version !== "v1" || !iv || !body || !tag) {
    throw new Error("unrecognised ciphertext");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    requireEnv("SUBJECT_NAME_KEY"),
    Buffer.from(iv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(body, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
