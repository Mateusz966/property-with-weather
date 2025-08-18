import { z } from "zod";

export const createPropertySchema = z
  .object({
    city: z.string().min(1, "city required").trim(),
    street: z.string().min(1, "street required").trim(),
    state: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2}$/, "state must be 2 letters"),
    zipCode: z
      .string()
      .trim()
      .regex(/^\d{5}$/, "zipCode must be 5 digits"),
  })
  .transform((v) => ({
    city: v.city.replace(/\s+/g, " "),
    street: v.street.replace(/\s+/g, " "),
    state: v.state,
    zipCode: v.zipCode,
  }));

export type CreatePropertyDto = z.infer<typeof createPropertySchema>;
