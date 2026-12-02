// Small display helpers shared by the admin pages.

export function ago(date: Date | string | null) {
  if (!date) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} d ago`;
}

export const kes = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

export function niceDate(iso: string | null) {
  if (!iso) return "";
  return new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function niceTime(date: Date | string) {
  return new Date(date).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" });
}

// True while WhatsApp still lets us write freely: 24 hours from the client's last message.
export const withinDay = (date: Date | string | null) => Boolean(date && Date.now() - new Date(date).getTime() < 86400000);

// Today's date in Nairobi, as YYYY-MM-DD.
export const nairobiToday = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
