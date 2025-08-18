import { z } from "zod";

export const SortDirectionEnum = z.enum(["ASC", "DESC"]).default("DESC");

export const propertyFilterSchema = z
  .object({
    city: z.string().trim().optional(),
    state: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2}$/)
      .optional(),
    zipCode: z
      .string()
      .trim()
      .regex(/^\d{5}$/)
      .optional(),
  })
  .strict()
  .refine((f) => Object.keys(f).length > 0 || true, { message: "ok" });

export const listPropertiesSchema = z.object({
  filter: propertyFilterSchema.optional(),
  sortDirection: SortDirectionEnum.optional(),
  limit: z.number().int().min(1).max(100).optional(),
  nextToken: z.string().optional(),
});

export type ListPropertiesQuery = z.infer<typeof listPropertiesSchema>;
