"use client";

import { useState, useTransition } from "react";
import { prospectSent } from "@/app/admin/actions";

// The message for one prospect, editable, with the one-tap WhatsApp send.
export default function ProspectMessage({ id, phone, initial, label }: { id: number; phone: string; initial: string; label: string }) {
  const [text, setText] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <div>
      <label htmlFor={`m${id}`} className="sr-only">
        Message
      </label>
      <textarea id={`m${id}`} rows={6} value={text} onChange={(e) => setText(e.target.value)} className="field text-sm leading-relaxed" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn-gold disabled:opacity-60"
          disabled={pending || !phone || !text.trim()}
          onClick={() => {
            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
            start(() => prospectSent(id, text));
          }}
        >
          {pending ? "Opening WhatsApp…" : label}
        </button>
        {!phone && <span className="text-sm text-mute">No WhatsApp number yet.</span>}
      </div>
    </div>
  );
}
