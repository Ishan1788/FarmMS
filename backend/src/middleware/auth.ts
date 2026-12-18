import type { RequestHandler } from "express";
import type Database from "better-sqlite3";
import { getCurrentUser } from "../modules/auth/service.js";
import type { PublicUser } from "../modules/auth/repo.js";
import { AppError } from "../shared/errors.js";

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

export function requireAuth(db: Database.Database): RequestHandler {
  return (req, res, next) => {
    const cookie = req.cookies?.farm_session;
    const token = typeof cookie === "string" ? cookie : undefined;
    const user = getCurrentUser(db, token);
    if (!user) {
      res.status(401).json({ error: "You are not signed in." });
      return;
    }
    req.user = user;
    next();
  };
}

export function requireRoles(...roles: PublicUser["role"][]): RequestHandler {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ error: "You are not signed in." });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "You do not have permission to perform this action." });
      return;
    }
    next();
  };
}

export function requireRole(role: PublicUser["role"]): RequestHandler {
  return requireRoles(role);
}

export function getAuthenticatedUser(req: Express.Request): PublicUser {
  if (!req.user) throw new AppError(401, "You are not signed in.");
  return req.user;
}
