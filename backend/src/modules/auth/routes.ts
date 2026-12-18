import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import type Database from "better-sqlite3";
import { config } from "../../config/env.js";
import { getAuthenticatedUser, requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { AppError } from "../../shared/errors.js";
import { changePasswordSchema, loginSchema } from "./schema.js";
import { changeOwnPassword, getCurrentUser, login, logout } from "./service.js";

const SESSION_COOKIE = "farm_session";

function readToken(cookie: string | undefined): string | undefined {
  return cookie;
}

export function createAuthRouter(db: Database.Database): Router {
  const router = Router();
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: "Too many login attempts. Try again later." }),
  });

  router.post("/login", loginLimiter, validateBody(loginSchema), async (req, res, next) => {
    try {
      const result = await login(db, req.body, config.SESSION_TTL_DAYS);
      res.cookie(SESSION_COOKIE, result.token, {
        httpOnly: true,
        sameSite: "lax",
        secure: config.NODE_ENV === "production",
        path: "/",
        maxAge: config.SESSION_TTL_DAYS * 86_400_000,
      });
      res.json({ user: result.user });
    } catch (error) {
      next(error);
    }
  });

  router.post("/logout", (req, res, next) => {
    try {
      logout(db, readToken(req.cookies[SESSION_COOKIE]));
      res.clearCookie(SESSION_COOKIE, {
        httpOnly: true,
        sameSite: "lax",
        secure: config.NODE_ENV === "production",
        path: "/",
      });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.post(
    "/change-password",
    requireAuth(db),
    validateBody(changePasswordSchema),
    async (req, res, next) => {
      try {
        const user = getAuthenticatedUser(req);
        const token = readToken(req.cookies[SESSION_COOKIE]);
        if (!token) throw new AppError(401, "You are not signed in.");
        await changeOwnPassword(db, { userId: user.id, token, ...req.body });
        res.json({ message: "Password updated." });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get("/me", (req, res, next) => {
    try {
      const user = getCurrentUser(db, readToken(req.cookies[SESSION_COOKIE]));
      if (!user) throw new AppError(401, "You are not signed in.");
      res.json({ user });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
