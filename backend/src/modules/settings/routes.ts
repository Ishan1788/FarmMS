import { Router } from "express";
import type Database from "better-sqlite3";
import { requireRoles } from "../../middleware/auth.js";
import { getStringParam, validateBody, validateParams } from "../../middleware/validate.js";
import { settingsIdParamsSchema, newCategorySchema, newDeathReasonSchema, updateCategorySchema, updateDeathReasonSchema } from "./schema.js";
import {
  addCategory,
  addDeathReason,
  editCategory,
  editDeathReason,
  getSettingsLists,
} from "./service.js";

export function createSettingsRouter(db: Database.Database): Router {
  const router = Router();
  const editors = requireRoles("ADMIN", "EDITOR");

  router.get("/", (_req, res, next) => {
    try {
      res.json(getSettingsLists(db));
    } catch (error) {
      next(error);
    }
  });

  router.post("/categories", editors, validateBody(newCategorySchema), (req, res, next) => {
    try {
      addCategory(db, req.body);
      res.status(201).json({ message: "Category added." });
    } catch (error) {
      next(error);
    }
  });

  router.patch(
    "/categories/:id",
    editors,
    validateParams(settingsIdParamsSchema),
    validateBody(updateCategorySchema),
    (req, res, next) => {
      try {
        editCategory(db, getStringParam(req, "id"), req.body);
        res.json({ message: "Category updated." });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post("/death-reasons", editors, validateBody(newDeathReasonSchema), (req, res, next) => {
    try {
      addDeathReason(db, req.body.name);
      res.status(201).json({ message: "Death reason added." });
    } catch (error) {
      next(error);
    }
  });

  router.patch(
    "/death-reasons/:id",
    editors,
    validateParams(settingsIdParamsSchema),
    validateBody(updateDeathReasonSchema),
    (req, res, next) => {
      try {
        editDeathReason(db, getStringParam(req, "id"), req.body);
        res.json({ message: "Death reason updated." });
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
