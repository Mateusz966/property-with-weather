import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";

const sm = new SecretsManagerClient({});
const cache: Record<string, { value: string; ts: number }> = {};
const DEFAULT_TTL_MS = 10 * 60 * 1000 // 10 minutes

export async function getSecretCached(
  arn: string,
  ttlMs = DEFAULT_TTL_MS
): Promise<string> {
  const now = Date.now();
  const hit = cache[arn];
  if (hit && now - hit.ts < ttlMs) return hit.value;

  const res = await sm.send(new GetSecretValueCommand({ SecretId: arn }));
  const val =
    res.SecretString ??
    (res.SecretBinary
      ? Buffer.from(res.SecretBinary as any).toString("utf8")
      : "");
  cache[arn] = { value: val, ts: now };
  return val;
}
