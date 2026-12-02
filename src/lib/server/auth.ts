import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// One owner, one password (ADMIN_PASSWORD). A signed cookie keeps them signed in.

const COOKIE = "lb_admin";
const DAYS = 30;

const secret = () => process.env.SESSION_SECRET || "";
const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("hex");
const same = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};

export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD && secret());

export function passwordMatches(given: string) {
  return adminConfigured() && same(given, process.env.ADMIN_PASSWORD!);
}

export async function startSession() {
  const expires = Date.now() + DAYS * 86400000;
  (await cookies()).set(COOKIE, `${expires}.${sign(String(expires))}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function signedIn() {
  if (!adminConfigured()) return false;
  const [expires, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(expires && mac && Number(expires) > Date.now() && same(mac, sign(expires)));
}

// Every admin page, action and route calls this before touching data.
export async function requireAdmin() {
  if (!(await signedIn())) redirect("/admin/login");
}
