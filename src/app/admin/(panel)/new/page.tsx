import Link from "next/link";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { packages, propertyTypes, sizeBands } from "@/lib/content";
import { addLead } from "../../actions";

const sources = [
  { value: "call", label: "Phone call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "referral", label: "Referral" },
  { value: "walk-in", label: "Met in person" },
  { value: "other", label: "Other" },
];

// For enquiries that did not come through the website: calls, DMs, referrals.
export default function NewLeadPage() {
  return (
    <div className="max-w-2xl">
      <Link href="/admin" className="text-sm text-gold hover:text-cream">
        ← All leads
      </Link>
      <h1 className="display mt-4 text-4xl sm:text-5xl">Add a lead</h1>
      <ActionForm action={addLead} className="mt-8 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" name="name" required />
          <Input label="Company" name="company" />
          <Input label="WhatsApp number" name="phone" placeholder="0712 345 678" />
          <Pick label="Where it came from" name="source" options={sources} />
          <Pick label="Property type" name="property_type" options={propertyTypes.map((p) => ({ value: p, label: p }))} blank />
          <Pick label="Size" name="size_band" options={sizeBands.map((b) => ({ value: b.id, label: b.label }))} blank />
          <Input label="Location" name="location" placeholder="Kilimani, Nairobi" />
          <Input label="Preferred shoot date" name="shoot_date" type="date" />
          <Pick label="Interested in" name="package" options={packages.map((p) => ({ value: p.id, label: p.name }))} blank="Not sure yet" />
        </div>
        <div>
          <label htmlFor="notes" className="text-sm text-mute">
            Notes
          </label>
          <textarea id="notes" name="notes" rows={3} className="field mt-1" placeholder="The unit is vacant and on the 13th floor." />
        </div>
        <Submit busy="Adding…">Add lead</Submit>
      </ActionForm>
    </div>
  );
}

function Input({ label, name, type = "text", placeholder, required }: { label: string; name: string; type?: string; placeholder?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm text-mute">
        {label}
      </label>
      <input id={name} name={name} type={type} placeholder={placeholder} required={required} className={`field mt-1 ${type === "date" ? "[color-scheme:dark]" : ""}`} />
    </div>
  );
}

function Pick({ label, name, options, blank }: { label: string; name: string; options: { value: string; label: string }[]; blank?: boolean | string }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm text-mute">
        {label}
      </label>
      <select id={name} name={name} className="field mt-1 [color-scheme:dark]">
        {blank && <option value="">{typeof blank === "string" ? blank : "Not set"}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
