/**
 * Keeps post-sign-in navigation inside this app.
 *
 * A redirect target arrives from the URL (`?redirect=...`), so it is untrusted
 * input: anything that could send the browser to another site is dropped.
 */
export function safeRedirectPath(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (!value.startsWith("/")) return undefined;
  // "//host" and "/\host" are treated as absolute by browsers.
  if (value.startsWith("//") || value.startsWith("/\\")) return undefined;
  if (value.length < 2) return undefined;
  return value;
}
