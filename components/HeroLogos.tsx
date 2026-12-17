"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

type Logo = { id: number; name: string; filename: string };

/**
 * Client logos on the hero curve. From `sm` up they share one static row. On small screens they keep a readable
 * size and the row scrolls sideways: it drifts on its own (back and forth), and the visitor can swipe or drag it;
 * auto-drift pauses while they do and resumes a moment later. Independent of the hero slider.
 */
export function HeroLogos({ clients }: { clients: Logo[] }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pos = el.scrollLeft;
    let dir = 1;
    let pausedUntil = performance.now() + 2500; // let the slide-in play first
    let raf = 0;
    let last = performance.now();

    const pause = () => { pausedUntil = performance.now() + 3000; };
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const max = el.scrollWidth - el.clientWidth;
      if (max > 1 && now > pausedUntil) {
        if (Math.abs(el.scrollLeft - pos) > 1.5) pos = el.scrollLeft; // user moved it: continue from there
        pos += dir * dt * 0.03;
        if (pos >= max) { pos = max; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        el.scrollLeft = pos;
      } else {
        pos = el.scrollLeft;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const evts = ["pointerdown", "touchstart", "wheel", "scroll"] as const;
    // "scroll" also fires for our own movement, so only treat it as input when it differs from our position
    const onScroll = () => { if (Math.abs(el.scrollLeft - pos) > 1.5) pause(); };
    evts.filter((e) => e !== "scroll").forEach((e) => el.addEventListener(e, pause, { passive: true }));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      evts.filter((e) => e !== "scroll").forEach((e) => el.removeEventListener(e, pause));
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <ul
      ref={ref}
      aria-label="Companies we have worked with"
      className="pointer-events-auto flex w-full max-w-[1100px] touch-pan-x items-center justify-start gap-8 overflow-x-auto overscroll-x-contain px-[10%] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:justify-center sm:gap-6 sm:overflow-visible sm:px-4 lg:gap-12"
    >
      {clients.map((c, i) => (
        <li
          key={c.id}
          className="hero-logo relative h-[34px] w-[104px] shrink-0 sm:min-w-0 sm:max-w-[130px] sm:flex-1 sm:shrink sm:basis-0 lg:h-[44px]"
          style={{ ["--li" as string]: i }}
        >
          <Image src={`/media/${c.filename}`} alt={c.name} fill sizes="130px" draggable={false} className="object-contain" />
        </li>
      ))}
    </ul>
  );
}
