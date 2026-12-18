import { z } from "zod";

export const userIdParamsSchema = z.object({ id: z.uuid() });

export const createUserSchema = z.object({
  email: z.email().trim().toLowerCase(),
  displayName: z.string().trim().min(1).max(100),
  password: z.string().min(12).max(256),
  role: z.enum(["ADMIN", "EDITOR", "VIEWER"]),
});

export const updateUserSchema = z.object({
  displayName: z.string().trim().min(1).max(100).optional(),
  role: z.enum(["ADMIN", "EDITOR", "VIEWER"]).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(12).max(256).optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: "Provide at least one field to update.",
});

export const calendarPreferenceSchema = z.object({
  calendarPref: z.enum(["BS", "AD"]),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
