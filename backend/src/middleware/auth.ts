import type { RequestHandler } from "express";
import { createHash } from "node:crypto";
import type Database from "better-sqlite3";
import { getCurrentUser } from "../modules/auth/service.js";
import type { PublicUser } from "../modules/auth/repo.js";

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

export function requireAuth(db: Database.Database): RequestHandler {
  return (req, res, next) => {
    const token = req.cookies?.farm_session as string | undefined;
    const user = getCurrentUser(db, token);
    if (!user) {
      res.status(401).json({ error: "You are not signed in." });
      return;
    }
    req.user = user;
    next();
  };
}

export function tokenDigest(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
