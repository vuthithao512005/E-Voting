import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { hexlify, keccak256, toUtf8Bytes } from "ethers";

export type AuditVerificationPayload = {
  snapshot: Record<string, unknown>;
  salt: string;
};

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) throw new Error("Audit snapshot value cannot be serialized.");
    return serialized;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Audit snapshot contains a non-finite number.");
    const serialized = JSON.stringify(value);
    if (serialized === undefined) throw new Error("Audit snapshot number cannot be serialized.");
    return serialized;
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return `{${keys.map(key => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(",")}}`;
  }
  throw new Error("Audit snapshot contains an unsupported value.");
}

export function createAuditSalt(): string {
  return hexlify(randomBytes(32));
}

export function createElectionReference(): string {
  return hexlify(randomBytes(32));
}

export function createAuditCommitment(snapshot: Record<string, unknown>, salt: string): string {
  if (!/^0x[a-fA-F0-9]{64}$/.test(salt)) throw new Error("Audit salt must be 32-byte hex.");
  const preimage = `E-VOTING-ELECTION-AUDIT-V1\n${canonicalJson(snapshot)}\n${salt.toLowerCase()}`;
  return keccak256(toUtf8Bytes(preimage));
}

export function encryptVerificationPayload(payload: AuditVerificationPayload, keyHex: string): string {
  if (!/^[a-fA-F0-9]{64}$/.test(keyHex)) throw new Error("Audit encryption key must be 32-byte hex.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(keyHex, "hex"), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  return [ "v1", iv.toString("base64url"), tag.toString("base64url"), encrypted.toString("base64url") ].join(".");
}

export function decryptVerificationPayload(encoded: string, keyHex: string): AuditVerificationPayload {
  if (!/^[a-fA-F0-9]{64}$/.test(keyHex)) throw new Error("Audit encryption key must be 32-byte hex.");
  const [version, ivPart, tagPart, encryptedPart, extra] = encoded.split(".");
  if (version !== "v1" || !ivPart || !tagPart || !encryptedPart || extra !== undefined) {
    throw new Error("Unsupported or malformed audit verification payload.");
  }
  const decipher = createDecipheriv("aes-256-gcm", Buffer.from(keyHex, "hex"), Buffer.from(ivPart, "base64url"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(encryptedPart, "base64url")),
    decipher.final()
  ]).toString("utf8");
  const parsed = JSON.parse(plain) as AuditVerificationPayload;
  if (!parsed || typeof parsed !== "object" || !parsed.snapshot || typeof parsed.salt !== "string") {
    throw new Error("Invalid audit verification payload.");
  }
  return parsed;
}

export function verifyAuditCommitment(payload: AuditVerificationPayload, expectedCommitment: string): boolean {
  return createAuditCommitment(payload.snapshot, payload.salt).toLowerCase() === expectedCommitment.toLowerCase();
}
