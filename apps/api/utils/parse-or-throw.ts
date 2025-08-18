import { badRequestFromZod } from "../validation/to-bad-request";

export const parseOrThrow = <T>(
  schema: { safeParse: (v: unknown) => any },
  value: unknown
) => {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw badRequestFromZod(parsed.error);
  return parsed.data as T;
};
