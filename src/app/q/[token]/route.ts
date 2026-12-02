import type { NextRequest } from "next/server";
import { renderQuotePdf } from "@/lib/server/quotePdf";
import { quoteByToken } from "@/lib/server/quotes";

export const maxDuration = 30;

// The quote PDF. The address carries a long random token, so only someone sent the
// link (or WhatsApp fetching it to attach) can open it.
export async function GET(_request: NextRequest, ctx: RouteContext<"/q/[token]">) {
  const { token } = await ctx.params;
  const quote = await quoteByToken(token);
  if (!quote) return new Response("Not found", { status: 404 });
  const pdf = await renderQuotePdf(quote);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${quote.number}-luxuryboma-quote.pdf"`,
      "Cache-Control": "private, max-age=300",
      "X-Robots-Tag": "noindex",
    },
  });
}
