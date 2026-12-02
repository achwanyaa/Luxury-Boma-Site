import { Suspense } from "react";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { sizeBands } from "@/lib/content";
import { site } from "@/lib/site";
import { requireAdmin } from "@/lib/server/auth";
import { calendarReady } from "@/lib/server/calendar";
import { getRates, getSettings } from "@/lib/server/leads";
import { whatsappReady } from "@/lib/server/whatsapp";
import { saveSettings } from "../../actions";

export default function SettingsPage() {
  return (
    <>
      <p className="eyebrow">Settings</p>
      <h1 className="display mt-2 text-4xl sm:text-5xl">How the pipeline behaves</h1>
      <Suspense fallback={<p className="mt-10 text-mute">Loading settings…</p>}>
        <SettingsForm />
      </Suspense>
    </>
  );
}

const ONE_OFF = [
  { id: "tour", name: "Tour" },
  { id: "listing", name: "Listing" },
  { id: "launch", name: "Launch" },
];

async function SettingsForm() {
  await requireAdmin();
  const [settings, rates] = await Promise.all([getSettings(), getRates()]);
  const connections = [
    { name: "WhatsApp sending", on: whatsappReady(), off: "Messages wait in the panel for you to send by hand." },
    { name: "WhatsApp receiving", on: Boolean(process.env.WHATSAPP_APP_SECRET && process.env.WHATSAPP_VERIFY_TOKEN), off: "Incoming messages are not read yet." },
    { name: "Google Calendar", on: calendarReady(), off: "Bookings stay in the panel only." },
    { name: "Owner alerts", on: Boolean(process.env.OWNER_WHATSAPP), off: "You are not messaged when a lead needs you." },
  ];

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <ActionForm action={saveSettings} className="space-y-8">
        <section className="card p-6">
          <h2 className="font-display text-2xl text-cream">Replies</h2>
          <label className="mt-4 flex items-start gap-3 text-cream">
            <input type="checkbox" name="auto_send" defaultChecked={settings.autoSend} className="mt-1 accent-[#dcb65e]" />
            <span>
              Send quotes automatically
              <span className="block text-sm text-mute">Standard enquiries get their quote straight away. Villas, large commercial space, work outside Nairobi and monthly work always wait for you.</span>
            </span>
          </label>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Num label="Days before a follow-up" name="follow_up_days" value={settings.followUpDays} />
            <Num label="Follow-ups before it comes to you" name="max_follow_ups" value={settings.maxFollowUps} />
          </div>
          <div className="mt-5">
            <label htmlFor="payment_details" className="text-sm text-mute">
              Payment details added to quote messages
            </label>
            <textarea id="payment_details" name="payment_details" rows={3} defaultValue={settings.paymentDetails} className="field mt-1" placeholder="M-Pesa till or bank details for the deposit" />
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-display text-2xl text-cream">Prices (KES)</h2>
          <p className="mt-1 text-sm text-mute">Kept private in the database. Leave a box empty to have that size and package come to you instead of being quoted.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-sm">
              <thead>
                <tr className="text-left text-mute">
                  <th className="pb-2 font-normal">Size</th>
                  {ONE_OFF.map((p) => (
                    <th key={p.id} className="pb-2 font-normal">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sizeBands.map((b) => (
                  <tr key={b.id} className="border-t border-line">
                    <td className="py-2 pr-3 text-cream">{b.label}</td>
                    {ONE_OFF.map((p) => (
                      <td key={p.id} className="py-2 pr-2">
                        <input name={`rate:${b.id}:${p.id}`} inputMode="numeric" defaultValue={rates[b.id]?.[p.id] ?? ""} aria-label={`${p.name}, ${b.label}`} className="field w-28 py-2" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 max-w-xs">
            <Num label="Hosting per tour per year, after the first 12 months" name="hosting_renewal" value={settings.hostingRenewal} />
          </div>
        </section>

        <Submit busy="Saving…">Save settings</Submit>
      </ActionForm>

      <section className="card h-fit p-6">
        <h2 className="font-display text-2xl text-cream">Connections</h2>
        <ul className="mt-4 space-y-4 text-sm">
          {connections.map((c) => (
            <li key={c.name} className="border-t border-line pt-3">
              <p className="flex justify-between gap-3 text-cream">
                {c.name}
                <span className={c.on ? "text-gold" : "text-mute"}>{c.on ? "Connected" : "Not connected"}</span>
              </p>
              {!c.on && <p className="mt-1 text-mute">{c.off}</p>}
            </li>
          ))}
        </ul>
        <p className="mt-5 border-t border-line pt-4 text-sm text-mute">
          WhatsApp webhook address:
          <span className="mt-1 block break-all text-cream">{site.url}/api/whatsapp/webhook</span>
        </p>
      </section>
    </div>
  );
}

function Num({ label, name, value }: { label: string; name: string; value: number }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm text-mute">
        {label}
      </label>
      <input id={name} name={name} inputMode="numeric" defaultValue={value || ""} className="field mt-1" />
    </div>
  );
}
