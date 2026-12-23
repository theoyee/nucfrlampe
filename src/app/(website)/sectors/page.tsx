import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import SectorGrid from "@/components/sections/SectorGrid";
import { buildMetadata } from "@/lib/seo";
import { wrap } from "@/lib/styles";
import { getSectors } from "@/services/content";

export const metadata: Metadata = buildMetadata({
  title: "Our sectors",
  description:
    "Explore the five industrial sectors represented by NUCFRLANMPE: chemical, footwear, rubber, leather, and non-metallic products.",
  path: "/sectors/",
});

export default async function SectorsPage() {
  const sectors = await getSectors();

  return (
    <>
      <PageIntro
        title="Five industries. One union."
        label="Our sectors"
        copy="Representing workers across five industries. Explore the sectors that make up our union."
      />

      <section className="bg-[#f7f9f6]">
        <div className={`${wrap} py-12 sm:py-16`}>
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#007A3D]">
                Our industries
              </p>

              <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.04em] text-[#102b1d] sm:text-3xl">
                Explore our sectors
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#68776d]">
                Discover the five industries represented by NUCFRLANMPE.
              </p>
            </div>

            <span className="text-sm font-semibold text-[#007A3D]">
              {String(sectors.length).padStart(2, "0")} Industries
            </span>
          </div>

          <SectorGrid sectors={sectors} />
        </div>
      </section>
    </>
  );
}
