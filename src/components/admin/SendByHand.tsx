"use client";

import { useTransition } from "react";
import { markSent } from "@/app/admin/actions";

// One tap: opens WhatsApp with the message already written to the client, and
// records it as sent. Used until WhatsApp's own sending is connected.
export default function SendByHand({ leadId, messageId, phone, text, primary = false }: { leadId: number; messageId: number; phone: string; text: string; primary?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={primary ? "btn-gold disabled:opacity-60" : "text-gold hover:text-cream"}
      onClick={() => {
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
        const fd = new FormData();
        fd.set("id", String(leadId));
        fd.set("message", String(messageId));
        start(() => markSent(fd));
      }}
    >
      {pending ? "Opening WhatsApp…" : "Send in WhatsApp"}
    </button>
  );
}
