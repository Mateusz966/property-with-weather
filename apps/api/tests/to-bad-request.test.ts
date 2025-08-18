import { ZodError, z } from "zod";

import { describe, it, expect } from "@jest/globals";
import { badRequestFromZod } from "../validation/to-bad-request";

describe("badRequestFromZod", () => {
  it("should create error with correct message", () => {
    const schema = z.string();
    const error: ZodError = schema.safeParse(123).error!;

    const result = badRequestFromZod(error);
    expect(result.message).toBe("Validation failed: : Invalid input: expected string, received number");
  });

  it("should add correct error code in extensions", () => {
    const schema = z.string();
    const error: ZodError = schema.safeParse(123).error!;

    const result = badRequestFromZod(error);
    expect(result.extensions.code).toBe("BAD_USER_INPUT");
  });

  it("should format single validation error correctly", () => {
    const schema = z.string();
    const error = schema.safeParse(123).error!;

    const result = badRequestFromZod(error);
    expect(result.extensions.details).toHaveLength(1);
    expect(result.extensions.details[0]).toEqual({
      path: "",
      message: expect.any(String),
    });
  });

  it("should format multiple validation errors correctly", () => {
    const schema = z.object({
      name: z.string(),
      age: z.number(),
    });
    const error: ZodError = schema.safeParse({ name: 123, age: "invalid" }).error!;

    const result = badRequestFromZod(error);
    expect(result.extensions.details).toHaveLength(2);
    expect(result.extensions.details).toEqual(
      expect.arrayContaining([
        { path: "name", message: expect.any(String) },
        { path: "age", message: expect.any(String) },
      ])
    );
  });
});

export { badRequestFromZod };
