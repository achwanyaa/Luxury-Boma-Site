"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { enter, leave, loadEnded, loadingNow, loadStarted, prioritise, type TourEntry } from "@/lib/tourQueue";

// The tour is another site, and it gives this page no signal when its own loading
// screen has finished. So the wait is an allowance, made deliberately generous and
// stretched for slow connections and for a machine that is loading two tours at once.
const MIN_WAIT_MS = 13000;
const MAX_WAIT_MS = 35000;

function allowance(pageTookMs: number) {
  let wait = Math.max(MIN_WAIT_MS, pageTookMs * 4);
  const conn = (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number } }).connection;
  const slow = conn?.effectiveType === "3g" || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g" || (conn?.downlink ?? 10) < 1.5;
  if (slow) wait *= 1.5;
  if (loadingNow() > 1) wait *= 1.6;
  return Math.min(MAX_WAIT_MS, wait);
}

// Shows a still, and loads the live tour underneath it while the visitor is looking at
// the still. The still only lifts once the tour has had time to finish loading, so a
// tap fades into the walkable tour, not into the tour's loading screen.
export default function TourFrame({ url, title, image, priority = false }: { url: string; title: string; image?: string; priority?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  // Tour is loading underneath the still. The tour at the top of the page is part of
  // the first HTML the browser receives, so it starts loading with the page itself
  // instead of waiting for the page's own code to run.
  const [warm, setWarm] = useState(priority);
  const [ready, setReady] = useState(false); // tour has had time to finish its own loading screen
  const [opened, setOpened] = useState(false); // visitor asked to walk through
  const startedAt = useRef(0);
  const counted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const entry = useRef<TourEntry | null>(null);

  useEffect(() => {
    const stopCounting = () => {
      if (counted.current) loadEnded();
      counted.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
    const me: TourEntry = {
      id: Symbol("tour"),
      locked: false,
      start: () => {
        startedAt.current = performance.now();
        if (!counted.current) loadStarted();
        counted.current = true;
        setWarm(true);
      },
      drop: () => {
        stopCounting();
        setWarm(false);
        setReady(false);
      },
    };
    entry.current = me;

    const el = box.current;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // The tour at the top of the page loads first and is never dropped.
    if (priority) {
      prioritise(me);
      // Its page may have arrived before this code ran, in which case the browser's
      // "loaded" notice was missed: start the wait from now. A later notice replaces it.
      timer.current = setTimeout(() => {
        setReady(true);
        if (counted.current) loadEnded();
        counted.current = false;
        leave(me);
      }, MIN_WAIT_MS);
    }
    // Visitor asked their browser to save data: load on tap only.
    const io =
      el && !conn?.saveData && !priority
        ? new IntersectionObserver(
            ([seen]) => {
              if (seen.isIntersecting) enter(me);
              else if (!me.locked) {
                // Scrolled away without opening it: let the tour go, so a phone
                // never holds several tours in memory at once.
                leave(me);
                me.drop();
              }
            },
            { threshold: 0.4 },
          )
        : null;
    if (io && el) io.observe(el);

    return () => {
      io?.disconnect();
      leave(me);
      stopCounting();
    };
  }, [priority]);

  function open() {
    setOpened(true);
    if (entry.current) prioritise(entry.current);
  }

  function loaded() {
    const wait = allowance(performance.now() - startedAt.current);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setReady(true);
      if (counted.current) loadEnded();
      counted.current = false;
      if (entry.current) leave(entry.current); // let the next tour start loading
    }, wait);
  }

  const showTour = opened && ready;

  return (
    <div ref={box} className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-line bg-panel sm:aspect-[16/10]">
      {warm && (
        <iframe
          src={url}
          title={`Virtual tour: ${title}`}
          className="absolute inset-0 h-full w-full"
          allow="fullscreen; gyroscope; accelerometer; xr-spatial-tracking"
          allowFullScreen
          inert={!showTour}
          tabIndex={showTour ? 0 : -1}
          onLoad={loaded}
        />
      )}

      <button
        type="button"
        onClick={open}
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
