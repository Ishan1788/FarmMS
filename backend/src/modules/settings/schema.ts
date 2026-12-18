import { z } from "zod";

export const settingsIdParamsSchema = z.object({ id: z.string().min(1).max(100) });

export const newCategorySchema = z.object({
  kind: z.enum(["EXPENSE", "INVESTMENT", "INCOME"]),
  name: z.string().trim().min(1).max(80),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  isActive: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: "Provide at least one field to update.",
});

export const newDeathReasonSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const updateDeathReasonSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  isActive: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: "Provide at least one field to update.",
});
