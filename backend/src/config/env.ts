import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, "JWT_SECRET phai co it nhat 32 ky tu"),
  JWT_EXPIRES_IN: z.string().default("8h"),
  AUDIT_RPC_URL: z.preprocess(value => value === "" ? undefined : value, z.string().url().optional()),
  AUDIT_CHAIN_ID: z.preprocess(value => value === "" ? undefined : value, z.coerce.number().int().positive().optional()),
  AUDIT_CONTRACT_ADDRESS: z.preprocess(value => value === "" ? undefined : value, z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional()),
  AUDIT_CONTRACT_CODE_HASH: z.preprocess(value => value === "" ? undefined : value, z.string().regex(/^0x[a-fA-F0-9]{64}$/).optional()),
  AUDIT_PUBLISHER_PRIVATE_KEY: z.preprocess(value => value === "" ? undefined : value, z.string().regex(/^0x[a-fA-F0-9]{64}$/).optional()),
  AUDIT_ENCRYPTION_KEY: z.preprocess(value => value === "" ? undefined : value, z.string().regex(/^[a-fA-F0-9]{64}$/).optional()),
  AUDIT_CONFIRMATIONS: z.coerce.number().int().min(1).default(2),
  AUDIT_RECONCILE_INTERVAL_MS: z.coerce.number().int().min(5000).default(60000),
  AUDIT_RECONCILE_BATCH_SIZE: z.coerce.number().int().min(1).max(100).default(20)
});

export const env = envSchema.parse(process.env);

export function isAuditChainReaderConfigured(): boolean {
  return Boolean(
    env.AUDIT_RPC_URL &&
    env.AUDIT_CHAIN_ID &&
    env.AUDIT_CONTRACT_ADDRESS &&
    env.AUDIT_CONTRACT_CODE_HASH
  );
}

export function isAuditVerificationConfigured(): boolean {
  return isAuditChainReaderConfigured() && Boolean(env.AUDIT_ENCRYPTION_KEY);
}

export function isAuditPublisherConfigured(): boolean {
  return Boolean(
    env.AUDIT_RPC_URL &&
    env.AUDIT_CHAIN_ID &&
    env.AUDIT_CONTRACT_ADDRESS &&
    env.AUDIT_CONTRACT_CODE_HASH &&
    env.AUDIT_PUBLISHER_PRIVATE_KEY &&
    env.AUDIT_ENCRYPTION_KEY
  );
}
