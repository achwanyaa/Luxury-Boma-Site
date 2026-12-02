import { addOns, packages, sizeBands } from "@/lib/content";
import type { Lead, Rates } from "./leads";

// Decides what an enquiry should get: a quote, a question, or the owner's attention.
// Everything standard is quoted straight away; anything unusual is held for a person.

export type OneOff = "tour" | "listing" | "launch";
const ORDER: OneOff[] = ["tour", "listing", "launch"];

export type Decision =
  | { action: "quote"; package: OneOff; amount: number; upsell?: { package: OneOff; amount: number }; note?: string }
  | { action: "ask-size" }
  | { action: "escalate"; reason: string };

const AWAY = /\b(mombasa|kisumu|nakuru|eldoret|naivasha|nanyuki|diani|malindi|kilifi|watamu|lamu|nyeri|meru|kisii|kakamega|kericho|machakos|kajiado|narok|maasai mara|mara|nyali|thika|uganda|kampala|tanzania|arusha|dar es salaam|zanzibar|rwanda|kigali)\b/i;

export const isVacant = (lead: Pick<Lead, "notes">) => /\b(vacant|empty|unfurnished|not furnished|no furniture)\b/i.test(lead.notes);

export function packageName(id: string) {
  return packages.find((p) => p.id === id)?.name ?? id;
}

export function decide(lead: Lead, rates: Rates, forced?: OneOff): Decision {
  const wants = lead.wants.map((w) => w.toLowerCase());
  const chosen = ORDER.filter((id) => wants.includes(packageName(id).toLowerCase()));
  const wantsFilm = wants.includes("film and social");
  const extras = addOns.filter((a) => wants.includes(a.name.toLowerCase())).map((a) => a.name);

  if (!forced && wantsFilm && chosen.length === 0) return { action: "escalate", reason: "Asked about monthly Film and social: needs a call to scope." };
  if (!lead.size_band) return { action: "ask-size" };
  if (!forced && (lead.size_band === "com-large" || lead.size_band === "villa")) {
    return { action: "escalate", reason: `${sizeBands.find((b) => b.id === lead.size_band)?.label}: priced by quote.` };
  }
  if (!forced && AWAY.test(lead.location)) return { action: "escalate", reason: `Outside Nairobi (${lead.location}): add travel before quoting.` };

  // Nothing chosen ("Not sure yet"): recommend Listing for an empty unit, Tour otherwise.
  const pkg: OneOff = forced ?? chosen[chosen.length - 1] ?? (isVacant(lead) ? "listing" : "tour");
  const amount = rates[lead.size_band]?.[pkg];
  if (!amount) return { action: "escalate", reason: `No price is set for ${packageName(pkg)} at this size. Add it in Settings.` };

  const next = pkg === "tour" && isVacant(lead) ? "listing" : undefined;
  const nextAmount = next ? rates[lead.size_band]?.[next] : undefined;
  const notes = [wantsFilm ? "also asked about Film and social" : "", extras.length ? `also asked about ${extras.join(", ")}` : ""].filter(Boolean);
  return {
    action: "quote",
    package: pkg,
    amount,
    upsell: next && nextAmount ? { package: next, amount: nextAmount } : undefined,
    note: notes.length ? notes.join("; ") : undefined,
  };
}
