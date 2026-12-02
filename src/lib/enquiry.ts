import { commercialTypes, propertyTypes, sizeBands, type SizeBand } from "@/lib/content";

// The enquiry a visitor fills in, and the WhatsApp message it becomes. The same
// shape is read back out of that message when it arrives, so both sides agree.

export type Enquiry = {
  ref?: string;
  propertyType: string;
  sizeBand: SizeBand | "";
  sizeText: string;
  location: string;
  wants: string[];
  shootDate: string;
  name: string;
  phone?: string;
  notes: string;
};

export function enquiryMessage(e: Enquiry) {
  const size = sizeBands.find((b) => b.id === e.sizeBand)?.label ?? e.sizeText;
  return [
    "Hello Luxuryboma, I'd like a quote.",
    "",
    `Property: ${e.propertyType}${size ? `, ${size}` : ""}`,
    `Location: ${e.location}`,
    `Interested in: ${e.wants.join(", ")}`,
    e.shootDate ? `Preferred shoot date: ${e.shootDate}` : "",
    `Name: ${e.name}`,
    e.notes ? `Notes: ${e.notes}` : "",
    e.ref ? `Ref: ${e.ref}` : "",
  ]
    .filter((l, i) => l !== "" || i === 1)
    .join("\n");
}

// Works out a size band from free text such as "3 bedrooms", "studio" or "450 sqm".
export function guessBand(text: string, propertyType = ""): SizeBand | "" {
  const t = text.toLowerCase();
  const exact = sizeBands.find((b) => t.includes(b.label.toLowerCase()));
  if (exact) return exact.id;
  const area = t.match(/([\d,.]+)\s*(m2|m²|sqm|sq\.? ?m|square met)/);
  if (area) {
    const n = Number(area[1].replace(/,/g, ""));
    if (n > 0) return n <= 500 ? "com-500" : n <= 1500 ? "com-1500" : "com-large";
  }
  if (commercialTypes.includes(propertyType)) return "";
  if (/\bvilla|mansion|maisonette\b/.test(t)) return "villa";
  if (/\bstudio|bedsitter|bed-sitter\b/.test(t)) return "studio-1";
  const beds = t.match(/(\d+)\s*-?\s*(bed|br\b|bdr)/);
  if (beds) {
    const n = Number(beds[1]);
    if (n <= 1) return "studio-1";
    if (n <= 3) return "bed-2-3";
    if (n <= 5) return "bed-4-5";
    return "villa";
  }
  return "";
}

// Reads the form's message back. Returns null for ordinary chat that is not an enquiry.
export function parseEnquiry(text: string): Enquiry | null {
  const field = (label: string) => text.match(new RegExp(`^\\s*${label}\\s*:\\s*(.+)$`, "im"))?.[1].trim() ?? "";
  const property = field("Property");
  const location = field("Location");
  const ref = field("Ref").toUpperCase();
  if (!property && !location && !ref) return null;
  const [typePart, ...rest] = property.split(",");
  const propertyType = propertyTypes.find((p) => p.toLowerCase() === typePart.trim().toLowerCase()) ?? typePart.trim();
  const sizeText = rest.join(",").trim();
  const notes = field("Notes");
  return {
    ref: ref || undefined,
    propertyType,
    sizeText,
    sizeBand: guessBand(sizeText, propertyType) || guessBand(notes, propertyType),
    location,
    wants: field("Interested in").split(",").map((w) => w.trim()).filter(Boolean),
    shootDate: /^\d{4}-\d{2}-\d{2}$/.test(field("Preferred shoot date")) ? field("Preferred shoot date") : "",
    name: field("Name"),
    notes,
  };
}
