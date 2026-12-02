import { createSign } from "node:crypto";

// Google Calendar through a service account: a robot Google account that the owner
// shares their calendar with. Needs GOOGLE_SA_EMAIL, GOOGLE_SA_KEY and GOOGLE_CALENDAR_ID.
// Without them the panel still shows bookings, with an "Add to Google Calendar" link.

export const calendarReady = () => Boolean(process.env.GOOGLE_SA_EMAIL && process.env.GOOGLE_SA_KEY && process.env.GOOGLE_CALENDAR_ID);

const b64 = (v: string | Buffer) => Buffer.from(v).toString("base64url");
let cached: { token: string; until: number } | undefined;

async function accessToken() {
  if (cached && cached.until > Date.now() + 60000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64(JSON.stringify({ iss: process.env.GOOGLE_SA_EMAIL, scope: "https://www.googleapis.com/auth/calendar.events", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const key = process.env.GOOGLE_SA_KEY!.replace(/\\n/g, "\n");
  const signature = createSign("RSA-SHA256").update(`${head}.${claim}`).sign(key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claim}.${signature}` }),
  });
  const data = (await res.json()) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!data.access_token) throw new Error(data.error_description || "Google did not accept the calendar key");
  cached = { token: data.access_token, until: Date.now() + (data.expires_in ?? 3000) * 1000 };
  return cached.token;
}

const nextDay = (iso: string) => new Date(new Date(`${iso}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10);
const base = () => `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(process.env.GOOGLE_CALENDAR_ID!)}/events`;

export type Shoot = { date: string; title: string; details: string; location: string };

// Adds (or moves) an all-day shoot. Returns the calendar's id for the event.
export async function saveShoot(shoot: Shoot, eventId?: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!calendarReady()) return { ok: false, error: "not-configured" };
  try {
    const res = await fetch(eventId ? `${base()}/${eventId}` : base(), {
      method: eventId ? "PATCH" : "POST",
      headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ summary: shoot.title, description: shoot.details, location: shoot.location, start: { date: shoot.date }, end: { date: nextDay(shoot.date) } }),
    });
    const data = (await res.json()) as { id?: string; error?: { message?: string } };
    if (!res.ok || !data.id) return { ok: false, error: data.error?.message || `Google replied ${res.status}` };
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not reach Google Calendar" };
  }
}

export type CalendarEvent = { id: string; date: string; title: string };

// Everything on the calendar for the coming weeks, so other commitments show beside shoots.
export async function upcomingEvents(days = 45): Promise<CalendarEvent[]> {
  if (!calendarReady()) return [];
  try {
    const params = new URLSearchParams({ timeMin: new Date().toISOString(), timeMax: new Date(Date.now() + days * 86400000).toISOString(), singleEvents: "true", orderBy: "startTime", maxResults: "100" });
    const res = await fetch(`${base()}?${params}`, { headers: { Authorization: `Bearer ${await accessToken()}` } });
    const data = (await res.json()) as { items?: { id: string; summary?: string; start?: { date?: string; dateTime?: string } }[] };
    return (data.items ?? []).map((e) => ({ id: e.id, title: e.summary ?? "Busy", date: (e.start?.date ?? e.start?.dateTime ?? "").slice(0, 10) }));
  } catch {
    return [];
  }
}

// One-tap link that opens Google Calendar with the shoot filled in.
export function addToCalendarLink(shoot: Shoot) {
  const day = (iso: string) => iso.replace(/-/g, "");
  const params = new URLSearchParams({ action: "TEMPLATE", text: shoot.title, details: shoot.details, location: shoot.location, dates: `${day(shoot.date)}/${day(nextDay(shoot.date))}` });
  return `https://calendar.google.com/calendar/render?${params}`;
}
