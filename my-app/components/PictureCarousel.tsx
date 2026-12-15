"use client";

import { useRef, useState, type KeyboardEvent } from "react";

// The gray box shown when a listing has no picture (or a picture cannot be loaded).
export function PicturePlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="flex aspect-[4/3] items-center justify-center rounded-xl bg-border/40 text-muted"
    >
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="10" r="1.5" />
        <path d="M21 16l-5-5-8 8" />
      </svg>
    </div>
  );
}

const arrowClass =
  "absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border " +
  "bg-surface text-foreground transition-all hover:border-accent disabled:pointer-events-none disabled:opacity-0 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

// A strip of pictures next to each other that slides smoothly.
// You can use the arrows, the dots, the keyboard arrow keys, or swipe / scroll sideways.
// With one picture there are no controls, with none the placeholder is shown.
export default function PictureCarousel({ pictures, alt }: { pictures: string[]; alt: string }) {
  const trackRef = useRef<HTMLDivElement>(null); // the sliding strip
  const preloaded = useRef(false);
  const [index, setIndex] = useState(0); // the picture that is in view
  const [failed, setFailed] = useState<string[]>([]); // addresses that could not be loaded

  if (pictures.length === 0) return <PicturePlaceholder />;

  const many = pictures.length > 1;
  const current = Math.min(index, pictures.length - 1);

  // The browser slides the strip. We only read where it stopped, to know which dot to fill.
  function handleScroll() {
    const track = trackRef.current;
    if (track) setIndex(Math.round(track.scrollLeft / track.clientWidth));
  }

  // Slide to one picture. People who asked their system for less motion get a jump instead.
  function goTo(to: number) {
    const track = trackRef.current;
    if (!track) return;
    const target = Math.max(0, Math.min(to, pictures.length - 1));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: target * track.clientWidth, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!many) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault(); // so the browser does not also scroll by itself
      goTo(current - 1);
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(current + 1);
    }
  }

  // Start downloading the other pictures as soon as someone points at the card,
  // so they are already there when the strip slides to them (no empty flash).
  function preload() {
    if (preloaded.current) return;
    preloaded.current = true;
    pictures.forEach((address) => {
      new Image().src = address;
    });
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`Pictures of ${alt}`}
      onKeyDown={handleKeyDown}
      onPointerEnter={preload}
      onFocus={preload}
      className="relative"
    >
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {pictures.map((address, i) => (
          <div key={address} className="w-full shrink-0 snap-center" aria-hidden={i !== current}>
            {failed.includes(address) ? (
              <PicturePlaceholder />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={address}
                alt={`${alt}, picture ${i + 1} of ${pictures.length}`}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                onError={() => setFailed((prev) => [...prev, address])}
                className="aspect-[4/3] w-full object-cover"
              />
            )}
          </div>
        ))}
      </div>

      {many && (
        <>
          <button
            type="button"
            onClick={() => goTo(current - 1)}
            disabled={current === 0}
            aria-label="Previous picture"
            className={arrowClass + " left-2"}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => goTo(current + 1)}
            disabled={current === pictures.length - 1}
            aria-label="Next picture"
            className={arrowClass + " right-2"}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* One dot per picture. The long, filled one is the picture you are looking at. */}
          {/* The strip is not clickable itself, only the dots are, so a click beside them still reaches the picture. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
            <div className="pointer-events-auto flex items-center rounded-full bg-surface/90 px-1">
              {pictures.map((address, i) => (
                <button
                  key={address}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Show picture ${i + 1}`}
                  aria-current={i === current ? "true" : undefined}
                  className="flex h-6 w-5 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span
                    className={
                      "h-2 rounded-full transition-all duration-300 motion-reduce:transition-none " +
                      (i === current ? "w-4 bg-accent" : "w-2 bg-border")
                    }
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Read out by screen readers when the picture changes. */}
          <p className="sr-only" aria-live="polite">
            Picture {current + 1} of {pictures.length}
          </p>
        </>
      )}
    </div>
  );
}
