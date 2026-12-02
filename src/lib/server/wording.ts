import { packages, sizeBands } from "@/lib/content";
import { site } from "@/lib/site";
import type { Lead, Settings } from "./leads";
import type { Quote } from "./quotes";

// Every automatic message, in one place, in plain words.

export const kes = (n: number) => `KES ${n.toLocaleString("en-KE")}`;
const first = (name: string) => name.trim().split(/\s+/)[0] || "there";

export function longDate(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

// "3 bedroom unit on Kirichwa Road" style description of the property.
export function propertyLine(lead: Pick<Lead, "size_band" | "size_text" | "property_type" | "location">) {
  const band = sizeBands.find((b) => b.id === lead.size_band);
  const type = lead.property_type.toLowerCase();
  const kind = band?.commercial ? type || "space" : type === "apartment" || type === "house" ? type : "home";
  // An exact bedroom count, when the lead gave one, reads better than the band.
  const beds = lead.size_text.match(/(\d+)\s*-?\s*bed/i);
  const size = band?.id === "villa" ? "" : beds && !/\bto\b/i.test(lead.size_text) ? `${beds[1]} bedroom` : (band?.short ?? "");
  return `${size ? `${size} ` : ""}${band?.id === "villa" ? "villa" : kind}${lead.location ? ` in ${lead.location}` : ""}`.trim();
}

const covers: Record<string, string> = {
  tour: "the walkable virtual tour, the dollhouse view, a 2D floor plan and 12 months of hosting",
  listing: "the virtual tour, dollhouse view and 2D floor plan, plus a 3D floor plan, 3 rooms furnished digitally and a written advert description",
  launch: "everything in Listing, plus a property film and 4 short cutdowns for social media",
};
const adds: Record<string, string> = {
  listing: "It adds a 3D floor plan, 3 rooms furnished digitally and a written advert description, so buyers see a furnished home instead of empty rooms.",
  launch: "It adds a property film and 4 short cutdowns for social media.",
};
const name = (id: string) => packages.find((p) => p.id === id)?.name ?? id;

export function quoteMessage(lead: Lead, quote: Quote, settings: Settings) {
  const lines = [
    `Hello ${first(lead.name)}, thank you for your enquiry.`,
    "",
    `Attached is our quote for the ${propertyLine(lead)}.`,
    "",
    `${name(quote.package)}: ${kes(quote.amount)}`,
    `This covers ${covers[quote.package]}.`,
  ];
  if (quote.upsell_package) {
    lines.push("", `Since the unit is vacant, you may prefer our ${name(quote.upsell_package)} package at ${kes(quote.upsell_amount)}. ${adds[quote.upsell_package] ?? ""}`.trim());
  }
  lines.push(
    "",
    `${lead.shoot_date ? `We have pencilled in ${longDate(lead.shoot_date)}. ` : ""}To confirm the date we take a 50% deposit, with the balance due before delivery.`,
  );
  if (settings.paymentDetails) lines.push("", settings.paymentDetails);
  lines.push("", quote.upsell_package ? "Which package would you like to go with?" : "Shall we go ahead?");
  return lines.join("\n");
}

export const askSizeMessage = (lead: Lead) =>
  `Hello ${first(lead.name)}, thank you for your enquiry. To send the right quote, how big is the property? For a home, the number of bedrooms; for a business space, the rough floor area in square metres.`;

export const greetingMessage = (who: string) =>
  `Hello ${first(who)}, thank you for contacting Luxuryboma. We create virtual tours, floor plans and film for property.\n\nFor a quote in a minute, tell us about the property here: ${site.url}/quote\n\nOr reply with the property type, its size (bedrooms or square metres) and where it is.`;

export const holdingMessage = (lead: Lead) => `Thank you ${first(lead.name)}. One of our team will reply to you shortly.`;

export function acceptedMessage(lead: Lead, pkg: string, amount: number, settings: Settings) {
  const lines = [
    `Thank you ${first(lead.name)}, ${name(pkg)} it is.`,
    "",
    `The 50% deposit is ${kes(Math.round(amount / 2))}.${lead.shoot_date ? ` Once it is in, ${longDate(lead.shoot_date)} is confirmed.` : " Once it is in, we will confirm the shoot date with you."}`,
  ];
  if (settings.paymentDetails) lines.push("", settings.paymentDetails);
  lines.push("", "On the day, please make sure we have access, power and a clean, cleared unit.");
  return lines.join("\n");
}

export function followUpMessage(lead: Lead, round: number) {
  return round <= 1
    ? `Hello ${first(lead.name)}, just checking you received our quote for the ${propertyLine(lead)}. Happy to answer any questions.`
    : `Hello ${first(lead.name)}, shall we keep a shoot date for the ${propertyLine(lead)}? If now is not the right time, just let us know.`;
}

export const bookedMessage = (lead: Lead, date: string) =>
  `Hello ${first(lead.name)}, your shoot is confirmed for ${longDate(date)}. Please make sure we have access, power and a clean, cleared unit. See you then.`;
