import cookieParser from "cookie-parser";
import express from "express";
import type Database from "better-sqlite3";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { projectRoot } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { requireAuth } from "./middleware/auth.js";
import { createAuthRouter } from "./modules/auth/routes.js";
import { createSettingsRouter } from "./modules/settings/routes.js";
import { createUsersRouter } from "./modules/users/routes.js";
import { AppError } from "./shared/errors.js";

export function createApp(db: Database.Database, serveFrontend = false): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, _res, next) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      const origin = req.get("origin");
      const expectedOrigin = `${req.protocol}://${req.get("host")}`;
      if (!origin || origin !== expectedOrigin) {
        next(new AppError(403, "Request Origin does not match this app."));
        return;
      }
    }
    next();
  });
  app.use(express.json({ limit: "16kb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/v1/auth", createAuthRouter(db));
  app.use("/api/v1/users", requireAuth(db), createUsersRouter(db));
  app.use("/api/v1/settings", requireAuth(db), createSettingsRouter(db));
  app.use("/api", (_req, _res, next) => next(new AppError(404, "API route not found.")));

  if (serveFrontend) {
    const frontendDirectory = resolve(projectRoot, "frontend/dist");
    const indexPath = resolve(frontendDirectory, "index.html");
    if (!existsSync(indexPath)) {
      throw new Error("Frontend build is missing. Run `npm run build` before `npm start`.");
    }
    app.use(express.static(frontendDirectory));
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api/")) {
        next(new AppError(404, "Page not found."));
        return;
      }
      res.sendFile(indexPath);
    });
  }

  app.use(errorHandler);
  return app;
}
