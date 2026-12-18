import { Router } from "express";
import type Database from "better-sqlite3";
import { getAuthenticatedUser, requireRole } from "../../middleware/auth.js";
import { getStringParam, validateBody, validateParams } from "../../middleware/validate.js";
import { calendarPreferenceSchema, createUserSchema, updateUserSchema, userIdParamsSchema } from "./schema.js";
import {
  createManagedUser,
  listUsers,
  saveCalendarPreference,
  updateManagedUser,
} from "./service.js";

export function createUsersRouter(db: Database.Database): Router {
  const router = Router();

  router.patch(
    "/me/calendar-preference",
    validateBody(calendarPreferenceSchema),
    (req, res, next) => {
      try {
        const user = getAuthenticatedUser(req);
        saveCalendarPreference(db, user.id, req.body.calendarPref);
        res.json({ calendarPref: req.body.calendarPref });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get("/", requireRole("ADMIN"), (_req, res, next) => {
    try {
      res.json({ users: listUsers(db) });
    } catch (error) {
      next(error);
    }
  });

  router.post("/", requireRole("ADMIN"), validateBody(createUserSchema), async (req, res, next) => {
    try {
      await createManagedUser(db, req.body);
      res.status(201).json({ message: "User created." });
    } catch (error) {
      next(error);
    }
  });

  router.patch(
    "/:id",
    requireRole("ADMIN"),
    validateParams(userIdParamsSchema),
    validateBody(updateUserSchema),
    async (req, res, next) => {
      try {
        const cookie = req.cookies?.farm_session;
        const currentSessionToken = typeof cookie === "string" ? cookie : undefined;
        await updateManagedUser(db, getStringParam(req, "id"), req.body, currentSessionToken);
        res.json({ message: "User updated." });
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
