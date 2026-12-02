import type { DeliverableId } from "@/lib/content";

// Simple line drawings, one per deliverable. Replace with real examples as they become available.
export default function DeliverableIcon({ id }: { id: DeliverableId }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" className="text-gold" aria-hidden="true">
      {id === "tour" && (
        <g {...common}>
          <circle cx="24" cy="24" r="17" />
          <ellipse cx="24" cy="24" rx="17" ry="6.5" />
          <ellipse cx="24" cy="24" rx="6.5" ry="17" />
        </g>
      )}
      {id === "dollhouse" && (
        <g {...common}>
          <path d="M24 6 42 15v18L24 42 6 33V15z" />
          <path d="M6 15l18 9 18-9M24 24v18M15 19.5v18M33 19.5v18" />
        </g>
      )}
      {id === "plan2d" && (
        <g {...common}>
          <rect x="7" y="9" width="34" height="30" />
          <path d="M7 24h14M27 24h14M24 9v9M24 30v9" />
          <path d="M21 24a6 6 0 0 0 6-6" strokeWidth="1" />
        </g>
      )}
      {id === "plan3d" && (
        <g {...common}>
          <path d="M6 30 24 21l18 9-18 9z" />
          <path d="M6 30V20l18-9 18 9v10M24 11v10M15 25.5v-10M33 25.5v-10" />
        </g>
      )}
      {id === "staging" && (
        <g {...common}>
          <path d="M9 27v-7a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v7" />
          <path d="M5 27a3 3 0 0 1 6 0v4h26v-4a3 3 0 0 1 6 0v9H5zM10 36v4M38 36v4" />
        </g>
      )}
      {id === "model" && (
        <g {...common}>
          <path d="M24 5 42 36H6z" />
          <path d="M24 5v19M6 36l18-12 18 12" />
          <circle cx="24" cy="5" r="1.6" fill="currentColor" />
          <circle cx="6" cy="36" r="1.6" fill="currentColor" />
          <circle cx="42" cy="36" r="1.6" fill="currentColor" />
          <circle cx="24" cy="24" r="1.6" fill="currentColor" />
        </g>
      )}
    </svg>
  );
}
