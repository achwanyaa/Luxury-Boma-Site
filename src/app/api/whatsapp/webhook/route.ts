import type { NextRequest } from "next/server";
import { handleInbound } from "@/lib/server/pipeline";
import { readInbound, signedByMeta } from "@/lib/server/whatsapp";

// Replies can take a few seconds (a quote is built and sent before answering Meta).
export const maxDuration = 30;

// One-time handshake when the webhook address is saved in Meta's dashboard.
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const token = process.env.WHATSAPP_VERIFY_TOKEN;
  if (token && p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === token) {
    return new Response(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

// Every message a client sends to the business number arrives here.
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!signedByMeta(raw, request.headers.get("x-hub-signature-256"))) return new Response("Bad signature", { status: 401 });
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  for (const message of readInbound(payload)) {
    try {
      await handleInbound(message);
    } catch (err) {
      console.error("whatsapp inbound", err);
    }
  }
  // Always 200 once the call is trusted, so Meta does not keep resending it.
  return new Response("ok", { status: 200 });
}
