import Link from "next/link";
import type { Sector } from "@/types/site";
import Icon from "@/components/ui/Icon";

export default function SectorGrid({ sectors }: { sectors: Sector[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
      {sectors.map((sector, i) => (
        <Link
          key={sector.slug}
          href={`/sectors/${sector.slug}/`}
          data-reveal-card
          className={`group relative isolate flex min-h-[230px] flex-col overflow-hidden rounded-2xl border border-[#e2e9e3] bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#007A3D]/40 hover:shadow-[0_18px_45px_rgba(0,60,30,0.09)] sm:p-7 xl:col-span-2 ${
            sectors.length === 5 && i === 3
              ? "xl:col-start-2"
              : sectors.length === 5 && i === 4
                ? "xl:col-start-4"
                : ""
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -top-7 -z-10 select-none text-[116px] font-black leading-none tracking-[-0.09em] text-[#007A3D]/[0.035] transition-colors duration-300 group-hover:text-[#007A3D]/[0.08]"
          >
            {String(i + 1).padStart(2, "0")}
          </span>

          <div className="flex items-start justify-between">
            <span className="grid size-12 place-items-center rounded-xl bg-[#eaf5ee] text-[#007A3D] transition-colors duration-300 group-hover:bg-[#007A3D] group-hover:text-white">
              <Icon name={sector.icon} size={24} />
            </span>

            <span className="text-xs font-bold tracking-[0.12em] text-[#8b9b90]">
              SECTOR {String(i + 1).padStart(2, "0")}
            </span>
          </div>

          <div className="mt-8">
            <h3 className="font-display text-xl font-bold tracking-[-0.04em] text-[#102b1d] transition-colors group-hover:text-[#007A3D] sm:text-2xl">
              {sector.name}
            </h3>

            <p className="mt-2 max-w-[290px] text-sm leading-relaxed text-[#68776d]">
              {sector.description}
            </p>
          </div>

          <div className="mt-auto flex items-center justify-between pt-6">
            <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#007A3D]">
              Explore sector
            </span>

            <span className="grid size-9 -rotate-45 place-items-center rounded-full border border-[#dce8df] text-[#007A3D] transition-all duration-300 group-hover:border-[#007A3D] group-hover:bg-[#007A3D] group-hover:text-white">
              <Icon name="arrow" size={17} />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
