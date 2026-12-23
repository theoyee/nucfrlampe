import Image from "next/image";
import type { Affiliation } from "@/types/site";
import Icon from "@/components/ui/Icon";
import { eyebrow, wrap } from "@/lib/styles";

export default function Affiliations({
  affiliations,
}: {
  affiliations: Affiliation[];
}) {
  return (
    <section className="border-t border-rule bg-mist py-7 sm:py-9">
      <div
        data-reveal-group
        className={`${wrap} flex min-h-[280px] flex-col justify-end pb-[90px] pt-20 sm:min-h-[240px] sm:pb-[100px] sm:pt-24`}
      >
        <p data-reveal-item className={eyebrow}>
          Proud affiliate of
        </p>
        {affiliations.map((item) => (
          <a
            key={item.name}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            data-reveal-item
            aria-label={`Visit ${item.name} website`}
            className="group flex items-center gap-3 border-rule pb-4 transition-colors hover:border-union lg:border-l lg:pl-7"
          >
            <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full border border-union/20 bg-white p-1.5 transition-transform group-hover:scale-105">
              <Image
                src={item.logo}
                alt={`${item.name} logo`}
                width={36}
                height={36}
                referrerPolicy="no-referrer"
                className="size-full object-contain"
              />
            </span>

            <div className="min-w-0">
              <p className="font-display text-[18px] font-bold tracking-[-0.025em] text-forest group-hover:text-union">
                {item.name}
              </p>
              <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
                Visit website
                <Icon name="arrow-up-right" size={13} />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
