import dotenv from "dotenv";
import { basename, resolve } from "node:path";
import { z } from "zod";

export const projectRoot =
  basename(process.cwd()).toLowerCase() === "backend" ? resolve(process.cwd(), "..") : process.cwd();
dotenv.config({ path: resolve(projectRoot, ".env") });

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  HOST: z.string().min(1).default("127.0.0.1"),
  DB_PATH: z.string().min(1).default("backend/data/farm.db"),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(7),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

export const config = {
  ...parsed.data,
  DB_PATH: resolve(projectRoot, parsed.data.DB_PATH),
};
