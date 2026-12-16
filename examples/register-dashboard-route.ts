import "server-only";

/** Call from an authenticated dashboard page using its canonical pathname and title. */
export async function registerDashboardRoute(path: string, displayName: string) {
  const baseUrl = process.env.DOCHUB_URL;
  const token = process.env.DOCHUB_ROUTE_REGISTRATION_TOKEN;
  if (!baseUrl || !token) return;

  try {
    const response = await fetch(new URL("/api/v1/admin/routes/register", baseUrl), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ path, displayName }),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) console.warn("Guideline route registration failed", response.status);
  } catch {
    console.warn("Guideline route registration unavailable");
  }
}
