import type { NextRequest } from "next/server";
import { propertyTypes, sizeBands } from "@/lib/content";
import { createLead, rateLimited } from "@/lib/server/leads";
import { respond } from "@/lib/server/pipeline";
import { whatsappReady } from "@/lib/server/whatsapp";

// Saves the quote form before the visitor is handed to WhatsApp, so an enquiry is
// never lost if they do not press send. Returns a short reference their message carries.
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = text(body.name, 80);
  const location = text(body.location, 120);
  const propertyType = propertyTypes.find((p) => p === body.propertyType) ?? "";
  if (!name || !location || !propertyType) return Response.json({ error: "Missing details" }, { status: 400 });

  try {
    if (await rateLimited(`enquiry:${ip}`, 6, 60)) return Response.json({ error: "Too many enquiries" }, { status: 429 });
    const shootDate = text(body.shootDate, 10);
    const lead = await createLead({
      source: "website",
      ref: text(body.ref, 5),
      name,
      phone: text(body.phone, 20),
      location,
      property_type: propertyType,
      size_band: sizeBands.find((b) => b.id === body.sizeBand)?.id ?? "",
      size_text: text(body.sizeText, 80),
      wants: Array.isArray(body.wants) ? body.wants.filter((w): w is string => typeof w === "string").slice(0, 12).map((w) => w.slice(0, 60)) : [],
      shoot_date: /^\d{4}-\d{2}-\d{2}$/.test(shootDate) ? shootDate : null,
      notes: text(body.notes, 600),
    });
    // With WhatsApp connected, the reply goes out when their message arrives. Until then the
    // quote is prepared now, so it is waiting in the panel to be sent with one tap.
    if (!whatsappReady()) await respond(lead.id);
    return Response.json({ ref: lead.ref });
  } catch (err) {
    console.error("enquiry", err);
    return Response.json({ error: "Could not save" }, { status: 500 });
  }
}
