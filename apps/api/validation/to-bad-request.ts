// apps/api/validation/bad-request-from-zod.ts
import { ZodError } from "zod";


export type BadUserInputExtensions = {
  code: "BAD_USER_INPUT";
  details: Array<{ path: string; message: string }>;
};


export function badRequestFromZod(error: ZodError): Error & { extensions: BadUserInputExtensions } {
  const details = error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));


  const pretty = details.map(d => `${d.path}: ${d.message}`).join("; ");
  const err = new Error(`Validation failed: ${pretty}`) as Error & { extensions: BadUserInputExtensions };


  err.extensions = { code: "BAD_USER_INPUT", details };


  return err;
}





