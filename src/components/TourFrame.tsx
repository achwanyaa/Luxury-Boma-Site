"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// How long the tour's own loading screen usually lasts after its page has loaded.
// We cannot see inside the tour (it is another site), so this is a measured allowance.
const SETTLE_MS = 4000;

// Shows a still, and loads the live tour underneath it while the visitor is looking at
// the still. By the time they tap, the tour is already running, so the still fades
// straight into the walkable tour instead of into the tour's loading screen.
export default function TourFrame({ url, title, image, priority = false }: { url: string; title: string; image?: string; priority?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [warm, setWarm] = useState(false); // tour is loading underneath the still
  const [ready, setReady] = useState(false); // tour has finished its own loading screen
  const [opened, setOpened] = useState(false); // visitor asked to walk through
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedRef = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return; // visitor asked their browser to save data: load on tap only

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setWarm(true);
        // Scrolled away without opening it: let the tour go, so a phone never
        // holds several tours in memory at once.
        else if (!openedRef.current) {
          setWarm(false);
          setReady(false);
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => () => {
    if (settle.current) clearTimeout(settle.current);
  }, []);

  function open() {
    openedRef.current = true;
    setWarm(true);
    setOpened(true);
  }

  const showTour = opened && ready;

  return (
    <div ref={box} className="relative aspect-[4/5] w-full sm:aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-panel">
      {warm && (
        <iframe
          src={url}
          title={`Virtual tour: ${title}`}
          className="absolute inset-0 h-full w-full"
          allow="fullscreen; gyroscope; accelerometer; xr-spatial-tracking"
          allowFullScreen
          inert={!showTour}
          tabIndex={showTour ? 0 : -1}
          onLoad={() => {
            if (settle.current) clearTimeout(settle.current);
            settle.current = setTimeout(() => setReady(true), SETTLE_MS);
          }}
        />
      )}

      <button
        type="button"
        onClick={open}
        onPointerEnter={() => setWarm(true)}
        onFocus={() => setWarm(true)}
        disabled={opened}
        aria-label={`Walk through the live tour of ${title}`}
        className={`group absolute inset-0 h-full w-full text-left transition-opacity duration-700 ${showTour ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        {image ? (
          <Image src={image} alt="" fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" priority={priority} />
        ) : (
          <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#2b3339,#14171a_70%)]" />
        )}
        <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
        <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-sm font-medium text-ink">
          {opened ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/30 border-t-ink" aria-hidden="true" />
              Opening the tour
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M3 1.5v11l9-5.5z" fill="currentColor" />
              </svg>
              Walk through
            </>
          )}
        </span>
      </button>
    </div>
  );
}
