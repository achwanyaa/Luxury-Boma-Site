"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { addOns, commercialTypes, packages, propertyTypes, sizeBands, type SizeBand } from "@/lib/content";
import { enquiryMessage, type Enquiry } from "@/lib/enquiry";
import { whatsappLink } from "@/lib/site";

// A short reference the WhatsApp message carries, so it can be matched to this form.
function newRef() {
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(bytes, (b) => letters[b % letters.length]).join("");
}

type Errors = Partial<Record<"type" | "size" | "wants" | "location" | "name" | "phone", string>>;

export default function QuoteForm() {
  const preset = useSearchParams().get("package");
  const [type, setType] = useState("");
  const [size, setSize] = useState<SizeBand | "">("");
  const [wants, setWants] = useState<string[]>(() => {
    const match = packages.find((p) => p.id === preset);
    return match ? [match.name] : [];
  });
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState("");

  const commercial = commercialTypes.includes(type);
  const bands = sizeBands.filter((b) => b.commercial === commercial);
  const toggle = (label: string) => setWants((w) => (w.includes(label) ? w.filter((x) => x !== label) : [...w, label]));
  const clear = (key: keyof Errors) => setErrors((e) => ({ ...e, [key]: undefined }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors = {};
    if (!type) found.type = "Choose a property type.";
    if (!size) found.size = "Choose the closest size.";
    if (wants.length === 0) found.wants = "Choose at least one.";
    if (!location.trim()) found.location = "Enter where the property is.";
    if (!name.trim()) found.name = "Enter your name.";
    if (phone.replace(/\D/g, "").length < 9) found.phone = "Enter your WhatsApp number.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const enquiry: Enquiry = { ref: newRef(), propertyType: type, sizeBand: size, sizeText: "", location: location.trim(), wants, shootDate: date, name: name.trim(), phone: phone.trim(), notes: notes.trim() };
    // Saved in the background, so the enquiry reaches us even if WhatsApp is never sent.
    fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(enquiry), keepalive: true }).catch(() => {});
    const link = whatsappLink(enquiryMessage(enquiry));
    setSent(link);
    window.open(link, "_blank", "noopener,noreferrer");
  }

  if (sent) {
    return (
      <div className="card p-8 sm:p-10">
        <h2 className="display text-4xl">Your message is ready in WhatsApp.</h2>
        <p className="mt-3 text-mute">Press send there and we&apos;ll reply with a quote. If WhatsApp didn&apos;t open, use the button below.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href={sent} target="_blank" rel="noopener noreferrer" className="btn-gold">
            Open WhatsApp
          </a>
          <button type="button" className="btn-line" onClick={() => setSent("")}>
            Edit answers
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-10">
      <fieldset>
        <legend className="font-display text-2xl text-cream">1. What kind of property is it?</legend>
        <div className="mt-4 flex flex-wrap gap-2">
          {propertyTypes.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              className={`chip ${type === t ? "chip-on" : ""}`}
              onClick={() => {
                setType(t);
                // Homes are sized by bedrooms and business space by area, so the choice resets.
                if (commercialTypes.includes(t) !== commercial) setSize("");
                clear("type");
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {errors.type && <p className="mt-2 text-sm text-red-300">{errors.type}</p>}
      </fieldset>

      <fieldset>
        <legend className="font-display text-2xl text-cream">2. How big is it?</legend>
        <div className="mt-4 flex flex-wrap gap-2">
          {bands.map((b) => (
            <button
              key={b.id}
              type="button"
              aria-pressed={size === b.id}
              className={`chip ${size === b.id ? "chip-on" : ""}`}
              onClick={() => {
                setSize(b.id);
                clear("size");
              }}
            >
              {b.label}
            </button>
          ))}
        </div>
        {errors.size && <p className="mt-2 text-sm text-red-300">{errors.size}</p>}
      </fieldset>

      <fieldset>
        <legend className="font-display text-2xl text-cream">3. What would you like?</legend>
        <p className="mt-1 text-sm text-mute">Choose as many as you need.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[...packages.map((p) => p.name), ...addOns.map((a) => a.name)].map((label) => (
            <button
              key={label}
              type="button"
              aria-pressed={wants.includes(label)}
              className={`chip ${wants.includes(label) ? "chip-on" : ""}`}
              onClick={() => {
                toggle(label);
                clear("wants");
              }}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={wants.includes("Not sure yet")}
            className={`chip ${wants.includes("Not sure yet") ? "chip-on" : ""}`}
            onClick={() => {
              toggle("Not sure yet");
              clear("wants");
            }}
          >
            Not sure yet
          </button>
        </div>
        {errors.wants && <p className="mt-2 text-sm text-red-300">{errors.wants}</p>}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="location" className="font-display text-2xl text-cream">
            4. Where is it?
          </label>
          <input
            id="location"
            className="field mt-4"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              clear("location");
            }}
            placeholder="Kilimani, Nairobi"
            aria-invalid={Boolean(errors.location)}
          />
          {errors.location && <p className="mt-2 text-sm text-red-300">{errors.location}</p>}
        </div>
        <div>
          <label htmlFor="date" className="font-display text-2xl text-cream">
            Preferred shoot date
          </label>
          <input id="date" type="date" className="field mt-4 [color-scheme:dark]" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="font-display text-2xl text-cream">
            5. Your name
          </label>
          <input
            id="name"
            className="field mt-4"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clear("name");
            }}
            placeholder="Wanjiru Kamau"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && <p className="mt-2 text-sm text-red-300">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="phone" className="font-display text-2xl text-cream">
            WhatsApp number
          </label>
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            className="field mt-4"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clear("phone");
            }}
            placeholder="0712 345 678"
            autoComplete="tel"
            aria-invalid={Boolean(errors.phone)}
          />
          {errors.phone && <p className="mt-2 text-sm text-red-300">{errors.phone}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="font-display text-2xl text-cream">
          Anything else we should know?
        </label>
        <textarea id="notes" rows={3} className="field mt-4" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="The unit is empty and on the 6th floor." />
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-8">
        <button type="submit" className="btn-gold">
          Continue on WhatsApp
        </button>
        <p className="text-sm text-mute">Nothing is sent until you press send in WhatsApp.</p>
      </div>
    </form>
  );
}
