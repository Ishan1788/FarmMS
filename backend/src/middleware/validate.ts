import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../shared/errors.js";

export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(new AppError(400, "Request validation failed.", result.error.flatten()));
      return;
    }

    req.body = result.data;
    next();
  };
}

export function validateParams(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      next(new AppError(400, "Request validation failed.", result.error.flatten()));
      return;
    }

    req.params = result.data as typeof req.params;
    next();
  };
}

export function getStringParam(req: { params: Record<string, unknown> }, name: string): string {
  const value = req.params[name];
  if (typeof value !== "string") throw new AppError(400, `Invalid ${name} parameter.`);
  return value;
}
