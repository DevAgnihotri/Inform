export function getBaseUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_BASE_URL,
    process.env.NEXTAUTH_URL,
    process.env.VERCEL_URL,
  ].filter(Boolean) as string[];

  const raw = candidates[0] || "http://localhost:3000";

  // VERCEL_URL is often host-only (e.g. my-app.vercel.app), so normalize it.
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  return normalized.replace(/\/$/, "");
}