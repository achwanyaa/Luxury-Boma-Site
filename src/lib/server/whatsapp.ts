import { createHmac, timingSafeEqual } from "node:crypto";

// WhatsApp Business Platform (Meta's official Cloud API).
// Needs WHATSAPP_TOKEN and WHATSAPP_PHONE_ID to send, WHATSAPP_APP_SECRET to trust
// incoming messages, and WHATSAPP_VERIFY_TOKEN for the one-time webhook handshake.

const version = () => process.env.WHATSAPP_GRAPH_VERSION || "v22.0";

export const whatsappReady = () => Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);

export type SendResult = { ok: true; id: string } | { ok: false; error: string };

async function send(payload: Record<string, unknown>): Promise<SendResult> {
  if (!whatsappReady()) return { ok: false, error: "not-configured" };
  try {
    const res = await fetch(`https://graph.facebook.com/${version()}/${process.env.WHATSAPP_PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...payload }),
    });
    const data = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
    if (!res.ok) return { ok: false, error: data.error?.message || `WhatsApp replied ${res.status}` };
    return { ok: true, id: data.messages?.[0]?.id ?? "" };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not reach WhatsApp" };
  }
}

export const sendText = (to: string, body: string) => send({ to, type: "text", text: { body, preview_url: true } });

export const sendDocument = (to: string, link: string, filename: string, caption = "") =>
  send({ to, type: "document", document: { link, filename, ...(caption ? { caption } : {}) } });

// Outside the 24 hours after a client's last message, WhatsApp only allows messages
// built from a template that Meta has approved.
export const sendTemplate = (to: string, template: string, params: string[], language = "en") =>
  send({
    to,
    type: "template",
    template: { name: template, language: { code: language }, components: params.length ? [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] : [] },
  });

// Meta signs every webhook call with the app secret. Anything unsigned is ignored.
export function signedByMeta(rawBody: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const want = Buffer.from(createHmac("sha256", secret).update(rawBody).digest("hex"));
  const got = Buffer.from(header.slice(7));
  return want.length === got.length && timingSafeEqual(want, got);
}

export type Inbound = { from: string; name: string; waId: string; text: string };

// Pulls the client messages out of a webhook call. Delivery receipts are skipped.
export function readInbound(payload: unknown): Inbound[] {
  const out: Inbound[] = [];
  const entries = (payload as { entry?: { changes?: { value?: Record<string, unknown> }[] }[] })?.entry ?? [];
  for (const entry of entries) {
    for (const change of entry.changes ?? []) {
      const value = change.value ?? {};
      const contacts = (value.contacts as { wa_id?: string; profile?: { name?: string } }[]) ?? [];
      for (const m of (value.messages as Record<string, unknown>[]) ?? []) {
        const from = String(m.from ?? "");
        const type = String(m.type ?? "");
        const text =
          type === "text" ? String((m.text as { body?: string })?.body ?? "")
          : type === "button" ? String((m.button as { text?: string })?.text ?? "")
          : type === "interactive" ? String(((m.interactive as Record<string, { title?: string }>)?.button_reply ?? (m.interactive as Record<string, { title?: string }>)?.list_reply)?.title ?? "")
          : `[${type}]`;
        out.push({ from, waId: String(m.id ?? ""), text, name: contacts.find((c) => c.wa_id === from)?.profile?.name ?? "" });
      }
    }
  }
  return out;
}
