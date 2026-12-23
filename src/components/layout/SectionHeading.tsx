import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { eyebrow, outline } from "@/lib/styles";

export default function SectionHeading({
  label,
  title,
  copy,
  link,
}: {
  label: string;
  title: string;
  copy?: string;
  link?: { href: string; text: string };
}) {
  return (
    <div
      data-reveal-card
      className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-8"
    >
      <div>
        <p className={eyebrow}>
          <span className="h-0.5 w-5 bg-union" />
          {label}
        </p>
        <h2 className="mt-2 font-bold leading-[1.05] tracking-[-0.05em] text-forest text-section-title sm:text-[42px]">
          {title}
        </h2>
        {copy && (
          <p className="mt-3 max-w-xl text-body leading-relaxed text-muted">
            {copy}
          </p>
        )}
      </div>
      {link && (
        <Link href={link.href} className={outline}>
          {link.text}
          <Icon name="arrow" size={17} />
        </Link>
      )}
    </div>
  );
}
