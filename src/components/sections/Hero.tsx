"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { HeroSlide } from "@/types/site";
import Icon from "@/components/ui/Icon";
import Photo from "@/components/ui/Photo";
import { control, primary, wrap } from "@/lib/styles";

gsap.registerPlugin(useGSAP);

export default function Hero({ slides }: { slides: HeroSlide[] }) {
  const heroRef = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [hidden, setHidden] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const slide = slides[index] ?? slides[0];

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReduced(media.matches);
    };
    const visibility = () => setHidden(document.hidden);
    update();
    visibility();
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      media.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useGSAP(
    () => {
      if (reduced) return;
      gsap.from("[data-hero-anim]", {
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });
    },
    { scope: heroRef, dependencies: [index, reduced] },
  );

  if (!slide) return null;

  function change(next: number) {
    setIndex((next + slides.length) % slides.length);
    setCycle((value) => value + 1);
  }

  const hold = paused || hover || focus || hidden;
  const circle =
    "inline-flex size-11 items-center justify-center rounded-full border border-white/50 bg-forest/30 text-white enabled:hover:bg-white enabled:hover:text-forest disabled:border-white/25 disabled:text-[#c4d9cf]";

  return (
    <section
      ref={heroRef}
      aria-label="Highlights"
      aria-roledescription="carousel"
      className="relative isolate bg-forest text-white"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHover(true);
      }}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          change(index + (event.key === "ArrowLeft" ? -1 : 1));
        }
      }}
      onTouchStart={(event) => {
        start.current = {
          x: event.touches[0].clientX,
          y: event.touches[0].clientY,
        };
      }}
      onTouchEnd={(event) => {
        if (!start.current) return;
        const dx = event.changedTouches[0].clientX - start.current.x;
        const dy = event.changedTouches[0].clientY - start.current.y;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5)
          change(index + (dx < 0 ? 1 : -1));
        start.current = null;
      }}
    >
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {slide.photo ? (
          <Photo
            src={slide.photo}
            alt={slide.alt}
            eager={index === 0}
            position={slide.position}
            sizes="100vw"
          />
        ) : (
          <svg
            aria-hidden="true"
            className="absolute right-0 top-0 h-full w-full text-[#387957] sm:w-3/5"
            viewBox="0 0 600 470"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <pattern
                id="grid"
                width="42"
                height="42"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M42 0H0V42"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="600" height="470" fill="url(#grid)" />
            <g fill="none" stroke="#71b38e" strokeWidth="1.5">
              <path d="m65 242 228-136 229 136-229 136Z" />
              <path d="m65 192 228-136 229 136-229 136Z" />
              <path d="m65 142 228-136 229 136-229 136Z" />
            </g>
          </svg>
        )}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#031c12f5_0%,#041f15d9_32%,#04251a39_100%)] sm:bg-[linear-gradient(90deg,#031e14fa_0%,#041f15e6_24%,#04251a94_52%,#04251a12_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,#02190fdf,transparent_55%)]" />
      </div>
      <div
        className={`${wrap} flex min-h-[554px] flex-col justify-end pb-[77px] pt-14 sm:min-h-[568px] sm:pb-[86px] sm:pt-[72px]`}
      >
        <div
          aria-roledescription="slide"
          role="group"
          aria-label={`${index + 1} of ${slides.length}`}
          aria-live={hold || reduced ? "polite" : "off"}
          className="flex min-h-[316px] flex-col items-start sm:min-h-[326px]"
        >
          <p
            data-hero-anim
            className="mb-5 flex items-center gap-2.5 text-label font-semibold uppercase tracking-[0.15em] text-[#daf3e4]"
          >
            <span className="h-0.5 w-6 bg-[#7bca9c]" />
            {slide.kicker}
          </p>
          <h1
            data-hero-anim
            className="max-w-3xl text-[clamp(2.9rem,7vw,4.75rem)] font-bold leading-[0.99] tracking-[-0.062em]"
          >
            {slide.titleLines.map((line, i) => (
              <span key={line}>
                {line}
                {i < slide.titleLines.length - 1 && <br />}
              </span>
            ))}
          </h1>
          <p
            data-hero-anim
            className="mt-5 max-w-[470px] text-body leading-relaxed text-[#edf4ef] sm:text-lead"
          >
            {slide.copy}
          </p>
          <div
            data-hero-anim
            className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3"
          >
            <Link className={primary} href={slide.href}>
              {slide.cta}
              <Icon name="arrow" size={17} />
            </Link>
            <Link
              className={`${control} border border-white/65 bg-forest/35 text-white hover:bg-white hover:text-forest`}
              href="/branches/"
            >
              <Icon name="pin" size={17} />
              Find my branch
            </Link>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 sm:gap-3">
            <span
              className="hidden pr-1 text-caption font-semibold tabular-nums text-[#e3efe7] min-[380px]:inline"
              aria-hidden="true"
            >
              {String(index + 1).padStart(2, "0")} /{" "}
              {String(slides.length).padStart(2, "0")}
            </span>
            <div className="flex items-center">
              {slides.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Go to slide ${i + 1}: ${item.kicker}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => change(i)}
                  className="grid size-4 md:size-11 place-items-center rounded-full"
                >
                  <span
                    className={`h-1.5 w-2  md:w-5 overflow-hidden rounded-full ${
                      i === index ? "bg-[#7bca9c]" : "bg-white/55"
                    }`}
                  >
                    {i === index && !reduced && (
                      <span
                        key={cycle}
                        onAnimationEnd={() => {
                          if (!hold && !reduced) change(index + 1);
                        }}
                        className="block h-full origin-left animate-[slide-progress_6s_linear_forwards] bg-white"
                        style={{
                          animationPlayState: hold ? "paused" : "running",
                        }}
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="mr-3 hidden text-caption text-[#edf4ef] md:inline">
              {slide.photo
                ? "[PLACEHOLDER] Illustrative photo"
                : "[PLACEHOLDER] Sector photo"}
            </span>
            <button
              type="button"
              className={circle}
              aria-label={paused ? "Play carousel" : "Pause carousel"}
              disabled={reduced}
              onClick={() => setPaused(!paused)}
            >
              <Icon name={paused || reduced ? "play" : "pause"} size={17} />
            </button>
            <button
              type="button"
              className={circle}
              aria-label="Previous slide"
              onClick={() => change(index - 1)}
            >
              <Icon name="left" size={18} />
            </button>
            <button
              type="button"
              className={circle}
              aria-label="Next slide"
              onClick={() => change(index + 1)}
            >
              <Icon name="right" size={18} />
            </button>
          </div>
        </div>
        <span className="mt-1 text-caption text-[#e3efe7] md:hidden">
          {slide.photo
            ? "[PLACEHOLDER] Illustrative photo"
            : "[PLACEHOLDER] Sector photo"}
        </span>
      </div>
    </section>
  );
}
