import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { wrap } from "@/lib/styles";

export default function PageIntro({
  title,
  label,
  copy,
  backHref = "/",
  backLabel = "Home",
}: {
  title: string;
  label: string;
  copy?: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-forest text-white">
      <svg
        className="pointer-events-none absolute right-0 top-0 -z-10 h-full w-[75%] text-[#498760] opacity-60 sm:w-3/5"
        aria-hidden="true"
        viewBox="0 0 480 300"
        preserveAspectRatio="xMaxYMid slice"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1">
          <path d="M480 24 105 300M480 56 149 300M480 88 193 300M480 120 237 300M480 152 281 300M480 184 325 300M480 216 369 300M480 248 413 300" />
        </g>
      </svg>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-forest via-forest/95 to-transparent"
      />

      <div className={`${wrap} py-9 sm:py-14 lg:py-16`}>
        <Link
          href={backHref}
          className="inline-flex min-h-11 items-center gap-2 text-sm text-[#c7e4d2] transition-colors hover:text-white"
        >
          <Icon name="chevron-left" size={16} />
          {backLabel}
        </Link>

        <p
          data-reveal-card
          className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#aed7bd]"
        >
          {label}
        </p>

        <h1
          data-reveal-card
          className="mt-3 max-w-4xl break-words font-display text-[clamp(2.4rem,6vw,4.25rem)] font-bold leading-[1.04] tracking-[-0.055em]"
        >
          {title}
        </h1>

        {copy && (
          <p
            data-reveal-card
            className="mt-5 max-w-2xl text-sm leading-7 text-[#e0eee5] sm:text-base sm:leading-8"
          >
            {copy}
          </p>
        )}

        <div className="mt-8 h-1 w-14 rounded-full bg-[#8bc9a2]" />
      </div>
    </section>
  );
}
