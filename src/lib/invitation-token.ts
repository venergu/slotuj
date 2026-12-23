const TOKEN = /^[\w-]{43}$/;

export function isInvitationToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN.test(value);
}
