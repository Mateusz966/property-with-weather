export const encodeToken = (key: any) => {
  if (!key) return null;
  return Buffer.from(JSON.stringify(key), "utf8").toString("base64");
};
export const decodeToken = (token: string | null | undefined) => {
  if (!token) return undefined;
  return JSON.parse(Buffer.from(token, "base64").toString("utf8"));
};
